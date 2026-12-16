import React, { useMemo, useState } from 'react';
import { Card, Badge, Btn, Field, Input, Select, Modal, Tabs, Empty, Alert, PhotoPicker, MediaImg, toast, Icon } from '../components/ui.jsx';
import { useDB, can, createTicket, assignTicket, updateTicket, suggestTechnicians, elLabel } from '../lib/store.js';
import { CATEGORIES, ELEVATOR_STATUS, PRIORITIES, TICKET_STATUS, VISIT_STATUS } from '../lib/constants.js';
import { fmtDT, relTime, durText, toInputDT, fromInput, printPage } from '../lib/util.js';

export function NewTicketModal({ onClose, elevators, source = 'cs', onCreated, user }) {
  const d = useDB();
  const [f, setF] = useState({ elevatorId: elevators[0]?.id || '', category: 'doors', priority: 'medium', description: '', reporter: '', reporterPhone: '', photos: [] });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => {
    if (!f.elevatorId) return toast('اختر المصعد', true);
    if (!f.description.trim() && f.category !== 'inspect') return toast('اكتب وصف العطل', true);
    const t = createTicket({ ...f, source });
    toast(`تم تسجيل البلاغ ${t.ref}`);
    onCreated?.(t); onClose();
  };
  return (
    <Modal title="تسجيل بلاغ جديد" onClose={onClose}>
      <Field label="المصعد"><Select value={f.elevatorId} onChange={(v) => set('elevatorId', v)} options={elevators.map((e) => ({ value: e.id, label: elLabel(d, e.id) }))} /></Field>
      <div className="two">
        <Field label="نوع المشكلة"><Select value={f.category} onChange={(v) => set('category', v)} options={Object.entries(CATEGORIES).map(([value, label]) => ({ value, label }))} /></Field>
        <Field label="درجة الأولوية"><Select value={f.priority} onChange={(v) => set('priority', v)} options={Object.entries(PRIORITIES).map(([value, p]) => ({ value, label: p.label }))} /></Field>
      </div>
      {f.priority === 'critical' && <Alert kind="danger">البلاغ الطارئ يصل فورًا للمسؤولين ويُصعَّد تلقائيًا إن لم يُعيَّن له فريق. في حالة احتجاز أشخاص اتصل أيضًا بخدمات الطوارئ المعتمدة.</Alert>}
      <Field label="وصف العطل"><textarea className="inp" value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="اشرح المشكلة..." /></Field>
      <div className="two">
        <Field label="مقدم البلاغ"><Input value={f.reporter} onChange={(e) => set('reporter', e.target.value)} /></Field>
        <Field label="هاتف مقدم البلاغ"><Input value={f.reporterPhone} onChange={(e) => set('reporterPhone', e.target.value)} inputMode="tel" /></Field>
      </div>
      <PhotoPicker label="صور توضيحية" ids={f.photos} onChange={(v) => set('photos', v)} />
      <div className="row"><Btn onClick={save} icon="check">تسجيل البلاغ</Btn><Btn kind="sec" onClick={onClose}>إلغاء</Btn></div>
    </Modal>
  );
}

function AssignPanel({ ticket, onDone }) {
  const d = useDB();
  const sugg = useMemo(() => suggestTechnicians(d, ticket.elevatorId, ticket.category), [d, ticket.elevatorId, ticket.category]);
  const [tech, setTech] = useState(ticket.techId || sugg[0]?.user.id);
  const [when, setWhen] = useState(toInputDT(Date.now() + (ticket.priority === 'critical' ? 0 : 3600000)));
  return (
    <div>
      <p className="muted small">ترتيب ذكي حسب التخصص والمنطقة والتوفر:</p>
      <div className="list" style={{ marginBottom: 12 }}>
        {sugg.map((s, i) => (
          <button key={s.user.id} className="item" style={tech === s.user.id ? { borderColor: 'var(--blue-d)', background: '#f0f7fa' } : null} onClick={() => setTech(s.user.id)}>
            <div className="row"><b>{s.user.name}</b>{i === 0 && <Badge tone="green">الأنسب</Badge>}<div className="sp" /><span className="small muted">{s.score} نقطة</span></div>
            <div className="small muted">{s.reasons.join(' • ')}</div>
          </button>
        ))}
      </div>
      <Field label="موعد التنفيذ"><Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></Field>
      <Btn icon="check" onClick={() => { assignTicket(ticket.id, tech, fromInput(when)); toast('تم تعيين الفني'); onDone(); }}>تأكيد التعيين</Btn>
    </div>
  );
}

function TicketDetail({ id, go, user }) {
  const d = useDB();
  const t = d.tickets.find((x) => x.id === id);
  const [assign, setAssign] = useState(false);
  if (!t) return <Empty>البلاغ غير موجود</Empty>;
  const canEdit = can(d, user, 'tickets', 'e');
  const el = d.elevators.find((e) => e.id === t.elevatorId);
  const cust = d.customers.find((c) => c.id === t.customerId);
  const visits = d.visits.filter((v) => v.ticketId === t.id);
  const tech = d.users.find((u) => u.id === t.techId);
  const steps = [
    ['استلام البلاغ', t.receivedAt], ['تحرك الفريق / التعيين', t.dispatchedAt], ['الوصول للموقع', t.arrivedAt], ['إغلاق البلاغ', t.closedAt],
  ];
  return (
    <div className="grid">
      <div className="row no-print"><Btn kind="sec" icon="back" onClick={() => go('tickets')}>رجوع</Btn><div className="sp" />{t.priority === 'critical' && <Btn kind="sec" icon="print" onClick={printPage}>تقرير الواقعة</Btn>}</div>
      <Card title={`${t.ref} - ${CATEGORIES[t.category]}`} actions={<><Badge tone={PRIORITIES[t.priority].tone}>{PRIORITIES[t.priority].label}</Badge><Badge tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Badge></>}>
        {t.repeat && <Alert kind="warn">⚠️ عطل متكرر: تكرر نفس النوع في هذا المصعد خلال {d.settings.repeatFaultDays} يومًا - يلزم مراجعة فنية متخصصة للسبب الجذري.</Alert>}
        {t.escalated && <Alert kind="danger">تم تصعيد هذا البلاغ تلقائيًا للإدارة لعدم الاستجابة خلال {d.settings.escalationMin} دقائق.</Alert>}
        <dl className="kv" style={{ marginTop: 10 }}>
          <dt>العميل</dt><dd>{cust?.name}</dd>
          <dt>المصعد</dt><dd><button className="btn ghost sm" onClick={() => go('elevators', t.elevatorId)}>{elLabel(d, t.elevatorId)}</button></dd>
          <dt>الوصف</dt><dd>{t.description || '—'}</dd>
          <dt>مقدم البلاغ</dt><dd>{t.reporter || '—'} {t.reporterPhone}</dd>
          <dt>سُجل بواسطة</dt><dd>{d.users.find((u) => u.id === t.createdBy)?.name || '—'} • {fmtDT(t.createdAt)}</dd>
          <dt>الفني المكلف</dt><dd>{tech ? tech.name : 'لم يُعيَّن'}</dd>
          <dt>الحالة الحالية</dt><dd>{el && <Badge tone={ELEVATOR_STATUS[el.status].tone}>{ELEVATOR_STATUS[el.status].label}</Badge>}</dd>
        </dl>
        {t.photos?.length > 0 && <div className="photos" style={{ marginTop: 10 }}>{t.photos.map((p) => <MediaImg key={p} id={p} />)}</div>}
      </Card>
      <Card title="التسلسل الزمني">
        <div className="list">
          {steps.map(([l, v], i) => <div key={l} className="row"><Badge tone={v ? 'green' : 'gray'}>{v ? '✓' : '…'}</Badge><span>{l}</span><div className="sp" /><span className="small muted">{fmtDT(v)}</span></div>)}
          <div className="small muted">زمن الاستجابة: {durText(t.arrivedAt && t.receivedAt ? t.arrivedAt - t.receivedAt : null)} • زمن الإصلاح: {durText(t.closedAt ? t.closedAt - t.receivedAt : null)}</div>
        </div>
      </Card>
      {canEdit && t.status !== 'closed' && (
        <Card title="الإجراءات" className="no-print">
          <div className="row">
            <Btn icon="wrench" onClick={() => setAssign(true)}>{t.techId ? 'تغيير الفني / إعادة الجدولة' : 'تعيين فني'}</Btn>
            <Select style={{ maxWidth: 200 }} value={t.priority} onChange={(v) => updateTicket(t.id, { priority: v }, 'تغيير الأولوية')} options={Object.entries(PRIORITIES).map(([value, p]) => ({ value, label: p.label }))} />
            {can(d, user, 'tickets', 'a') && <Btn kind="sec" onClick={() => { updateTicket(t.id, { status: 'closed' }, 'إغلاق يدوي'); toast('تم إغلاق البلاغ'); }}>إغلاق يدويًا</Btn>}
          </div>
        </Card>
      )}
      <Card title="أوامر العمل المرتبطة">
        {visits.length === 0 ? <Empty>لا توجد زيارات بعد</Empty> : visits.map((v) => (
          <div key={v.id} className="row" style={{ marginBottom: 6 }}><b>{v.wo}</b><Badge tone={VISIT_STATUS[v.status].tone}>{VISIT_STATUS[v.status].label}</Badge><span className="small muted">{d.users.find((u) => u.id === v.techId)?.name} • {fmtDT(v.scheduledAt)}</span></div>
        ))}
      </Card>
      {assign && <Modal title="تعيين فني" onClose={() => setAssign(false)}><AssignPanel ticket={t} onDone={() => setAssign(false)} /></Modal>}
    </div>
  );
}

export default function Tickets({ route, go, user }) {
  const d = useDB();
  const [tab, setTab] = useState('open');
  const [q, setQ] = useState('');
  const [prio, setPrio] = useState('');
  const [nw, setNw] = useState(false);
  if (route.id) return <TicketDetail id={route.id} go={go} user={user} />;
  const tabs = [
    { value: 'open', label: 'المفتوحة', count: d.tickets.filter((t) => t.status !== 'closed').length },
    { value: 'new', label: 'جديدة', count: d.tickets.filter((t) => t.status === 'new').length },
    { value: 'progress', label: 'قيد التنفيذ' }, { value: 'closed', label: 'المغلقة' }, { value: 'all', label: 'الكل' },
  ];
  let list = d.tickets.filter((t) => ({ open: t.status !== 'closed', new: t.status === 'new', progress: ['assigned', 'in_progress', 'pending_parts', 'resolved'].includes(t.status), closed: t.status === 'closed', all: true })[tab]);
  if (prio) list = list.filter((t) => t.priority === prio);
  if (q.trim()) list = list.filter((t) => (t.ref + elLabel(d, t.elevatorId) + t.description + CATEGORIES[t.category]).includes(q.trim()));
  list = [...list].sort((a, b) => PRIORITIES[a.priority].rank - PRIORITIES[b.priority].rank || b.createdAt - a.createdAt);
  return (
    <div>
      <div className="row" style={{ marginBottom: 12 }}>
        <Input style={{ flex: 1, minWidth: 160 }} placeholder="بحث برقم البلاغ أو المصعد أو الوصف..." value={q} onChange={(e) => setQ(e.target.value)} />
        <Select style={{ width: 150 }} value={prio} onChange={setPrio} placeholder="كل الأولويات" options={Object.entries(PRIORITIES).map(([value, p]) => ({ value, label: p.label }))} />
      </div>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      <div className="list">
        {list.length === 0 && <Empty>لا توجد بلاغات</Empty>}
        {list.map((t) => (
          <button key={t.id} className={`item ${t.priority === 'critical' ? 'crit' : t.priority === 'urgent' ? 'warn' : ''}`} onClick={() => go('tickets', t.id)}>
            <div className="row"><b>{t.ref}</b><Badge tone={PRIORITIES[t.priority].tone}>{PRIORITIES[t.priority].label}</Badge><Badge tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Badge>{t.repeat && <Badge tone="orange">متكرر</Badge>}<div className="sp" /><span className="small muted">{relTime(t.createdAt)}</span></div>
            <div>{CATEGORIES[t.category]} - {elLabel(d, t.elevatorId)}</div>
            <div className="small muted">{t.description}</div>
            <div className="small muted">الفني: {d.users.find((u) => u.id === t.techId)?.name || 'لم يُعيَّن'}</div>
          </button>
        ))}
      </div>
      {can(d, user, 'tickets', 'e') && <button className="btn fab" onClick={() => setNw(true)}><Icon n="plus" /> بلاغ جديد</button>}
      {nw && <NewTicketModal onClose={() => setNw(false)} elevators={d.elevators} onCreated={(t) => go('tickets', t.id)} />}
    </div>
  );
}
