import React, { useState } from 'react';
import { Card, Badge, Btn, Field, Input, Select, Modal, Tabs, Empty, toast, Icon } from '../components/ui.jsx';
import { useDB, can, saveEntity, deleteEntity, touchCustomer } from '../lib/store.js';
import { GOVS } from '../lib/constants.js';
import { fmtDate, relTime } from '../lib/util.js';

function CustomerForm({ item, onClose }) {
  const [f, setF] = useState(item || { name: '', phone: '', email: '', address: '', contact: '', altContact: '', notes: '' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => { if (!f.name.trim()) return toast('اسم العميل مطلوب', true); saveEntity('customers', { ...f, lastContactAt: f.lastContactAt || Date.now() }, 'عميل'); toast('تم الحفظ'); onClose(); };
  return (
    <Modal title={item ? 'تعديل عميل' : 'عميل جديد'} onClose={onClose}>
      <Field label="اسم العميل / المؤسسة"><Input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
      <div className="two"><Field label="الهاتف"><Input value={f.phone} onChange={(e) => set('phone', e.target.value)} inputMode="tel" /></Field><Field label="البريد الإلكتروني"><Input value={f.email} onChange={(e) => set('email', e.target.value)} /></Field></div>
      <Field label="العنوان"><Input value={f.address} onChange={(e) => set('address', e.target.value)} /></Field>
      <div className="two"><Field label="الشخص المسؤول عن التواصل"><Input value={f.contact} onChange={(e) => set('contact', e.target.value)} /></Field><Field label="تواصل بديل"><Input value={f.altContact} onChange={(e) => set('altContact', e.target.value)} /></Field></div>
      <Field label="ملاحظات"><textarea className="inp" value={f.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
      <Btn icon="check" onClick={save}>حفظ</Btn>
    </Modal>
  );
}

function BuildingForm({ item, customerId, onClose }) {
  const d = useDB();
  const [f, setF] = useState(item || { customerId: customerId || d.customers[0]?.id, name: '', gov: GOVS[0], address: '', manager: '', phone: '' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => { if (!f.name.trim()) return toast('اسم المبنى مطلوب', true); saveEntity('buildings', f, 'مبنى'); toast('تم الحفظ'); onClose(); };
  return (
    <Modal title={item ? 'تعديل مبنى' : 'مبنى جديد'} onClose={onClose}>
      <Field label="العميل المالك / المتعاقد"><Select value={f.customerId} onChange={(v) => set('customerId', v)} options={d.customers.map((c) => ({ value: c.id, label: c.name }))} /></Field>
      <Field label="اسم المبنى أو البرج"><Input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
      <div className="two"><Field label="المحافظة"><Select value={f.gov} onChange={(v) => set('gov', v)} options={GOVS.map((g) => ({ value: g, label: g }))} /></Field><Field label="المنطقة / العنوان التفصيلي"><Input value={f.address} onChange={(e) => set('address', e.target.value)} /></Field></div>
      <div className="two"><Field label="مسؤول المبنى"><Input value={f.manager} onChange={(e) => set('manager', e.target.value)} /></Field><Field label="رقم التواصل"><Input value={f.phone} onChange={(e) => set('phone', e.target.value)} inputMode="tel" /></Field></div>
      <Btn icon="check" onClick={save}>حفظ</Btn>
    </Modal>
  );
}

export function Customers({ go, user }) {
  const d = useDB();
  const [tab, setTab] = useState('customers');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [sel, setSel] = useState(null);
  const canE = can(d, user, 'customers', 'e');
  const canD = can(d, user, 'customers', 'd');
  const stale = d.customers.filter((c) => Date.now() - (c.lastContactAt || 0) > 60 * 86400000);
  const cu = sel && d.customers.find((c) => c.id === sel);

  return (
    <div>
      <div className="row" style={{ marginBottom: 10 }}>
        <Input style={{ flex: 1, minWidth: 150 }} placeholder="بحث..." value={q} onChange={(e) => setQ(e.target.value)} />
        {canE && <Btn icon="plus" onClick={() => setForm({ kind: tab === 'customers' ? 'c' : 'b' })}>{tab === 'customers' ? 'عميل' : 'مبنى'}</Btn>}
      </div>
      <Tabs tabs={[{ value: 'customers', label: 'العملاء', count: d.customers.length }, { value: 'buildings', label: 'المباني', count: d.buildings.length }]} value={tab} onChange={setTab} />
      {tab === 'customers' && stale.length > 0 && <div className="alert warn" style={{ marginBottom: 10 }}>📞 {stale.length} عملاء لم يتم التواصل معهم منذ أكثر من 60 يومًا: {stale.map((c) => c.name).join('، ')}</div>}
      {tab === 'customers' && (
        <div className="list">
          {d.customers.filter((c) => (c.name + c.phone + c.contact).includes(q)).map((c) => {
            const els = d.elevators.filter((e) => e.customerId === c.id).length;
            return (
              <button key={c.id} className="item" onClick={() => setSel(c.id)}>
                <div className="row"><b>{c.name}</b><Badge tone="blue">{els} مصاعد</Badge><Badge tone="gray">{d.buildings.filter((b) => b.customerId === c.id).length} مباني</Badge><div className="sp" /><span className="small muted">آخر تواصل {relTime(c.lastContactAt)}</span></div>
                <div className="small muted">{c.contact} • {c.phone}</div>
              </button>
            );
          })}
        </div>
      )}
      {tab === 'buildings' && (
        <div className="list">
          {d.buildings.filter((b) => (b.name + b.address + b.gov).includes(q)).map((b) => (
            <div key={b.id} className="item" style={{ cursor: 'default' }}>
              <div className="row"><b>{b.name}</b><Badge tone="teal">{b.gov}</Badge><Badge tone="blue">{d.elevators.filter((e) => e.buildingId === b.id).length} مصاعد</Badge><div className="sp" />{canE && <Btn size="sm" kind="sec" onClick={() => setForm({ kind: 'b', item: b })}>تعديل</Btn>}{canD && <Btn size="sm" kind="ghost" onClick={() => { if (d.elevators.some((e) => e.buildingId === b.id)) return toast('لا يمكن حذف مبنى به مصاعد', true); if (confirm('حذف المبنى؟')) deleteEntity('buildings', b.id, 'مبنى', b.name); }}>حذف</Btn>}</div>
              <div className="small muted">{d.customers.find((c) => c.id === b.customerId)?.name} • {b.address} • المسؤول: {b.manager} {b.phone}</div>
              <div className="row">{d.elevators.filter((e) => e.buildingId === b.id).map((e) => <button key={e.id} className="pill" onClick={() => go('elevators', e.id)}>{e.id}</button>)}</div>
            </div>
          ))}
        </div>
      )}

      {cu && (
        <Modal wide title={cu.name} onClose={() => setSel(null)}>
          <dl className="kv"><dt>الهاتف</dt><dd>{cu.phone}</dd><dt>البريد</dt><dd>{cu.email}</dd><dt>العنوان</dt><dd>{cu.address}</dd><dt>مسؤول التواصل</dt><dd>{cu.contact} {cu.altContact && `• بديل: ${cu.altContact}`}</dd><dt>ملاحظات</dt><dd>{cu.notes || '—'}</dd><dt>آخر تواصل</dt><dd>{fmtDate(cu.lastContactAt)}</dd></dl>
          <div className="row" style={{ margin: '10px 0' }}>{canE && <><Btn size="sm" kind="sec" onClick={() => { setForm({ kind: 'c', item: cu }); setSel(null); }}>تعديل</Btn><Btn size="sm" kind="sec" icon="phone" onClick={() => { touchCustomer(cu.id); toast('تم تسجيل التواصل'); }}>تسجيل تواصل الآن</Btn><Btn size="sm" kind="sec" icon="plus" onClick={() => { setForm({ kind: 'b', customerId: cu.id }); setSel(null); }}>مبنى</Btn></>}</div>
          <h4>المباني والمصاعد</h4>
          {d.buildings.filter((b) => b.customerId === cu.id).map((b) => (<div key={b.id} style={{ margin: '6px 0' }}><b>{b.name}</b> <span className="muted small">({b.gov})</span><div className="row">{d.elevators.filter((e) => e.buildingId === b.id).map((e) => <button key={e.id} className="pill" onClick={() => go('elevators', e.id)}>{e.id}</button>)}</div></div>))}
          <h4 style={{ marginTop: 12 }}>العقود</h4>
          {d.contracts.filter((c) => c.customerId === cu.id).map((c) => <div key={c.id} className="small">• {c.no} - {c.type} - ينتهي {fmtDate(c.end)}</div>)}
          <h4 style={{ marginTop: 12 }}>آخر البلاغات</h4>
          {d.tickets.filter((t) => t.customerId === cu.id).slice(0, 5).map((t) => <div key={t.id} className="small">• <button className="btn ghost sm" onClick={() => go('tickets', t.id)}>{t.ref}</button> {t.description}</div>)}
        </Modal>
      )}
      {form?.kind === 'c' && <CustomerForm item={form.item} onClose={() => setForm(null)} />}
      {form?.kind === 'b' && <BuildingForm item={form.item} customerId={form.customerId} onClose={() => setForm(null)} />}
    </div>
  );
}
