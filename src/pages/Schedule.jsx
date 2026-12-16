import React, { useState } from 'react';
import { Card, Badge, Btn, Field, Input, Select, Modal, Tabs, Empty, Stat, toast, Icon } from '../components/ui.jsx';
import { useDB, can, addVisit, rescheduleVisit, cancelVisit, generateMonthlySchedule, elLabel } from '../lib/store.js';
import { VISIT_STATUS } from '../lib/constants.js';
import { fmtDT, fmtDay, toInputDT, fromInput, downloadCSV } from '../lib/util.js';

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function VisitEditor({ visit, onClose }) {
  const d = useDB();
  const techs = d.users.filter((u) => u.role === 'technician' && u.active);
  const [f, setF] = useState({ elevatorId: visit?.elevatorId || d.elevators[0].id, techId: visit?.techId || techs[0]?.id, when: toInputDT(visit?.scheduledAt || Date.now() + 86400000), reason: '' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const el = d.elevators.find((e) => e.id === f.elevatorId);
  const c = el && d.contracts.find((x) => x.id === el.contractId);
  const when = fromInput(f.when);
  const outside = !visit && (!c || c.start > when || c.end < when);
  const save = () => {
    if (visit) { rescheduleVisit(visit.id, when, f.techId); toast('تمت إعادة الجدولة'); }
    else {
      if (outside && !f.reason.trim()) return toast('الزيارة خارج نطاق العقد - اكتب سبب/موافقة الإدارة', true);
      addVisit({ type: 'periodic', elevatorId: f.elevatorId, techId: f.techId, scheduledAt: when, note: outside ? `خارج نطاق العقد: ${f.reason}` : '' }); toast('تمت إضافة الزيارة');
    }
    onClose();
  };
  return (
    <Modal title={visit ? `إعادة جدولة ${visit.wo}` : 'زيارة جديدة'} onClose={onClose}>
      {!visit && <Field label="المصعد"><Select value={f.elevatorId} onChange={(v) => set('elevatorId', v)} options={d.elevators.map((e) => ({ value: e.id, label: elLabel(d, e.id) }))} /></Field>}
      <Field label="الفني المسؤول"><Select value={f.techId} onChange={(v) => set('techId', v)} options={techs.map((u) => ({ value: u.id, label: `${u.name} - ${u.governorate}` }))} /></Field>
      <Field label="الموعد"><Input type="datetime-local" value={f.when} onChange={(e) => set('when', e.target.value)} /></Field>
      {outside && (<div className="alert warn" style={{ marginBottom: 10 }}>⚠️ هذا المصعد ليس عليه عقد ساري في هذا التاريخ. لا تُجدول زيارات خارج نطاق الخدمة المتفق عليها دون موافقة.</div>)}
      {outside && <Field label="سبب / رقم موافقة الإدارة"><Input value={f.reason} onChange={(e) => set('reason', e.target.value)} /></Field>}
      <Btn icon="check" onClick={save}>حفظ</Btn>
    </Modal>
  );
}

export default function Schedule({ go, user }) {
  const d = useDB();
  const [view, setView] = useState('cal');
  const [cur, setCur] = useState(() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; });
  const [ed, setEd] = useState(null);
  const [sel, setSel] = useState(null);
  const canEdit = can(d, user, 'visits', 'e');
  const now = Date.now(); const startDay = new Date().setHours(0, 0, 0, 0);

  const first = new Date(cur.y, cur.m, 1); const days = new Date(cur.y, cur.m + 1, 0).getDate();
  const startM = first.getTime(); const endM = new Date(cur.y, cur.m + 1, 1).getTime();
  const monthVisits = d.visits.filter((v) => v.scheduledAt >= startM && v.scheduledAt < endM && v.status !== 'cancelled');
  const periodic = d.visits.filter((v) => v.type === 'periodic');
  const isLate = (v) => ['scheduled', 'returned'].includes(v.status) && v.scheduledAt < startDay;

  const required = monthVisits.filter((v) => v.type === 'periodic').length;
  const done = monthVisits.filter((v) => v.type === 'periodic' && ['submitted', 'approved'].includes(v.status)).length;
  const late = periodic.filter(isLate).length;
  const cancelled = d.visits.filter((v) => v.status === 'cancelled').length;
  const redo = d.visits.filter((v) => v.status === 'returned').length;

  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(null);
  for (let i = 1; i <= days; i++) cells.push(i);

  const gen = () => { const r = generateMonthlySchedule(cur.y, cur.m); toast(`تم إنشاء ${r.created} زيارة${r.skipped ? ` (تخطي ${r.skipped} مصعد بلا عقد ساري)` : ''}`); };
  const monthName = new Intl.DateTimeFormat('ar-KW-u-nu-latn', { month: 'long', year: 'numeric' }).format(first);

  const row = (v) => (
    <tr key={v.id}>
      <td><button className="btn ghost sm" onClick={() => go('tasks', v.id)}>{v.wo}</button></td>
      <td>{elLabel(d, v.elevatorId)}</td><td>{d.users.find((u) => u.id === v.techId)?.name}</td><td>{fmtDT(v.scheduledAt)}</td>
      <td><Badge tone={isLate(v) ? 'red' : VISIT_STATUS[v.status].tone}>{isLate(v) ? 'متأخرة' : VISIT_STATUS[v.status].label}</Badge></td>
      <td>{canEdit && ['scheduled', 'returned'].includes(v.status) && <div className="row"><Btn size="sm" kind="sec" onClick={() => setEd(v)}>جدولة</Btn><Btn size="sm" kind="ghost" onClick={() => { const r = prompt('سبب الإلغاء؟'); if (r) cancelVisit(v.id, r); }}>إلغاء</Btn></div>}</td>
    </tr>
  );

  return (
    <div className="grid">
      <div className="stats">
        <Stat label="زيارات الشهر المطلوبة" value={required} color="#4382a1" onClick={() => setView('list')} />
        <Stat label="المنفذة" value={done} color="#2e9d6a" onClick={() => setView('list')} />
        <Stat label="المتأخرة" value={late} color="#d64545" onClick={() => setView('late')} />
        <Stat label="الملغاة" value={cancelled} color="#606264" onClick={() => setView('cancelled')} />
        <Stat label="تحتاج إعادة" value={redo} color="#e08a1e" onClick={() => setView('list')} />
      </div>
      <div className="row">
        <Tabs tabs={[{ value: 'cal', label: 'التقويم الشهري' }, { value: 'week', label: 'الأسبوع' }, { value: 'list', label: 'القائمة' }, { value: 'late', label: 'المتأخرة' }, { value: 'cancelled', label: 'الملغاة / الأسباب' }]} value={view} onChange={setView} />
        <div className="sp" />
        {canEdit && <><Btn kind="sec" icon="cal" onClick={gen}>توليد جدول الشهر</Btn><Btn icon="plus" onClick={() => setEd({})}>زيارة</Btn></>}
      </div>

      {view === 'cal' && (
        <Card>
          <div className="row" style={{ marginBottom: 10 }}>
            <Btn kind="sec" size="sm" onClick={() => setCur((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { ...c, m: c.m - 1 }))}>→</Btn>
            <b>{monthName}</b>
            <Btn kind="sec" size="sm" onClick={() => setCur((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { ...c, m: c.m + 1 }))}>←</Btn>
          </div>
          <div className="cal">
            {DAYS.map((x) => <div key={x} className="h">{x.slice(0, 3)}</div>)}
            {cells.map((n, i) => {
              if (!n) return <div key={i} />;
              const ds = new Date(cur.y, cur.m, n).getTime();
              const vs = monthVisits.filter((v) => v.scheduledAt >= ds && v.scheduledAt < ds + 86400000);
              return (
                <div key={i} className={`d ${ds === startDay ? 'today' : ''}`}>
                  <b>{n}</b>
                  {vs.slice(0, 3).map((v) => <button key={v.id} className={`ev ${isLate(v) ? 'late' : ['submitted', 'approved'].includes(v.status) ? 'done' : ''}`} onClick={() => setSel(v)}>{v.elevatorId}</button>)}
                  {vs.length > 3 && <span className="muted">+{vs.length - 3}</span>}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {view === 'week' && (() => {
        const base = new Date(startDay); base.setDate(base.getDate() - base.getDay());
        return (
          <div className="list">
            {Array.from({ length: 7 }, (_, i) => { const day = new Date(base); day.setDate(base.getDate() + i); const ds = day.getTime(); const vs = d.visits.filter((v) => v.scheduledAt >= ds && v.scheduledAt < ds + 86400000 && v.status !== 'cancelled');
              return (<Card key={i} title={fmtDay(ds)} style={ds === startDay ? { borderColor: 'var(--blue)' } : null}>{vs.length === 0 ? <span className="muted small">لا زيارات</span> : vs.map((v) => <button key={v.id} className="item" style={{ marginBottom: 6 }} onClick={() => setSel(v)}><div className="row"><b>{v.wo}</b><span>{elLabel(d, v.elevatorId)}</span><div className="sp" /><Badge tone={VISIT_STATUS[v.status].tone}>{VISIT_STATUS[v.status].label}</Badge></div><span className="small muted">{d.users.find((u) => u.id === v.techId)?.name} • {fmtDT(v.scheduledAt)}</span></button>)}</Card>); })}
          </div>
        );
      })()}

      {['list', 'late', 'cancelled'].includes(view) && (() => {
        const rows = (view === 'late' ? periodic.filter(isLate) : view === 'cancelled' ? d.visits.filter((v) => v.status === 'cancelled') : monthVisits).sort((a, b) => a.scheduledAt - b.scheduledAt);
        return (
          <Card actions={<Btn kind="sec" size="sm" icon="dl" onClick={() => downloadCSV('visits.csv', [['أمر العمل', 'المصعد', 'الفني', 'الموعد', 'الحالة'], ...rows.map((v) => [v.wo, v.elevatorId, d.users.find((u) => u.id === v.techId)?.name, fmtDT(v.scheduledAt), VISIT_STATUS[v.status].label])])}>CSV</Btn>}>
            {rows.length === 0 ? <Empty /> : <div className="scroll-x"><table className="tbl"><thead><tr><th>أمر العمل</th><th>المصعد</th><th>الفني</th><th>الموعد</th><th>الحالة</th><th /></tr></thead><tbody>{rows.map((v) => view === 'cancelled' ? <tr key={v.id}><td>{v.wo}</td><td>{elLabel(d, v.elevatorId)}</td><td>{d.users.find((u) => u.id === v.techId)?.name}</td><td>{fmtDT(v.scheduledAt)}</td><td colSpan={2}>سبب الإلغاء: {v.cancelReason || '—'}</td></tr> : row(v))}</tbody></table></div>}
          </Card>
        );
      })()}

      {sel && (
        <Modal title={sel.wo} onClose={() => setSel(null)}>
          <dl className="kv"><dt>المصعد</dt><dd>{elLabel(d, sel.elevatorId)}</dd><dt>الفني</dt><dd>{d.users.find((u) => u.id === sel.techId)?.name}</dd><dt>الموعد</dt><dd>{fmtDT(sel.scheduledAt)}</dd><dt>الحالة</dt><dd><Badge tone={VISIT_STATUS[sel.status].tone}>{VISIT_STATUS[sel.status].label}</Badge></dd>{sel.note && <><dt>ملاحظة</dt><dd>{sel.note}</dd></>}</dl>
          <div className="row" style={{ marginTop: 12 }}><Btn icon="doc" onClick={() => { setSel(null); go('tasks', sel.id); }}>فتح</Btn>{canEdit && ['scheduled', 'returned'].includes(sel.status) && <Btn kind="sec" onClick={() => { setEd(sel); setSel(null); }}>إعادة جدولة / تغيير الفني</Btn>}</div>
        </Modal>
      )}
      {ed && <VisitEditor visit={ed.id ? ed : null} onClose={() => setEd(null)} />}
    </div>
  );
}
