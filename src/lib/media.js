// تخزين الصور والتوقيعات في IndexedDB حتى لا تمتلئ مساحة التخزين المحلي
const DB = 'kayan_media', STORE = 'm';
function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const cache = new Map();
async function putLocal(id, dataUrl) {
  cache.set(id, dataUrl);
  try {
    const db = await open();
    await new Promise((res, rej) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(dataUrl, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
  } catch (e) { /* يبقى في الذاكرة فقط */ }
}
async function getLocal(id) {
  if (cache.has(id)) return cache.get(id);
  try {
    const db = await open();
    const v = await new Promise((res, rej) => { const r = db.transaction(STORE).objectStore(STORE).get(id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    if (v) cache.set(id, v);
    return v || null;
  } catch (e) { return null; }
}

/* ---- مزامنة الصور مع السيرفر (تُفعَّل في وضع السحابة) ---- */
let remote = null;
const QK = 'kayan_media_q';
const loadQ = () => { try { return JSON.parse(localStorage.getItem(QK) || '[]'); } catch (e) { return []; } };
const saveQ = (q) => { try { localStorage.setItem(QK, JSON.stringify(q)); } catch (e) { /* */ } };
let qBusy = false;
export function queueUpload(id) { const q = loadQ(); if (!q.includes(id)) { q.push(id); saveQ(q); } flushMedia(); }
export async function flushMedia() {
  if (!remote || qBusy) return;
  qBusy = true;
  try {
    let q = loadQ();
    for (const id of [...q]) {
      const v = await getLocal(id);
      let r = v ? await remote.upload(id, v) : 'drop';
      if (r === 'retry') break;
      q = loadQ().filter((x) => x !== id); saveQ(q);
    }
  } finally { qBusy = false; }
}
export function setMediaRemote(r) { remote = r; if (r) flushMedia(); }
if (typeof window !== 'undefined') window.addEventListener('online', () => flushMedia());
setInterval(() => { if (remote && loadQ().length) flushMedia(); }, 20000);

export async function putMedia(dataUrl) {
  const id = 'm_' + Math.random().toString(36).slice(2, 10);
  await putLocal(id, dataUrl);
  if (remote) queueUpload(id);
  return id;
}
export async function getMedia(id) {
  const v = await getLocal(id);
  if (v) return v;
  if (remote && (typeof navigator === 'undefined' || navigator.onLine)) {
    const r = await remote.download(id);
    if (r) { await putLocal(id, r); return r; }
  }
  return null;
}
export function fileToDataUrl(file, max = 900, q = 0.7) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = rej;
    fr.onload = () => {
      const img = new Image();
      img.onerror = rej;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', q));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

export async function exportMedia() {
  const out = {};
  try {
    const db = await open();
    await new Promise((res, rej) => {
      const r = db.transaction(STORE).objectStore(STORE).openCursor();
      r.onsuccess = () => { const c = r.result; if (c) { out[c.key] = c.value; c.continue(); } else res(); };
      r.onerror = () => rej(r.error);
    });
  } catch (e) { /* */ }
  return out;
}
export async function importMedia(obj) {
  try {
    const db = await open();
    await new Promise((res, rej) => {
      const tx = db.transaction(STORE, 'readwrite'); const st = tx.objectStore(STORE);
      Object.entries(obj || {}).forEach(([k, v]) => { st.put(v, k); cache.set(k, v); });
      if (remote) Object.keys(obj || {}).forEach(queueUpload);
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
  } catch (e) { /* */ }
}
