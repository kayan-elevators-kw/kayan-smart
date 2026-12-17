import React, { useState } from 'react';
import { Card, Badge, Btn, Field, Input, Select, Modal, Tabs, toast } from '../components/ui.jsx';
import { useDB, can, saveEntity, savePerms, isCloud } from '../lib/store.js';
import { ROLES, MODULES, GOVS, SPECIALTIES } from '../lib/constants.js';

function PendingCard({ u }) {
  const d = useDB();
  const [role, setRole] = useState(u.role || 'technician');
  const [cust, setCust] = useState(u.customerId || '');
  const accept = () => {
    if (role === 'customer' && !cust) return toast('اختر العميل المرتبط', true);
    saveEntity('users', { ...u, role, active: true, customerId: role === 'customer' ? cust : u.customerId }, 'مستخدم');
    toast('تم قبول ' + u.name);
  };
  return (
    <div className="item" style={{ cursor: 'default' }}>
      <div className="row"><b>{u.name}</b><Badge tone="orange">بانتظار الموافقة</Badge></div>
      <div className="small muted">{u.phone} • {u.email}</div>
      <div className="two" style={{ marginTop: 8 }}>
        <Field label="الدور"><Select value={role} onChange={setRole} options={Object.entries(ROLES).map(([value, label]) => ({ value, label }))} /></Field>
        {role === 'customer' && <Field label="العميل المرتبط"><Select value={cust} onChange={setCust} placeholder="—" options={d.customers.map((c) => ({ value: c.id, label: c.name }))} /></Field>}
      </div>
      <Btn icon="check" onClick={accept}>قبول وتفعيل</Btn>
    </div>
  );
}

function UserForm({ item, onClose }) {
  const d = useDB();
  const [f, setF] = useState(item || { name: '', role: 'technician', phone: '', email: '', active: true, specialty: [], governorate: GOVS[0], customerId: '' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => { if (!f.name.trim()) return toast('الاسم مطلوب', true); saveEntity('users', f, 'مستخدم'); toast('تم الحفظ'); onClose(); };
  return (
    <Modal title={item ? 'تعديل مستخدم' : 'مستخدم جديد'} onClose={onClose}>
      <Field label="الاسم"><Input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
      <div className="two"><Field label="الدور"><Select value={f.role} onChange={(v) => set('role', v)} options={Object.entries(ROLES).map(([value, label]) => ({ value, label }))} /></Field><Field label="الحالة"><Select value={String(f.active)} onChange={(v) => set('active', v === 'true')} options={[{ value: 'true', label: 'نشط' }, { value: 'false', label: 'موقوف' }]} /></Field></div>
      <div className="two"><Field label="الهاتف"><Input value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field><Field label="البريد"><Input value={f.email} onChange={(e) => set('email', e.target.value)} /></Field></div>
      {f.role === 'technician' && <>
        <Field label="المنطقة"><Select value={f.governorate} onChange={(v) => set('governorate', v)} options={GOVS.map((g) => ({ value: g, label: g }))} /></Field>
        <Field label="التخصصات"><div className="pills">{Object.entries(SPECIALTIES).map(([k, l]) => { const on = (f.specialty || []).includes(k); return <button key={k} className={`pill ${on ? 'on' : ''}`} onClick={() => set('specialty', on ? f.specialty.filter((x) => x !== k) : [...(f.specialty || []), k])}>{l}</button>; })}</div></Field>
      </>}
      {f.role === 'customer' && <Field label="العميل المرتبط"><Select value={f.customerId} onChange={(v) => set('customerId', v)} placeholder="—" options={d.customers.map((c) => ({ value: c.id, label: c.name }))} /></Field>}
      <Btn icon="check" onClick={save}>حفظ</Btn>
    </Modal>
  );
}

export default function Users({ user }) {
  const d = useDB();
  const [tab, setTab] = useState('users');
  const [form, setForm] = useState(null);
  const [role, setRole] = useState('maint_manager');
  const ACT = [['v', 'مشاهدة'], ['e', 'تعديل'], ['a', 'اعتماد'], ['d', 'حذف']];
  const toggle = (m, a) => {
    const cur = d.settings.perms[role]?.[m] || [];
    savePerms(role, m, cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]);
  };
  return (
    <div>
      <Tabs tabs={[{ value: 'users', label: 'المستخدمون', count: d.users.length }, { value: 'perms', label: 'مصفوفة الصلاحيات' }]} value={tab} onChange={setTab} />
      {tab === 'users' && (
        <>
          {isCloud() ? (
            <div className="alert info" style={{ marginBottom: 10 }}>لإضافة مستخدم جديد: يفتح التطبيق على جهازه ويختار «إنشاء حساب»، ثم يظهر هنا بحالة «موقوف» - افتح بياناته، حدّد الدور واجعله «نشط».</div>
          ) : (
            <div className="row" style={{ marginBottom: 10 }}><div className="sp" /><Btn icon="plus" onClick={() => setForm({})}>مستخدم</Btn></div>
          )}
          {d.users.some((u) => !u.active) && (
            <Card title={`🔔 طلبات الانضمام (${d.users.filter((u) => !u.active).length})`}>
              <div className="list">{d.users.filter((u) => !u.active).map((u) => <PendingCard key={u.id} u={u} />)}</div>
            </Card>
          )}
          <div className="list">{d.users.map((u) => (
            <button key={u.id} className="item" onClick={() => setForm(u)}>
              <div className="row"><b>{u.name}</b><Badge tone="blue">{ROLES[u.role]}</Badge><Badge tone={u.active ? 'green' : 'orange'}>{u.active ? 'نشط' : 'بانتظار التفعيل / موقوف'}</Badge></div>
              <div className="small muted">{u.phone} • {u.email}</div>
            </button>))}</div>
        </>
      )}
      {tab === 'perms' && (
        <Card title="تحديد ما يراه كل دور وما يستطيع تعديله أو اعتماده أو حذفه">
          <Field label="الدور"><Select value={role} onChange={setRole} options={Object.entries(ROLES).filter(([k]) => k !== 'admin').map(([value, label]) => ({ value, label }))} /></Field>
          <div className="scroll-x"><table className="tbl"><thead><tr><th>الوحدة</th>{ACT.map(([, l]) => <th key={l}>{l}</th>)}</tr></thead>
            <tbody>{MODULES.map((m) => (<tr key={m.id}><td>{m.label}</td>{ACT.map(([a]) => <td key={a}><input type="checkbox" checked={!!d.settings.perms[role]?.[m.id]?.includes(a)} onChange={() => toggle(m.id, a)} /></td>)}</tr>))}</tbody></table></div>
          <p className="small muted">المدير العام يحتفظ دائمًا بصلاحية كاملة. تُسجَّل جميع تعديلات الصلاحيات في سجل العمليات.</p>
        </Card>
      )}
      {form && <UserForm item={form.id ? form : null} onClose={() => setForm(null)} />}
    </div>
  );
}
