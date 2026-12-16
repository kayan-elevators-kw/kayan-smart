import React, { useState } from 'react';
import { Card, Badge, Btn, Field, Input, Select, Modal, Tabs, Empty, Stat, toast } from '../components/ui.jsx';
import { useDB, can, savePart, deletePart, receivePart, decidePartRequest, elLabel } from '../lib/store.js';
import { fmtDate, fmtDT, fmtMoney, downloadCSV, relTime } from '../lib/util.js';

function PartForm({ item, onClose }) {
  const [f, setF] = useState(item || { code: '', name: '', type: '', model: '', qty: 0, min: 1, price: 0, supplier: '' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => { if (!f.name.trim() || !f.code.trim()) return toast('الاسم والكود مطلوبان', true); savePart({ ...f, qty: +f.qty, min: +f.min, price: +f.price }); toast('تم الحفظ'); onClose(); };
  return (
    <Modal title={item ? 'تعديل قطعة' : 'قطعة جديدة'} onClose={onClose}>
      <div className="two"><Field label="الكود التعريفي"><Input value={f.code} onChange={(e) => set('code', e.target.value)} /></Field><Field label="اسم القطعة"><Input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field></div>
      <div className="two"><Field label="النوع"><Input value={f.type} onChange={(e) => set('type', e.target.value)} /></Field><Field label="الموديل"><Input value={f.model} onChange={(e) => set('model', e.target.value)} /></Field></div>
      <div className="two"><Field label="الكمية المتاحة"><Input type="number" value={f.qty} onChange={(e) => set('qty', e.target.value)} /></Field><Field label="الحد الأدنى"><Input type="number" value={f.min} onChange={(e) => set('min', e.target.value)} /></Field></div>
      <div className="two"><Field label="سعر الشراء (د.ك)"><Input type="number" step="0.001" value={f.price} onChange={(e) => set('price', e.target.value)} /></Field><Field label="المورد"><Input value={f.supplier} onChange={(e) => set('supplier', e.target.value)} /></Field></div>
      <Btn icon="check" onClick={save}>حفظ</Btn>
    </Modal>
  );
}

export default function Inventory({ user }) {
  const d = useDB();
  const [tab, setTab] = useState('requests');
  const [form, setForm] = useState(null);
  const [recv, setRecv] = useState(null);
  const [qty, setQty] = useState(1);
  const canE = can(d, user, 'inventory', 'e'), canA = can(d, user, 'inventory', 'a'), canD = can(d, user, 'inventory', 'd');
  const low = d.parts.filter((p) => p.qty < p.min);
  const pending = d.partRequests.filter((r) => r.status === 'pending');
  const usage = d.elevators.map((e) => ({ e, n: d.partMoves.filter((m) => m.elevatorId === e.id && m.kind === 'out').reduce((s, m) => s + m.qty * (d.parts.find((p) => p.id === m.partId)?.price || 0), 0) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);

  return (
    <div className="grid">
      <div className="stats">
        <Stat label="أصناف القطع" value={d.parts.length} color="#4382a1" onClick={() => setTab('parts')} />
        <Stat label="تحت الحد الأدنى" value={low.length} color="#d64545" onClick={() => setTab('parts')} />
        <Stat label="طلبات صرف معلقة" value={pending.length} color="#e08a1e" onClick={() => setTab('requests')} />
        <Stat label="قيمة المخزون" value={fmtMoney(d.parts.reduce((s, p) => s + p.qty * p.price, 0))} color="#2e9d6a" onClick={() => setTab('parts')} />
      </div>
      {low.length > 0 && <div className="alert warn">⚠️ مخزون منخفض: {low.map((p) => `${p.name} (${p.qty}/${p.min})`).join('، ')}</div>}
      <Tabs tabs={[{ value: 'requests', label: 'طلبات الصرف', count: pending.length }, { value: 'parts', label: 'قطع الغيار' }, { value: 'moves', label: 'سجل الحركة' }, { value: 'usage', label: 'استهلاك المصاعد' }]} value={tab} onChange={setTab} />

      {tab === 'requests' && (
        <div className="list">{d.partRequests.length === 0 && <Empty />}{d.partRequests.map((r) => {
          const p = d.parts.find((x) => x.id === r.partId);
          return (
            <div key={r.id} className="item" style={{ cursor: 'default' }}>
              <div className="row"><b>{r.name} × {r.qty}</b><Badge tone={{ pending: 'orange', issued: 'green', rejected: 'red', unavailable: 'red', approved: 'blue' }[r.status]}>{{ pending: 'بانتظار القرار', issued: 'تم الصرف', rejected: 'مرفوض', unavailable: 'غير متوفر', approved: 'تمت الموافقة' }[r.status]}</Badge><div className="sp" /><span className="small muted">{relTime(r.at)}</span></div>
              <div className="small muted">{r.reason} • الفني: {d.users.find((u) => u.id === r.techId)?.name} • {elLabel(d, r.elevatorId)}</div>
              {p && <div className="small">المتاح بالمخزن: <b>{p.qty}</b></div>}
              {r.note && <div className="small">{r.note}</div>}
              {canA && r.status === 'pending' && <div className="row"><Btn size="sm" kind="green" onClick={() => { decidePartRequest(r.id, 'issue'); toast('تمت المعالجة'); }}>صرف</Btn><Btn size="sm" kind="red" onClick={() => { const n = prompt('سبب الرفض؟') || ''; decidePartRequest(r.id, 'rejected', n); }}>رفض</Btn><Btn size="sm" kind="sec" onClick={() => decidePartRequest(r.id, 'unavailable', 'القطعة غير متوفرة - يلزم شراؤها')}>غير متوفر</Btn></div>}
            </div>
          );
        })}</div>
      )}

      {tab === 'parts' && (
        <Card actions={<>{canE && <Btn size="sm" icon="plus" onClick={() => setForm({})}>قطعة</Btn>}<Btn size="sm" kind="sec" icon="dl" onClick={() => downloadCSV('parts.csv', [['الكود', 'القطعة', 'النوع', 'الموديل', 'المتاح', 'الحد الأدنى', 'السعر', 'المورد'], ...d.parts.map((p) => [p.code, p.name, p.type, p.model, p.qty, p.min, p.price, p.supplier])])}>CSV</Btn></>}>
          <div className="scroll-x"><table className="tbl"><thead><tr><th>الكود</th><th>القطعة</th><th>النوع / الموديل</th><th>المتاح</th><th>الحد الأدنى</th><th>السعر</th><th>المورد</th><th>آخر استلام</th><th /></tr></thead>
            <tbody>{d.parts.map((p) => (
              <tr key={p.id}><td>{p.code}</td><td><b>{p.name}</b></td><td>{p.type} / {p.model}</td><td><Badge tone={p.qty < p.min ? 'red' : 'green'}>{p.qty}</Badge></td><td>{p.min}</td><td>{fmtMoney(p.price)}</td><td>{p.supplier}</td><td>{fmtDate(p.receivedAt)}</td>
                <td><div className="row">{canE && <><Btn size="sm" kind="sec" onClick={() => { setRecv(p); setQty(1); }}>استلام</Btn><Btn size="sm" kind="ghost" onClick={() => setForm(p)}>تعديل</Btn></>}{canD && <Btn size="sm" kind="ghost" onClick={() => confirm('حذف القطعة؟') && deletePart(p.id)}>حذف</Btn>}</div></td></tr>))}</tbody></table></div>
        </Card>
      )}

      {tab === 'moves' && (
        <Card>{d.partMoves.length === 0 ? <Empty>لا توجد حركات بعد</Empty> : (<div className="scroll-x"><table className="tbl"><thead><tr><th>التاريخ</th><th>القطعة</th><th>الحركة</th><th>الكمية</th><th>المصعد / أمر العمل</th><th>بواسطة</th></tr></thead><tbody>{d.partMoves.map((m) => <tr key={m.id}><td>{fmtDT(m.at)}</td><td>{d.parts.find((p) => p.id === m.partId)?.name}</td><td><Badge tone={m.kind === 'in' ? 'green' : 'orange'}>{m.kind === 'in' ? 'استلام' : 'صرف'}</Badge></td><td>{m.qty}</td><td>{m.elevatorId || '—'} {m.woId || ''}</td><td>{d.users.find((u) => u.id === m.by)?.name}</td></tr>)}</tbody></table></div>)}</Card>
      )}

      {tab === 'usage' && (
        <Card title="تكلفة قطع الغيار المصروفة لكل مصعد (لاكتشاف التكاليف المرتفعة)">
          {usage.length === 0 ? <Empty>لا توجد بيانات صرف كافية بعد</Empty> : usage.map(({ e, n }) => <div key={e.id} style={{ marginBottom: 8 }}><div className="row small"><b>{elLabel(d, e.id)}</b><div className="sp" />{fmtMoney(n)}</div><div className="bar"><i style={{ width: `${(n / usage[0].n) * 100}%` }} /></div></div>)}
        </Card>
      )}

      {form && <PartForm item={form.id ? form : null} onClose={() => setForm(null)} />}
      {recv && <Modal title={`استلام: ${recv.name}`} onClose={() => setRecv(null)}><Field label="الكمية المستلمة"><Input type="number" min="1" value={qty} onChange={(e) => setQty(+e.target.value)} /></Field><Btn icon="check" onClick={() => { receivePart(recv.id, qty); toast('تم الاستلام'); setRecv(null); }}>تأكيد الاستلام</Btn></Modal>}
    </div>
  );
}
