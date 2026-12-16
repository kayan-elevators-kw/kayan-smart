import React, { useState } from 'react';
import { Card, Badge, Btn, Field, Input, Select, Modal, Tabs, Empty, Stat, toast } from '../components/ui.jsx';
import { useDB, can, saveContract, DAYMS, elLabel } from '../lib/store.js';
import { fmtDate, fmtMoney, toInputD, fromInput } from '../lib/util.js';

const TYPES = ['شامل', 'جزئي', 'زيارات فقط'];

function ContractForm({ item, onClose }) {
  const d = useDB();
  const [f, setF] = useState(item || { no: '', customerId: d.customers[0]?.id, elevatorIds: [], start: Date.now(), end: Date.now() + 365 * DAYMS, type: 'شامل', visitsPerYear: 12, value: 0, coverage: '', exclusions: '', warrantyEnd: Date.now(), docs: [] });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const els = d.elevators.filter((e) => e.customerId === f.customerId);
  const toggle = (id) => set('elevatorIds', f.elevatorIds.includes(id) ? f.elevatorIds.filter((x) => x !== id) : [...f.elevatorIds, id]);
  const save = () => { if (!f.elevatorIds.length) return toast('اختر المصاعد المشمولة', true); if (f.end <= f.start) return toast('تاريخ النهاية يجب أن يكون بعد البداية', true); saveContract({ ...f, value: +f.value, visitsPerYear: +f.visitsPerYear, alerted: false }); toast('تم حفظ العقد'); onClose(); };
  return (
    <Modal wide title={item ? `تعديل ${item.no}` : 'عقد جديد'} onClose={onClose}>
      <div className="two"><Field label="العميل"><Select value={f.customerId} onChange={(v) => { set('customerId', v); set('elevatorIds', []); }} options={d.customers.map((c) => ({ value: c.id, label: c.name }))} /></Field><Field label="نوع الصيانة"><Select value={f.type} onChange={(v) => set('type', v)} options={TYPES.map((t) => ({ value: t, label: t }))} /></Field></div>
      <Field label="المصاعد المشمولة"><div className="pills">{els.map((e) => <button key={e.id} className={`pill ${f.elevatorIds.includes(e.id) ? 'on' : ''}`} onClick={() => toggle(e.id)}>{e.id}</button>)}</div></Field>
      <div className="two"><Field label="بداية العقد"><Input type="date" value={toInputD(f.start)} onChange={(e) => set('start', fromInput(e.target.value))} /></Field><Field label="نهاية العقد"><Input type="date" value={toInputD(f.end)} onChange={(e) => set('end', fromInput(e.target.value))} /></Field></div>
      <div className="two"><Field label="عدد الزيارات سنويًا"><Input type="number" value={f.visitsPerYear} onChange={(e) => set('visitsPerYear', e.target.value)} /></Field><Field label="قيمة العقد (د.ك)"><Input type="number" value={f.value} onChange={(e) => set('value', e.target.value)} /></Field></div>
      <div className="two"><Field label="شروط التغطية"><Input value={f.coverage} onChange={(e) => set('coverage', e.target.value)} /></Field><Field label="الاستثناءات"><Input value={f.exclusions} onChange={(e) => set('exclusions', e.target.value)} /></Field></div>
      <Field label="نهاية الضمان"><Input type="date" value={toInputD(f.warrantyEnd)} onChange={(e) => set('warrantyEnd', fromInput(e.target.value))} /></Field>
      <Field label="المستندات المرفقة (أسماء الملفات)"><Input value={(f.docs || []).join('، ')} onChange={(e) => set('docs', e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean))} /></Field>
      <Btn icon="check" onClick={save}>حفظ العقد</Btn>
    </Modal>
  );
}

export default function Contracts({ user }) {
  const d = useDB();
  const [tab, setTab] = useState('active');
  const [form, setForm] = useState(null);
  const canE = can(d, user, 'contracts', 'e');
  const now = Date.now();
  const soon = now + d.settings.contractAlertDays * DAYMS;
  const st = (c) => (c.end < now ? 'expired' : c.end <= soon ? 'soon' : 'active');
  const groups = { active: d.contracts.filter((c) => st(c) !== 'expired'), soon: d.contracts.filter((c) => st(c) === 'soon'), expired: d.contracts.filter((c) => st(c) === 'expired') };
  const noContract = d.elevators.filter((e) => !d.contracts.some((c) => c.id === e.contractId && c.end >= now));
  const showFin = can(d, user, 'contracts', 'v');

  const compliance = (c) => {
    const elapsed = Math.max(0, Math.min(now, c.end) - c.start) / (365 * DAYMS);
    const required = Math.floor(elapsed * c.visitsPerYear) * c.elevatorIds.length;
    const done = d.visits.filter((v) => v.type === 'periodic' && c.elevatorIds.includes(v.elevatorId) && ['submitted', 'approved'].includes(v.status) && v.scheduledAt >= c.start && v.scheduledAt <= c.end).length;
    return { required, done };
  };

  return (
    <div className="grid">
      <div className="stats">
        <Stat label="عقود سارية" value={groups.active.length} color="#2e9d6a" onClick={() => setTab('active')} />
        <Stat label="تحتاج تجديدًا قريبًا" value={groups.soon.length} color="#e08a1e" onClick={() => setTab('soon')} />
        <Stat label="منتهية" value={groups.expired.length} color="#d64545" onClick={() => setTab('expired')} />
        <Stat label="مصاعد بلا عقد ساري" value={noContract.length} color="#606264" onClick={() => setTab('nocontract')} />
        {showFin && <Stat label="قيمة العقود السارية" value={fmtMoney(groups.active.reduce((s, c) => s + c.value, 0))} color="#24556c" onClick={() => setTab('active')} />}
      </div>
      <div className="row"><Tabs tabs={[{ value: 'active', label: 'السارية' }, { value: 'soon', label: 'قاربت الانتهاء' }, { value: 'expired', label: 'المنتهية' }, { value: 'nocontract', label: 'بلا عقد' }]} value={tab} onChange={setTab} /><div className="sp" />{canE && <Btn icon="plus" onClick={() => setForm({})}>عقد جديد</Btn>}</div>
      {tab === 'nocontract' ? (
        <Card>{noContract.map((e) => <div key={e.id} className="small" style={{ marginBottom: 6 }}>• {elLabel(d, e.id)}</div>)}</Card>
      ) : (
        <div className="list">
          {groups[tab].length === 0 && <Empty />}
          {groups[tab].map((c) => { const cp = compliance(c); return (
            <div key={c.id} className="item" style={{ cursor: 'default' }}>
              <div className="row"><b>{c.no}</b><Badge tone="blue">{c.type}</Badge><Badge tone={st(c) === 'expired' ? 'red' : st(c) === 'soon' ? 'orange' : 'green'}>{st(c) === 'expired' ? 'منتهي' : st(c) === 'soon' ? `ينتهي خلال ${Math.ceil((c.end - now) / DAYMS)} يوم` : 'ساري'}</Badge><div className="sp" />{canE && <Btn size="sm" kind="sec" onClick={() => setForm(c)}>تعديل / تجديد</Btn>}</div>
              <div>{d.customers.find((x) => x.id === c.customerId)?.name}</div>
              <div className="small muted">{fmtDate(c.start)} ← {fmtDate(c.end)} • {c.elevatorIds.length} مصاعد • {c.visitsPerYear} زيارة/سنة {showFin && `• ${fmtMoney(c.value)}`}</div>
              <div className="small">التغطية: {c.coverage || '—'} {c.exclusions && `• الاستثناءات: ${c.exclusions}`}</div>
              <div className="small">الضمان حتى: {fmtDate(c.warrantyEnd)} {c.docs?.length > 0 && `• 📎 ${c.docs.join('، ')}`}</div>
              <div className="row small"><span>الالتزام بالزيارات: {cp.done}/{cp.required}</span><div className="sp" />{cp.done < cp.required && <Badge tone="red">نقص {cp.required - cp.done} زيارات</Badge>}</div>
              <div className="bar"><i style={{ width: `${cp.required ? Math.min(100, (cp.done / cp.required) * 100) : 100}%`, background: cp.done < cp.required ? 'var(--red)' : 'var(--green)' }} /></div>
            </div>); })}
        </div>
      )}
      {form && <ContractForm item={form.id ? form : null} onClose={() => setForm(null)} />}
    </div>
  );
}
