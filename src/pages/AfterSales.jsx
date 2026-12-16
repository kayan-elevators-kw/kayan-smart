import React, { useState } from 'react';
import { Card, Badge, Btn, Field, Input, Select, Modal, Tabs, Empty, Stat, toast } from '../components/ui.jsx';
import { useDB, can, createComplaint, updateComplaint, rateVisit, touchCustomer } from '../lib/store.js';
import { fmtDT, relTime } from '../lib/util.js';

export function ComplaintForm({ onClose, customers, defaultCustomer }) {
  const d = useDB();
  const [f, setF] = useState({ customerId: defaultCustomer || customers[0]?.id, subject: '', text: '' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  return (
    <Modal title="شكوى / اقتراح جديد" onClose={onClose}>
      {customers.length > 1 && <Field label="العميل"><Select value={f.customerId} onChange={(v) => set('customerId', v)} options={customers.map((c) => ({ value: c.id, label: c.name }))} /></Field>}
      <Field label="الموضوع"><Input value={f.subject} onChange={(e) => set('subject', e.target.value)} /></Field>
      <Field label="التفاصيل"><textarea className="inp" value={f.text} onChange={(e) => set('text', e.target.value)} /></Field>
      <Btn icon="check" onClick={() => { if (!f.subject.trim()) return toast('اكتب الموضوع', true); createComplaint(f); toast('تم تسجيل الشكوى'); onClose(); }}>إرسال</Btn>
    </Modal>
  );
}

const CS = { new: ['جديدة', 'red'], in_progress: ['قيد المعالجة', 'orange'], resolved: ['تم الحل', 'green'] };

export default function AfterSales({ user, go }) {
  const d = useDB();
  const [tab, setTab] = useState('complaints');
  const [nw, setNw] = useState(false);
  const [sel, setSel] = useState(null);
  const [note, setNote] = useState('');
  const canE = can(d, user, 'aftersales', 'e');
  const rated = d.visits.filter((v) => v.rating);
  const avg = rated.length ? (rated.reduce((s, v) => s + v.rating.stars, 0) / rated.length).toFixed(1) : '—';
  const toRate = d.visits.filter((v) => v.status === 'approved' && !v.rating);
  const stale = d.customers.filter((c) => Date.now() - (c.lastContactAt || 0) > 60 * 86400000);
  const c = sel && d.complaints.find((x) => x.id === sel);
  return (
    <div className="grid">
      <div className="stats">
        <Stat label="شكاوى جديدة" value={d.complaints.filter((x) => x.status === 'new').length} color="#d64545" onClick={() => setTab('complaints')} />
        <Stat label="قيد المعالجة" value={d.complaints.filter((x) => x.status === 'in_progress').length} color="#e08a1e" onClick={() => setTab('complaints')} />
        <Stat label="متوسط رضا العملاء" value={`${avg} / 5`} color="#2e9d6a" onClick={() => setTab('ratings')} />
        <Stat label="عملاء بحاجة لتواصل" value={stale.length} color="#7a5bb5" onClick={() => setTab('followup')} />
        <Stat label="زيارات بانتظار التقييم" value={toRate.length} color="#4382a1" onClick={() => setTab('ratings')} />
      </div>
      <div className="row"><Tabs tabs={[{ value: 'complaints', label: 'الشكاوى' }, { value: 'ratings', label: 'التقييمات والاستبيانات' }, { value: 'followup', label: 'متابعة العملاء' }]} value={tab} onChange={setTab} /><div className="sp" />{canE && <Btn icon="plus" onClick={() => setNw(true)}>شكوى</Btn>}</div>

      {tab === 'complaints' && (<div className="list">{d.complaints.length === 0 && <Empty />}{d.complaints.map((x) => (
        <button key={x.id} className="item" onClick={() => { setSel(x.id); setNote(x.notes || ''); }}>
          <div className="row"><b>{x.no}</b><Badge tone={CS[x.status][1]}>{CS[x.status][0]}</Badge><div className="sp" /><span className="small muted">{relTime(x.at)}</span></div>
          <div>{x.subject}</div><div className="small muted">{d.customers.find((k) => k.id === x.customerId)?.name}</div>
        </button>))}</div>)}

      {tab === 'ratings' && (
        <>
          <Card title="زيارات تنتظر تقييم العميل">
            {toRate.length === 0 ? <Empty>لا توجد زيارات بانتظار التقييم</Empty> : toRate.map((v) => (
              <div key={v.id} className="row" style={{ marginBottom: 8 }}><b>{v.wo}</b><span className="small muted">{v.elevatorId}</span><div className="sp" />{canE && [1, 2, 3, 4, 5].map((s) => <button key={s} className="pill" onClick={() => { rateVisit(v.id, s, ''); toast('تم تسجيل التقييم'); }}>{s}★</button>)}</div>
            ))}
          </Card>
          <Card title="التقييمات المسجلة">
            {rated.length === 0 ? <Empty /> : rated.map((v) => <div key={v.id} className="row small" style={{ marginBottom: 6 }}><b>{v.wo}</b><Badge tone={v.rating.stars >= 4 ? 'green' : v.rating.stars === 3 ? 'orange' : 'red'}>{v.rating.stars} ★</Badge><span>{v.rating.comment}</span><div className="sp" /><span className="muted">{d.users.find((u) => u.id === v.techId)?.name}</span></div>)}
          </Card>
        </>
      )}

      {tab === 'followup' && (
        <Card title="العملاء الذين لم يتم التواصل معهم لفترة طويلة (+60 يومًا)">
          {stale.length === 0 ? <Empty>تم التواصل مع الجميع مؤخرًا</Empty> : stale.map((k) => <div key={k.id} className="row" style={{ marginBottom: 8 }}><b>{k.name}</b><span className="small muted">{k.contact} • {k.phone} • آخر تواصل {relTime(k.lastContactAt)}</span><div className="sp" />{canE && <Btn size="sm" icon="phone" onClick={() => { touchCustomer(k.id); toast('تم تسجيل التواصل'); }}>تم التواصل</Btn>}</div>)}
        </Card>
      )}

      {c && (
        <Modal title={`${c.no} - ${c.subject}`} onClose={() => setSel(null)}>
          <p>{c.text}</p>
          <div className="small muted">{d.customers.find((k) => k.id === c.customerId)?.name} • {fmtDT(c.at)}</div>
          {canE ? (<>
            <Field label="ملاحظات المعالجة"><textarea className="inp" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            <div className="row">{['in_progress', 'resolved'].map((s) => <Btn key={s} kind={s === 'resolved' ? 'green' : 'sec'} onClick={() => { updateComplaint(c.id, { status: s, notes: note, handledBy: user.id }); toast('تم التحديث'); setSel(null); }}>{s === 'resolved' ? 'تم الحل' : 'قيد المعالجة'}</Btn>)}</div>
          </>) : <p className="muted">{c.notes}</p>}
        </Modal>
      )}
      {nw && <ComplaintForm customers={d.customers} onClose={() => setNw(false)} />}
    </div>
  );
}
