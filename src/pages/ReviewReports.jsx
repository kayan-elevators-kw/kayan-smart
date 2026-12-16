import React, { useState } from 'react';
import { Card, Badge, Btn, Modal, Tabs, Empty, Field, toast } from '../components/ui.jsx';
import ReportView from '../components/ReportView.jsx';
import { useDB, can, reviewReport, elLabel } from '../lib/store.js';
import { VISIT_RESULTS, VISIT_STATUS } from '../lib/constants.js';
import { fmtDT, printPage } from '../lib/util.js';

export default function ReviewReports({ route, go, user }) {
  const d = useDB();
  const [tab, setTab] = useState('submitted');
  const [open, setOpen] = useState(route.id || null);
  const [note, setNote] = useState('');
  const canA = can(d, user, 'techReports', 'a');
  const withReport = d.visits.filter((v) => v.report && !v.report.draft);
  const lists = { submitted: withReport.filter((v) => v.status === 'submitted'), returned: withReport.filter((v) => v.status === 'returned'), approved: withReport.filter((v) => v.status === 'approved') };
  const rows = lists[tab].sort((a, b) => b.finishedAt - a.finishedAt);
  const v = open && d.visits.find((x) => x.id === open);
  return (
    <div>
      <Tabs tabs={[{ value: 'submitted', label: 'بانتظار الاعتماد', count: lists.submitted.length }, { value: 'returned', label: 'أُعيدت للفني', count: lists.returned.length }, { value: 'approved', label: 'المعتمدة', count: lists.approved.length }]} value={tab} onChange={setTab} />
      <div className="list">
        {rows.length === 0 && <Empty>لا توجد تقارير</Empty>}
        {rows.map((x) => (
          <button key={x.id} className="item" onClick={() => { setOpen(x.id); setNote(''); }}>
            <div className="row"><b>{x.wo}</b><Badge tone={VISIT_STATUS[x.status].tone}>{VISIT_STATUS[x.status].label}</Badge>{x.report.syncState === 'pending' && <Badge tone="orange">بانتظار المزامنة</Badge>}<div className="sp" /><span className="small muted">{fmtDT(x.finishedAt)}</span></div>
            <div>{elLabel(d, x.elevatorId)}</div>
            <div className="small muted">{d.users.find((u) => u.id === x.techId)?.name} • {VISIT_RESULTS[x.report.result]}</div>
          </button>
        ))}
      </div>
      {v && (
        <Modal wide title={`مراجعة التقرير ${v.wo}`} onClose={() => setOpen(null)}>
          <ReportView visit={v} />
          {canA && v.status === 'submitted' && (
            <div style={{ marginTop: 14 }} className="no-print">
              <Field label="ملاحظات المشرف (مطلوبة عند الإعادة)"><textarea className="inp" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
              <div className="row">
                <Btn kind="green" icon="check" onClick={() => { reviewReport(v.id, 'approve', note); toast('تم اعتماد التقرير وتحديث ملف المصعد'); setOpen(null); }}>اعتماد</Btn>
                <Btn kind="red" onClick={() => { if (!note.trim()) return toast('اكتب سبب الإعادة', true); reviewReport(v.id, 'return', note); toast('أُعيد التقرير للفني'); setOpen(null); }}>إعادة للفني</Btn>
                <Btn kind="sec" icon="print" onClick={printPage}>طباعة / PDF</Btn>
              </div>
            </div>
          )}
          {(!canA || v.status !== 'submitted') && <div className="row no-print" style={{ marginTop: 12 }}><Btn kind="sec" icon="print" onClick={printPage}>طباعة / PDF</Btn></div>}
        </Modal>
      )}
    </div>
  );
}
