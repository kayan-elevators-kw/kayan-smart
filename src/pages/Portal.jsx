import React, { useState } from 'react';
import { Card, Badge, Btn, Tabs, Empty, Modal, Stat } from '../components/ui.jsx';
import ReportView from '../components/ReportView.jsx';
import { NewTicketModal } from './Tickets.jsx';
import { ComplaintForm } from './AfterSales.jsx';
import { useDB, elevatorHealth, elLabel } from '../lib/store.js';
import { CATEGORIES, ELEVATOR_STATUS, PRIORITIES, TICKET_STATUS, VISIT_STATUS } from '../lib/constants.js';
import { fmtDate, fmtDT, fmtMoney } from '../lib/util.js';

// بوابة العميل: يرى بياناته فقط
export default function Portal({ user }) {
  const d = useDB();
  const [tab, setTab] = useState('elevators');
  const [nt, setNt] = useState(false); const [nc, setNc] = useState(false); const [rep, setRep] = useState(null);
  const cid = user.customerId;
  const me = d.customers.find((c) => c.id === cid);
  if (!me) return <Empty>لم يُربط هذا الحساب بعميل</Empty>;
  const els = d.elevators.filter((e) => e.customerId === cid);
  const tks = d.tickets.filter((t) => t.customerId === cid);
  const visits = d.visits.filter((v) => els.some((e) => e.id === v.elevatorId));
  const done = visits.filter((v) => v.status === 'approved');
  const contracts = d.contracts.filter((c) => c.customerId === cid);
  const comps = d.complaints.filter((c) => c.customerId === cid);
  return (
    <div className="grid">
      <Card><b style={{ fontSize: 18 }}>{me.name}</b><div className="small muted">مرحبًا بك في بوابة العملاء - هنا تتابع مصاعدك وبلاغاتك وتقارير الصيانة.</div></Card>
      <div className="stats">
        <Stat label="مصاعدي" value={els.length} color="#24556c" onClick={() => setTab('elevators')} />
        <Stat label="بلاغات مفتوحة" value={tks.filter((t) => t.status !== 'closed').length} color="#e08a1e" onClick={() => setTab('tickets')} />
        <Stat label="زيارات قادمة" value={visits.filter((v) => v.status === 'scheduled' && v.scheduledAt > Date.now()).length} color="#4382a1" onClick={() => setTab('visits')} />
        <Stat label="عقود سارية" value={contracts.filter((c) => c.end > Date.now()).length} color="#2e9d6a" onClick={() => setTab('contracts')} />
      </div>
      <div className="row"><Btn icon="alert" onClick={() => setNt(true)}>الإبلاغ عن عطل</Btn><Btn kind="sec" icon="heart" onClick={() => setNc(true)}>شكوى / اقتراح</Btn></div>
      <Tabs tabs={[{ value: 'elevators', label: 'مصاعدي' }, { value: 'tickets', label: 'بلاغاتي' }, { value: 'visits', label: 'مواعيد الصيانة' }, { value: 'reports', label: 'التقارير' }, { value: 'contracts', label: 'العقود' }, { value: 'complaints', label: 'شكاواي' }]} value={tab} onChange={setTab} />
      {tab === 'elevators' && <div className="grid g3">{els.map((e) => { const h = elevatorHealth(d, e.id); return <div key={e.id} className="item" style={{ cursor: 'default' }}><div className="row"><b>{e.id}</b><Badge tone={ELEVATOR_STATUS[e.status].tone}>{ELEVATOR_STATUS[e.status].label}</Badge></div><div className="small muted">{d.buildings.find((b) => b.id === e.buildingId)?.name}</div><div className="small">{e.type} • {e.maker}</div><div className="small muted">آخر صيانة معتمدة: {fmtDate(done.filter((v) => v.elevatorId === e.id).sort((a, b) => b.finishedAt - a.finishedAt)[0]?.finishedAt)}</div></div>; })}</div>}
      {tab === 'tickets' && <div className="list">{tks.length === 0 && <Empty />}{tks.map((t) => <div key={t.id} className="item" style={{ cursor: 'default' }}><div className="row"><b>{t.ref}</b><Badge tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Badge><Badge tone={PRIORITIES[t.priority].tone}>{PRIORITIES[t.priority].label}</Badge></div><div>{CATEGORIES[t.category]} - {t.elevatorId}</div><div className="small muted">{t.description} • {fmtDT(t.createdAt)}</div></div>)}</div>}
      {tab === 'visits' && <div className="list">{visits.length === 0 && <Empty />}{visits.filter((v) => v.status !== 'cancelled').sort((a, b) => b.scheduledAt - a.scheduledAt).map((v) => <div key={v.id} className="item" style={{ cursor: 'default' }}><div className="row"><b>{v.wo}</b><Badge tone={VISIT_STATUS[v.status].tone}>{VISIT_STATUS[v.status].label}</Badge><div className="sp" /><span className="small muted">{fmtDT(v.scheduledAt)}</span></div><div className="small muted">{elLabel(d, v.elevatorId)}</div></div>)}</div>}
      {tab === 'reports' && <div className="list">{done.length === 0 && <Empty>لا توجد تقارير معتمدة</Empty>}{done.map((v) => <button key={v.id} className="item" onClick={() => setRep(v)}><b>{v.wo} - {v.elevatorId}</b><span className="small muted">{fmtDT(v.finishedAt)}</span></button>)}</div>}
      {tab === 'contracts' && <div className="list">{contracts.map((c) => <div key={c.id} className="item" style={{ cursor: 'default' }}><div className="row"><b>{c.no}</b><Badge tone="blue">{c.type}</Badge></div><div className="small muted">{fmtDate(c.start)} ← {fmtDate(c.end)} • {c.visitsPerYear} زيارة سنويًا • {c.elevatorIds.join('، ')}</div><div className="small">الضمان حتى {fmtDate(c.warrantyEnd)}</div></div>)}</div>}
      {tab === 'complaints' && <div className="list">{comps.length === 0 && <Empty />}{comps.map((c) => <div key={c.id} className="item" style={{ cursor: 'default' }}><div className="row"><b>{c.no}</b><Badge tone={{ new: 'red', in_progress: 'orange', resolved: 'green' }[c.status]}>{{ new: 'جديدة', in_progress: 'قيد المعالجة', resolved: 'تم الحل' }[c.status]}</Badge></div><div>{c.subject}</div></div>)}</div>}
      {nt && <NewTicketModal elevators={els} source="customer" onClose={() => setNt(false)} />}
      {nc && <ComplaintForm customers={[me]} defaultCustomer={cid} onClose={() => setNc(false)} />}
      {rep && <Modal wide title={`تقرير ${rep.wo}`} onClose={() => setRep(null)}><ReportView visit={rep} /></Modal>}
    </div>
  );
}
