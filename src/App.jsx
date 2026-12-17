import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Splash from './components/Splash.jsx';
import { Icon, Toaster, Badge } from './components/ui.jsx';
import { MODULES, ROLES, LANDING } from './lib/constants.js';
import { useDB, useUser, can, login, logout, notificationsFor, markDelivered, runEscalation, runContractAlerts, syncPending, useCloud, useOutbox, isCloud, enterDemo, exitDemo, recheckProfile, setErrorHandler, setNoticeHandler, cloud } from './lib/store.js';
import { toast } from './components/ui.jsx';
import { BackupButtons } from './components/Backup.jsx';

import Dashboard from './pages/Dashboard.jsx';
import Tickets from './pages/Tickets.jsx';
import Tasks from './pages/Tasks.jsx';
import Schedule from './pages/Schedule.jsx';
import ReviewReports from './pages/ReviewReports.jsx';
import { Customers } from './pages/Assets.jsx';
import Elevators from './pages/Elevators.jsx';
import Inventory from './pages/Inventory.jsx';
import Contracts from './pages/Contracts.jsx';
import AfterSales from './pages/AfterSales.jsx';
import Team from './pages/Team.jsx';
import Analytics from './pages/Analytics.jsx';
import Users from './pages/Users.jsx';
import Audit from './pages/Audit.jsx';
import Settings from './pages/Settings.jsx';
import Portal from './pages/Portal.jsx';
import Notifications from './pages/Notifications.jsx';

const PAGES = { dashboard: Dashboard, tickets: Tickets, tasks: Tasks, visits: Schedule, techReports: ReviewReports, customers: Customers, elevators: Elevators, inventory: Inventory, contracts: Contracts, aftersales: AfterSales, team: Team, analytics: Analytics, users: Users, audit: Audit, settings: Settings, portal: Portal, notifications: Notifications };

const getHash = () => location.hash.replace(/^#\/?/, '');
const subHash = (cb) => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb); };
export function useRoute() {
  const h = useSyncExternalStore(subHash, getHash);
  const [page, id] = h.split('/');
  const go = useCallback((p, i) => { location.hash = `/${p}${i ? '/' + decodeURIComponent(i) : ''}`; }, []);
  return { page: page || '', id: id || null, go };
}

function useOnline() {
  const [on, setOn] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const a = () => { setOn(true); const n = syncPending(); if (n) toast(`تمت مزامنة ${n} تقرير`); };
    const b = () => setOn(false);
    window.addEventListener('online', a); window.addEventListener('offline', b);
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); };
  }, []);
  return on;
}

function DemoLogin() {
  const d = useDB();
  const demo = ['u_admin', 'u_mm', 'u_sup1', 'u_t1', 'u_cs', 'u_wh', 'u_acc', 'u_c1'].map((id) => d.users.find((u) => u.id === id)).filter(Boolean);
  return (
    <div className="login">
      <div className="login-card">
        <img className="lg" src="logo.png" alt="كيان للمصاعد" />
        <h1>KAYAN SMART - نسخة تجريبية</h1>
        <p>بيانات تجريبية محفوظة على هذا الجهاز فقط. اختر دورًا للتجربة:</p>
        <div className="role-grid">
          {demo.map((u) => (
            <button key={u.id} className="role-btn" onClick={() => login(u.id)}>
              <b>{ROLES[u.role]}</b><span>{u.name}</span>
            </button>
          ))}
        </div>
        <button className="btn sec" style={{ marginTop: 16 }} onClick={exitDemo}>العودة لتسجيل الدخول الحقيقي</button>
      </div>
    </div>
  );
}

const AUTH_ERR = [
  [/Invalid login credentials/i, 'البريد الإلكتروني أو كلمة السر غير صحيحة'],
  [/Email not confirmed/i, 'لم يتم تأكيد البريد بعد - افتح رسالة التأكيد المرسلة إليك'],
  [/already registered|already been registered/i, 'هذا البريد مسجل بالفعل - سجّل الدخول'],
  [/at least 6|weak/i, 'كلمة السر ضعيفة - استخدم 6 أحرف على الأقل'],
  [/rate limit|too many/i, 'محاولات كثيرة - انتظر قليلًا ثم أعد المحاولة'],
  [/valid email|invalid format/i, 'البريد الإلكتروني غير صحيح'],
  [/signups? (are|is) disabled/i, 'التسجيل غير مفعّل حاليًا - تواصل مع المدير العام'],
  [/fetch|network/i, 'تعذر الاتصال بالإنترنت'],
];
const tr = (m) => (AUTH_ERR.find(([re]) => re.test(m || '')) || [null, m || 'حدث خطأ'])[1];

function PasswordInput({ value, onChange, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input className="inp" type={show ? 'text' : 'password'} dir="ltr" value={value} onChange={onChange} autoComplete={autoComplete} style={{ paddingRight: 46 }} />
      <button type="button" className="eye-btn" aria-label={show ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'} onClick={() => setShow((s) => !s)}
        style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 44, background: 'none', border: 0, cursor: 'pointer', color: '#4382a1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {show ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.8 11.8 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
        )}
      </button>
    </div>
  );
}

function Center({ children }) {
  return <div className="login"><div className="login-card">{children}</div></div>;
}

function AuthScreen() {
  const [mode, setMode] = useState('in');
  const [f, setF] = useState({ email: '', password: '', password2: '', name: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const submit = async (e) => {
    e.preventDefault(); setMsg(null);
    if (!f.email.trim() || !f.password) return setMsg({ err: 'اكتب البريد وكلمة السر' });
    if (mode === 'up' && !f.name.trim()) return setMsg({ err: 'اكتب اسمك الكامل' });
    if (mode === 'up' && f.password !== f.password2) return setMsg({ err: 'كلمتا السر غير متطابقتين' });
    setBusy(true);
    try {
      if (mode === 'in') {
        const { error } = await cloud.signIn(f.email, f.password);
        if (error) setMsg({ err: tr(error.message) });
      } else {
        const { data, error } = await cloud.signUp(f.email, f.password, f.name.trim(), f.phone.trim());
        if (error) setMsg({ err: tr(error.message) });
        else if (!data.session) setMsg({ ok: 'تم إنشاء الحساب. أكّد بريدك من الرسالة المرسلة إليك ثم سجّل الدخول.' });
      }
    } catch (err) { setMsg({ err: tr(err?.message) }); }
    setBusy(false);
  };
  return (
    <Center>
      <img className="lg" src="logo.png" alt="كيان للمصاعد" />
      <h1>KAYAN SMART</h1>
      <p>{mode === 'in' ? 'سجّل الدخول بحسابك' : 'إنشاء حساب جديد (يحتاج تفعيلًا من المدير العام)'}</p>
      <form onSubmit={submit} style={{ textAlign: 'right' }}>
        {mode === 'up' && (<>
          <div className="field"><label>الاسم الكامل</label><input className="inp" value={f.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" /></div>
          <div className="field"><label>رقم الهاتف</label><input className="inp" value={f.phone} onChange={(e) => set('phone', e.target.value)} inputMode="tel" autoComplete="tel" /></div>
        </>)}
        <div className="field"><label>البريد الإلكتروني</label><input className="inp" type="email" dir="ltr" value={f.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" /></div>
        <div className="field"><label>كلمة السر</label><PasswordInput value={f.password} onChange={(e) => set('password', e.target.value)} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} /></div>
        {mode === 'up' && <div className="field"><label>تأكيد كلمة السر</label><PasswordInput value={f.password2} onChange={(e) => set('password2', e.target.value)} autoComplete="new-password" /></div>}
        {msg?.err && <div className="alert danger" style={{ marginBottom: 10 }}>{msg.err}</div>}
        {msg?.ok && <div className="alert ok" style={{ marginBottom: 10 }}>{msg.ok}</div>}
        <button className="btn lg" disabled={busy} type="submit">{busy ? 'جارٍ التنفيذ...' : mode === 'in' ? 'تسجيل الدخول' : 'إنشاء الحساب'}</button>
      </form>
      <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null); }}>
        {mode === 'in' ? 'ليس لديك حساب؟ إنشاء حساب' : 'لديك حساب؟ تسجيل الدخول'}
      </button>
      <div><button className="btn ghost sm" onClick={enterDemo}>تجربة النسخة التجريبية (بيانات وهمية على جهازك)</button></div>
    </Center>
  );
}

function PendingScreen({ name }) {
  useEffect(() => { const t = setInterval(() => recheckProfile(), 10000); return () => clearInterval(t); }, []);
  return (
    <Center>
      <img className="lg" src="logo.png" alt="" style={{ height: 110 }} />
      <h1>أهلًا {name}</h1>
      <div className="alert info" style={{ margin: '14px 0', textAlign: 'right' }}>حسابك تم إنشاؤه بنجاح وهو بانتظار التفعيل وتحديد الدور من المدير العام. سيفتح التطبيق تلقائيًا بمجرد التفعيل.</div>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn" onClick={() => recheckProfile()}>تحقق من التفعيل</button>
        <button className="btn sec" onClick={logout}>تسجيل الخروج</button>
      </div>
    </Center>
  );
}

function Shell({ user }) {
  const d = useDB();
  const { page, id, go } = useRoute();
  const online = useOnline();
  const pending = useOutbox();
  const [menu, setMenu] = useState(false);

  const nav = MODULES.filter((m) => can(d, user, m.id, 'v'));
  const landing = LANDING[user.role] || nav[0]?.id;
  const current = page === 'notifications' ? 'notifications' : (nav.some((m) => m.id === page) ? page : landing);
  const Page = PAGES[current];
  const myNotifs = notificationsFor(d, user);
  const unread = myNotifs.filter((n) => !n.readBy[user.id]).length;

  useEffect(() => { if (page !== current && page !== '') go(current); }, [page, current, go]);
  useEffect(() => { markDelivered(user.id); }, [d.notifications.length, user.id]);
  useEffect(() => {
    if (!['admin', 'maint_manager', 'supervisor'].includes(user.role)) return undefined;
    runEscalation(); runContractAlerts();
    const t = setInterval(() => { runEscalation(); runContractAlerts(); }, 30000);
    return () => clearInterval(t);
  }, []);
  // إشعار نظام للتنبيهات الجديدة
  useEffect(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const latest = myNotifs[0];
    if (latest && !latest.readBy[user.id] && Date.now() - latest.at < 5000) { try { new Notification(latest.title, { body: latest.body }); } catch (e) { /* */ } }
  }, [myNotifs[0]?.id]);
  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [current, id]);

  const counts = {
    tickets: d.tickets.filter((t) => t.status === 'new').length,
    techReports: d.visits.filter((v) => v.status === 'submitted').length,
    tasks: d.visits.filter((v) => v.techId === user.id && ['scheduled', 'in_progress', 'returned'].includes(v.status)).length,
    inventory: d.partRequests.filter((r) => r.status === 'pending').length,
    aftersales: d.complaints.filter((c) => c.status === 'new').length,
    users: can(d, user, 'users', 'e') ? d.users.filter((u) => !u.active).length : 0,
  };
  const title = current === 'notifications' ? 'مركز التنبيهات' : MODULES.find((m) => m.id === current)?.label;
  const bottom = nav.slice(0, 4);

  return (
    <div className="app">
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <aside className={`side ${menu ? 'open' : ''}`}>
        <div className="brand"><img src="logo.png" alt="كيان" /></div>
        <nav>
          {nav.map((m) => (
            <button key={m.id} className={`nav-item ${current === m.id ? 'on' : ''}`} onClick={() => go(m.id)}>
              <Icon n={m.icon} /> {m.label}{counts[m.id] ? <span className="cnt">{counts[m.id]}</span> : null}
            </button>
          ))}
        </nav>
        {['admin', 'maint_manager'].includes(user.role) && <div style={{ padding: '0 14px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}><BackupButtons compact /></div>}
        <div className="me">
          <div><b>{user.name}</b></div>
          <div style={{ opacity: .75 }}>{ROLES[user.role]}</div>
          <button className="nav-item" style={{ marginTop: 8 }} onClick={() => logout()}><Icon n="out" /> تبديل المستخدم / خروج</button>
        </div>
      </aside>
      <div className="main">
        <header className="top">
          <button className="icon-btn menu-btn" onClick={() => setMenu(true)} aria-label="القائمة"><Icon n="menu" /></button>
          <h2>{title}</h2>
          <span className={`net ${online ? '' : 'off'}`} title={isCloud() ? 'المزامنة مع السيرفر' : 'نسخة تجريبية'}><i />{!online ? 'بدون إنترنت' : pending > 0 ? `مزامنة (${pending})` : isCloud() ? 'متزامن' : 'تجريبي'}</span>
          <button className="icon-btn" onClick={() => go('notifications')} aria-label="التنبيهات"><Icon n="bell" />{unread > 0 && <span className="dot">{unread}</span>}</button>
        </header>
        <main className="content"><Page key={current} route={{ page: current, id }} go={go} user={user} /></main>
        <nav className="bottom">
          {bottom.map((m) => (
            <button key={m.id} className={current === m.id ? 'on' : ''} onClick={() => go(m.id)}><Icon n={m.icon} />{m.label.split(' ')[0]}</button>
          ))}
          <button onClick={() => setMenu(true)}><Icon n="menu" />المزيد</button>
        </nav>
      </div>
    </div>
  );
}

export default function App() {
  const [splash, setSplash] = useState(true);
  const user = useUser();
  const cl = useCloud();
  useEffect(() => {
    setErrorHandler((m) => toast(m, true));
    setNoticeHandler((title, body) => {
      toast('🔔 ' + title + ' - ' + body);
      try { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body }); } catch (e) { /* */ }
    });
  }, []);

  let body;
  if (cl.status === 'demo') body = user ? <><div className="demo-bar">نسخة تجريبية - البيانات وهمية على هذا الجهاز <button onClick={exitDemo}>الخروج للنسخة الحقيقية</button></div><Shell user={user} /></> : <DemoLogin />;
  else if (cl.status === 'booting' || cl.status === 'loading') body = <Center><img className="lg" src="logo.png" alt="" style={{ height: 110 }} /><p>جارٍ تحميل البيانات...</p></Center>;
  else if (cl.status === 'signedout') body = <AuthScreen />;
  else if (cl.status === 'pending') body = <PendingScreen name={cl.name} />;
  else if (cl.status === 'error') body = <Center><img className="lg" src="logo.png" alt="" style={{ height: 110 }} /><div className="alert danger" style={{ margin: '14px 0', textAlign: 'right' }}>{cl.error}</div><div className="row" style={{ justifyContent: 'center' }}><button className="btn" onClick={() => recheckProfile()}>إعادة المحاولة</button><button className="btn sec" onClick={logout}>تسجيل الخروج</button></div></Center>;
  else body = user ? <Shell user={user} /> : <Center><div className="alert warn" style={{ textAlign: 'right' }}>حسابك غير مفعّل أو تم إيقافه. تواصل مع المدير العام.</div><button className="btn sec" style={{ marginTop: 12 }} onClick={logout}>تسجيل الخروج</button></Center>;

  return (
    <>
      {splash && <Splash onDone={() => setSplash(false)} />}
      {body}
      <Toaster />
    </>
  );
}
