import { createClient } from '@supabase/supabase-js';

// المفتاح العام (publishable) مصمم ليكون ظاهرًا في التطبيق. الأمان الفعلي من سياسات RLS في قاعدة البيانات.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://bzyufknbtvlmgjopmnbx.supabase.co';
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_Jh9JdjWvapquZK2YCZA_pw_Q13K1_hi';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

// اسم المجموعة في التطبيق -> اسم الجدول
export const TABLE = {
  teams: 'teams', customers: 'customers', buildings: 'buildings', elevators: 'elevators', contracts: 'contracts',
  parts: 'parts', partMoves: 'part_moves', partRequests: 'part_requests', tickets: 'tickets', visits: 'visits',
  complaints: 'complaints', notifications: 'notifications', audit: 'audit',
};
export const COLLS = Object.keys(TABLE);
export const COLL_BY_TABLE = Object.fromEntries(Object.entries(TABLE).map(([c, t]) => [t, c]));
// مجموعات تُقتطع محليًا (آخر N فقط) فلا نحذفها من السيرفر أبدًا
export const NO_DELETE = new Set(['notifications', 'audit']);
const LIMITS = { audit: 300, notifications: 300 };

export const profileToUser = (r) => ({
  id: r.id, name: r.name || '', email: r.email || '', phone: r.phone || '', role: r.role, active: !!r.active,
  specialty: r.specialty || [], governorate: r.governorate || '', teamId: r.team_id || null,
  supervisorId: r.supervisor_id || null, customerId: r.customer_id || '',
});
export const userToProfile = (u) => ({
  name: u.name || '', phone: u.phone || '', role: u.role, active: !!u.active, specialty: u.specialty || [],
  governorate: u.governorate || null, team_id: u.teamId || null, supervisor_id: u.supervisorId || null, customer_id: u.customerId || null,
});

/* ---------------- أخطاء الشبكة ---------------- */
export function isRetryable(err) {
  if (!err) return false;
  const m = String(err.message || err);
  return (typeof navigator !== 'undefined' && !navigator.onLine)
    || /Failed to fetch|NetworkError|Load failed|network|fetch failed|timeout|JWT expired|ECONN/i.test(m)
    || err.status === 0 || err.status >= 500 || err.code === 'PGRST301';
}

/* ---------------- المصادقة ---------------- */
export const signIn = (email, password) => sb.auth.signInWithPassword({ email: email.trim(), password });
export const signUp = (email, password, name, phone) => sb.auth.signUp({ email: email.trim(), password, options: { data: { name, phone } } });
export const signOut = () => sb.auth.signOut({ scope: 'local' });

/* ---------------- تحميل البيانات ---------------- */
async function fetchDocs(table, limit) {
  if (limit) {
    const { data, error } = await sb.from(table).select('data').order('updated_at', { ascending: false }).limit(limit);
    if (error) throw error;
    return data.map((r) => r.data);
  }
  const out = []; const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await sb.from(table).select('data').order('id').range(from, from + size - 1);
    if (error) throw error;
    out.push(...data.map((r) => r.data));
    if (data.length < size) break;
  }
  return out;
}

export async function loadSnapshot() {
  const [pr, st, ...rest] = await Promise.all([
    sb.from('profiles').select('*'),
    sb.from('settings').select('data').eq('id', 'main').maybeSingle(),
    ...COLLS.map((c) => fetchDocs(TABLE[c], LIMITS[c]).catch((e) => { if (e?.code === '42501') return []; throw e; })),
  ]);
  if (pr.error) throw pr.error;
  if (st.error) throw st.error;
  return {
    users: pr.data.map(profileToUser),
    settings: st.data?.data || null,
    data: Object.fromEntries(COLLS.map((c, i) => [c, rest[i]])),
  };
}

/* ---------------- التحديث الفوري ---------------- */
export function subscribeRealtime(onChange, onStatus) {
  const ch = sb.channel('kayan-sync');
  [...Object.values(TABLE), 'profiles', 'settings'].forEach((t) => {
    ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, (p) => onChange(t, p.eventType, p.new, p.old));
  });
  ch.subscribe((status) => onStatus?.(status));
  return () => { try { sb.removeChannel(ch); } catch (e) { /* */ } };
}

/* ---------------- طابور الإرسال (يعمل أوفلاين) ---------------- */
let owner = null;
let outbox = [];
let flushing = false;
let onPermanent = null;
let afterFlush = null;
const obListeners = new Set();
const obKey = () => `kayan_outbox_${owner}`;
const saveOutbox = () => { try { localStorage.setItem(obKey(), JSON.stringify(outbox)); } catch (e) { /* */ } };
const notifyOb = () => obListeners.forEach((l) => l());
let obCount = 0;
const recount = () => { obCount = outbox.reduce((s, o) => s + (o.rows?.length || o.ids?.length || 1), 0); };
export const outboxCount = () => obCount;
export const subscribeOutbox = (cb) => { obListeners.add(cb); return () => obListeners.delete(cb); };
export function setHandlers(h) { onPermanent = h.onPermanent; afterFlush = h.afterFlush; }

export function setOutboxOwner(uid) {
  owner = uid;
  try { outbox = uid ? JSON.parse(localStorage.getItem(obKey()) || '[]') : []; } catch (e) { outbox = []; }
  recount(); notifyOb();
}
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };

export function enqueue(ops) {
  if (!owner) return;
  ops.forEach((op) => {
    if (op.k === 'up' || op.k === 'del') {
      const list = op.k === 'up' ? op.rows : op.ids;
      chunk(list, 100).forEach((part) => outbox.push(op.k === 'up' ? { k: 'up', table: op.table, rows: part } : { k: 'del', table: op.table, ids: part }));
    } else outbox.push(op);
  });
  saveOutbox(); recount(); notifyOb();
  flush();
}

async function run(op) {
  try {
    if (op.k === 'up') {
      const { error } = await sb.from(op.table).upsert(op.rows, { onConflict: 'id' });
      return error;
    }
    if (op.k === 'del') {
      const { error } = await sb.from(op.table).delete().in('id', op.ids);
      return error;
    }
    if (op.k === 'prof') {
      const { data, error } = await sb.from('profiles').update(op.fields).eq('id', op.id).select('id');
      if (!error && !data.length) return { message: 'لا تملك صلاحية تعديل هذا المستخدم', code: '42501' };
      return error;
    }
  } catch (e) { return e; }
  return null;
}

export async function flush() {
  if (flushing || !owner) return;
  flushing = true;
  let hadPermanent = false;
  try {
    while (outbox.length) {
      const err = await run(outbox[0]);
      if (err) {
        if (isRetryable(err)) break;
        hadPermanent = true;
        onPermanent?.(err);
      }
      outbox.shift(); saveOutbox(); recount(); notifyOb();
    }
  } finally {
    flushing = false;
    notifyOb();
  }
  if (!outbox.length) afterFlush?.(hadPermanent);
}
setInterval(() => { if (outbox.length && typeof navigator !== 'undefined' && navigator.onLine) flush(); }, 15000);

/* ---------------- الصور والتوقيعات (Storage) ---------------- */
const blobToDataUrl = (b) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });
export const mediaRemote = {
  // 'ok' | 'retry' | 'drop'
  async upload(id, dataUrl) {
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const { error } = await sb.storage.from('media').upload(id, blob, { contentType: blob.type || 'image/jpeg', upsert: false });
      if (!error || /exists|Duplicate|already/i.test(error.message || '')) return 'ok';
      return isRetryable(error) ? 'retry' : 'drop';
    } catch (e) { return 'retry'; }
  },
  async download(id) {
    try {
      const { data, error } = await sb.storage.from('media').download(id);
      if (error || !data) return null;
      return await blobToDataUrl(data);
    } catch (e) { return null; }
  },
};
