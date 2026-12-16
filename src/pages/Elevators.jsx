import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Card, Badge, Btn, Field, Input, Select, Modal, Tabs, Empty, toast, Icon } from '../components/ui.jsx';
import ReportView from '../components/ReportView.jsx';
import { NewTicketModal } from './Tickets.jsx';
import { useDB, can, saveEntity, elevatorHealth, addVisit, elLabel } from '../lib/store.js';
import { ELEVATOR_STATUS, ELEVATOR_TYPES, CATEGORIES, VISIT_STATUS, VISIT_RESULTS, PRIORITIES } from '../lib/constants.js';
import { fmtDate, fmtDT, printPage } from '../lib/util.js';

export function QR({ text, size = 160 }) {
  const [src, setSrc] = useState('');
  useEffect(() => { QRCode.toDataURL(text, { margin: 1, width: size * 2, color: { dark: '#17394a' } }).then(setSrc); }, [text, size]);
  return src ? <img className="qr" src={src} width={size} height={size} alt="QR" /> : null;
}

function ElevatorForm({ item, onClose }) {
  const d = useDB();
  const nextId = `EL-${String(Math.max(0, ...d.elevators.map((e) => +e.id.replace(/\D/g, '') || 0)) + 1).padStart(3, '0')}`;
  const [f, setF] = useState(item || { id: nextId, buildingId: d.buildings[0]?.id, type: ELEVATOR_TYPES[0], maker: '', model: '', capacity: '', floors: 5, installedAt: Date.now(), machine: '', control: '', doors: '', status: 'working', techId: '', contractId: '' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => {
    if (!f.maker.trim()) return toast('الشركة المصنعة مطلوبة', true);
    const b = d.buildings.find((x) => x.id === f.buildingId);
    saveEntity('elevators', { ...f, customerId: b.customerId, floors: +f.floors || 0, techId: f.techId || null, contractId: f.contractId || null }, 'مصعد', 'id'); toast('تم حفظ المصعد'); onClose();
  };
  return (
    <Modal title={item ? 'تعديل مصعد' : 'مصعد جديد'} onClose={onClose}>
      <div className="two"><Field label="الرقم التعريفي"><Input value={f.id} disabled={!!item} onChange={(e) => set('id', e.target.value.toUpperCase())} /></Field><Field label="المبنى"><Select value={f.buildingId} onChange={(v) => set('buildingId', v)} options={d.buildings.map((b) => ({ value: b.id, label: b.name }))} /></Field></div>
      <div className="two"><Field label="نوع المصعد"><Select value={f.type} onChange={(v) => set('type', v)} options={ELEVATOR_TYPES.map((t) => ({ value: t, label: t }))} /></Field><Field label="الحالة"><Select value={f.status} onChange={(v) => set('status', v)} options={Object.entries(ELEVATOR_STATUS).map(([value, s]) => ({ value, label: s.label }))} /></Field></div>
      <div className="two"><Field label="الشركة المصنعة"><Input value={f.maker} onChange={(e) => set('maker', e.target.value)} /></Field><Field label="الموديل"><Input value={f.model} onChange={(e) => set('model', e.target.value)} /></Field></div>
      <div className="two"><Field label="الحمولة"><Input value={f.capacity} onChange={(e) => set('capacity', e.target.value)} /></Field><Field label="عدد الطوابق"><Input type="number" value={f.floors} onChange={(e) => set('floors', e.target.value)} /></Field></div>
      <div className="two"><Field label="بيانات الماكينة"><Input value={f.machine} onChange={(e) => set('machine', e.target.value)} /></Field><Field label="لوحة التحكم"><Input value={f.control} onChange={(e) => set('control', e.target.value)} /></Field></div>
      <div className="two"><Field label="نظام الأبواب"><Input value={f.doors} onChange={(e) => set('doors', e.target.value)} /></Field><Field label="الفني المسؤول"><Select value={f.techId || ''} onChange={(v) => set('techId', v)} placeholder="—" options={d.users.filter((u) => u.role === 'technician').map((u) => ({ value: u.id, label: u.name }))} /></Field></div>
      <Field label="عقد الصيانة"><Select value={f.contractId || ''} onChange={(v) => set('contractId', v)} placeholder="بدون عقد" options={d.contracts.map((c) => ({ value: c.id, label: c.no }))} /></Field>
      <Btn icon="check" onClick={save}>حفظ</Btn>
    </Modal>
  );
}

function ElevatorDetail({ id, go, user }) {
  const d = useDB();
  const e = d.elevators.find((x) => x.id === id);
  const [tab, setTab] = useState('info');
  const [edit, setEdit] = useState(false);
  const [nt, setNt] = useState(false);
  const [rep, setRep] = useState(null);
  if (!e) return <Empty>المصعد غير موجود</Empty>;
  const h = elevatorHealth(d, e.id);
  const b = d.buildings.find((x) => x.id === e.buildingId);
  const c = d.contracts.find((x) => x.id === e.contractId);
  const tks = d.tickets.filter((t) => t.elevatorId === e.id);
  const visits = d.visits.filter((v) => v.elevatorId === e.id && v.status !== 'cancelled').sort((a, b2) => b2.scheduledAt - a.scheduledAt);
  const moves = d.partMoves.filter((m) => m.elevatorId === e.id);
  const byCat = Object.entries(tks.reduce((a, t) => ({ ...a, [t.category]: (a[t.category] || 0) + 1 }), {})).sort((x, y) => y[1] - x[1]);
  const canTech = can(d, user, 'tasks', 'e');
  const startNew = () => { const v = addVisit({ type: 'inspect', elevatorId: e.id, techId: user.id, scheduledAt: Date.now(), note: 'زيارة بدأت من مسح QR' }); go('tasks', v.id); };
  const qrText = `kayan://elevator/${e.id}`;

  return (
    <div className="grid">
      <div className="row no-print"><Btn kind="sec" icon="back" onClick={() => go('elevators')}>رجوع</Btn><div className="sp" />{canTech && <Btn icon="wrench" onClick={startNew}>بدء زيارة جديدة</Btn>}{can(d, user, 'tickets', 'e') && <Btn kind="sec" icon="alert" onClick={() => setNt(true)}>بلاغ</Btn>}{can(d, user, 'elevators', 'e') && <Btn kind="sec" onClick={() => setEdit(true)}>تعديل</Btn>}</div>
      <Card>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h3 style={{ fontSize: 20 }}>{e.id} <Badge tone={ELEVATOR_STATUS[e.status].tone}>{ELEVATOR_STATUS[e.status].label}</Badge></h3>
            <div className="muted">{b?.name} • {b?.gov} • {d.customers.find((x) => x.id === e.customerId)?.name}</div>
            <div className="health" style={{ marginTop: 12 }}>
              <div className="ring" style={{ '--c': `var(--${h.tone})`, '--p': h.score }}><span>{h.score}</span></div>
              <div><b>الملف الصحي: {h.label}</b><div className="small muted">{h.faults90} أعطال / 90 يومًا • {h.emergencies} طارئة • {h.repeats} متكررة</div></div>
            </div>
          </div>
          <div style={{ textAlign: 'center' }}><QR text={qrText} /><div className="small muted">QR المصعد</div><Btn size="sm" kind="ghost" icon="print" className="no-print" onClick={printPage}>طباعة الملصق</Btn></div>
        </div>
        {h.repeats > 0 && <div className="alert warn" style={{ marginTop: 12 }}>⚠️ أعطال متكررة مسجلة - يلزم مراجعة السبب الجذري وفحص إضافي.</div>}
      </Card>
      <Tabs tabs={[{ value: 'info', label: 'البيانات الفنية' }, { value: 'visits', label: 'سجل الصيانة', count: visits.length }, { value: 'faults', label: 'الأعطال', count: tks.length }, { value: 'parts', label: 'قطع الغيار', count: moves.length }]} value={tab} onChange={setTab} />
      {tab === 'info' && (
        <Card><dl className="kv">
          <dt>النوع</dt><dd>{e.type}</dd><dt>الشركة / الموديل</dt><dd>{e.maker} {e.model}</dd><dt>الحمولة</dt><dd>{e.capacity}</dd><dt>الطوابق</dt><dd>{e.floors}</dd>
          <dt>تاريخ التركيب</dt><dd>{fmtDate(e.installedAt)}</dd><dt>الماكينة</dt><dd>{e.machine}</dd><dt>لوحة التحكم</dt><dd>{e.control}</dd><dt>الأبواب</dt><dd>{e.doors}</dd>
          <dt>الفني المسؤول</dt><dd>{d.users.find((u) => u.id === e.techId)?.name || '—'}</dd>
          <dt>عقد الصيانة</dt><dd>{c ? `${c.no} (${c.type}) - ينتهي ${fmtDate(c.end)}` : e.contractId ? <Badge tone="blue">مرتبط بعقد</Badge> : <Badge tone="red">لا يوجد عقد</Badge>}</dd>
        </dl></Card>
      )}
      {tab === 'visits' && (<div className="list">{visits.length === 0 && <Empty />}{visits.map((v) => (
        <button key={v.id} className="item" onClick={() => (v.report && !v.report.draft ? setRep(v) : go('tasks', v.id))}>
          <div className="row"><b>{v.wo}</b><Badge tone={VISIT_STATUS[v.status].tone}>{VISIT_STATUS[v.status].label}</Badge><div className="sp" /><span className="small muted">{fmtDT(v.scheduledAt)}</span></div>
          <div className="small muted">{d.users.find((u) => u.id === v.techId)?.name} {v.report?.result ? `• ${VISIT_RESULTS[v.report.result]}` : ''}</div>
        </button>))}</div>)}
      {tab === 'faults' && (
        <Card>
          {byCat.length > 0 && <div className="row" style={{ marginBottom: 10 }}>{byCat.map(([k, n]) => <Badge key={k} tone={n >= 3 ? 'red' : 'blue'}>{CATEGORIES[k]}: {n}</Badge>)}</div>}
          {tks.length === 0 ? <Empty>لا أعطال مسجلة</Empty> : tks.map((t) => <div key={t.id} className="row" style={{ marginBottom: 8 }}><button className="btn ghost sm" onClick={() => go('tickets', t.id)}>{t.ref}</button><span>{CATEGORIES[t.category]}</span><Badge tone={PRIORITIES[t.priority].tone}>{PRIORITIES[t.priority].label}</Badge><span className="small muted">{fmtDate(t.createdAt)}</span></div>)}
        </Card>
      )}
      {tab === 'parts' && (<Card>{moves.length === 0 ? <Empty>لا توجد قطع مصروفة لهذا المصعد</Empty> : moves.map((m) => <div key={m.id} className="small" style={{ marginBottom: 6 }}>• {d.parts.find((p) => p.id === m.partId)?.name} × {m.qty} — {fmtDate(m.at)} ({m.woId})</div>)}</Card>)}
      {edit && <ElevatorForm item={e} onClose={() => setEdit(false)} />}
      {nt && <NewTicketModal elevators={[e]} onClose={() => setNt(false)} onCreated={(t) => go('tickets', t.id)} />}
      {rep && <Modal wide title={`تقرير ${rep.wo}`} onClose={() => setRep(null)}><ReportView visit={rep} /></Modal>}
    </div>
  );
}

export default function Elevators({ route, go, user }) {
  const d = useDB();
  const [q, setQ] = useState(''); const [st, setSt] = useState(''); const [add, setAdd] = useState(false);
  if (route.id) return <ElevatorDetail id={route.id} go={go} user={user} />;
  const list = d.elevators.filter((e) => (!st || e.status === st) && (e.id + elLabel(d, e.id) + e.maker + e.model).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div className="row" style={{ marginBottom: 12 }}>
        <Input style={{ flex: 1, minWidth: 150 }} placeholder="بحث برقم المصعد أو المبنى أو الشركة..." value={q} onChange={(e) => setQ(e.target.value)} />
        <Select style={{ width: 170 }} value={st} onChange={setSt} placeholder="كل الحالات" options={Object.entries(ELEVATOR_STATUS).map(([value, s]) => ({ value, label: s.label }))} />
        {can(d, user, 'elevators', 'e') && <Btn icon="plus" onClick={() => setAdd(true)}>مصعد</Btn>}
      </div>
      <div className="grid g3">
        {list.map((e) => { const h = elevatorHealth(d, e.id); return (
          <button key={e.id} className="item" onClick={() => go('elevators', e.id)}>
            <div className="row"><b>{e.id}</b><Badge tone={ELEVATOR_STATUS[e.status].tone}>{ELEVATOR_STATUS[e.status].label}</Badge></div>
            <div className="small muted">{d.buildings.find((b) => b.id === e.buildingId)?.name}</div>
            <div className="small">{e.type} • {e.maker} {e.model}</div>
            <div className="bar"><i style={{ width: `${h.score}%`, background: `var(--${h.tone})` }} /></div>
            <div className="small muted">الصحة {h.score}% • {h.label}</div>
          </button>); })}
      </div>
      {list.length === 0 && <Empty />}
      {add && <ElevatorForm onClose={() => setAdd(false)} />}
    </div>
  );
}
