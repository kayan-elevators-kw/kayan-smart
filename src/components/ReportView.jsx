import React from 'react';
import { Badge, MediaImg } from './ui.jsx';
import { useDB, elLabel } from '../lib/store.js';
import { CHECK_STATES, ELEVATOR_STATUS, VISIT_RESULTS, VISIT_STATUS } from '../lib/constants.js';
import { fmtDT, durText } from '../lib/util.js';
import { getChecklist } from '../lib/checklist.js';

export default function ReportView({ visit }) {
  const d = useDB();
  const r = visit.report;
  if (!r) return <div className="muted">لا يوجد تقرير</div>;
  const el = d.elevators.find((e) => e.id === visit.elevatorId);
  const list = getChecklist(d, el);
  const tech = d.users.find((u) => u.id === visit.techId);
  return (
    <div>
      <dl className="kv">
        <dt>أمر العمل</dt><dd>{visit.wo} <Badge tone={VISIT_STATUS[visit.status].tone}>{VISIT_STATUS[visit.status].label}</Badge>{r.syncState === 'pending' && <Badge tone="orange">بانتظار المزامنة</Badge>}</dd>
        <dt>المصعد</dt><dd>{elLabel(d, visit.elevatorId)}</dd>
        <dt>الفني</dt><dd>{tech?.name}</dd>
        <dt>الوصول</dt><dd>{fmtDT(visit.arrivedAt)}{visit.geo ? ` • 📍 ${visit.geo.lat.toFixed(4)}, ${visit.geo.lng.toFixed(4)}` : ''}</dd>
        <dt>الانتهاء</dt><dd>{fmtDT(visit.finishedAt)} (المدة {durText(visit.finishedAt - visit.startedAt)})</dd>
        <dt>الحالة العامة</dt><dd><Badge tone={ELEVATOR_STATUS[r.generalStatus]?.tone}>{ELEVATOR_STATUS[r.generalStatus]?.label}</Badge></dd>
        <dt>نتيجة الزيارة</dt><dd><b>{VISIT_RESULTS[r.result]}</b></dd>
      </dl>
      <h4 style={{ margin: '14px 0 8px' }}>قائمة الفحص</h4>
      {list.map((it) => {
        const c = r.checks?.[it.id]; if (!c) return null;
        return (
          <div key={it.id} className={`chk ${c.state !== 'ok' ? 'bad' : ''}`}>
            <div className="row"><b>{it.name}</b><div className="sp" /><Badge tone={CHECK_STATES[c.state]?.tone}>{CHECK_STATES[c.state]?.label}</Badge></div>
            {c.faults?.length > 0 && <div className="small">الأعطال: {c.faults.join(' • ')}</div>}
            {c.note && <div className="small muted">{c.note}</div>}
          </div>
        );
      })}
      {r.spares?.length > 0 && (<><h4 style={{ margin: '14px 0 8px' }}>قطع الغيار</h4>{r.spares.map((s) => <div key={s.id} className="small">• {s.name} × {s.qty} — {s.action === 'replace' ? 'تم الاستبدال' : 'مطلوب'} ({s.reason || 'بدون سبب'})</div>)}</>)}
      {(r.photosBefore?.length > 0 || r.photosAfter?.length > 0) && (
        <>
          <h4 style={{ margin: '14px 0 8px' }}>الصور</h4>
          {r.photosBefore?.length > 0 && <div className="small muted">قبل الإصلاح</div>}<div className="photos">{(r.photosBefore || []).map((p) => <MediaImg key={p} id={p} />)}</div>
          {r.photosAfter?.length > 0 && <div className="small muted" style={{ marginTop: 6 }}>بعد الإصلاح</div>}<div className="photos">{(r.photosAfter || []).map((p) => <MediaImg key={p} id={p} />)}</div>
        </>
      )}
      {r.notes && <p><b>ملاحظات:</b> {r.notes}</p>}
      {r.signature && (<><h4 style={{ margin: '14px 0 8px' }}>اعتماد العميل: {r.signerName || ''}</h4><MediaImg id={r.signature} style={{ width: 220, height: 100, objectFit: 'contain', background: '#fff' }} /></>)}
      {visit.supNotes && <div className="alert info" style={{ marginTop: 10 }}>ملاحظات المشرف: {visit.supNotes}</div>}
      <p className="small muted" style={{ marginTop: 12 }}>تنبيه: حالة التقرير لا تعني اعتبار المصعد آمنًا أو جاهزًا للتشغيل، وتخضع السلامة والاعتماد للإجراءات الفنية الرسمية المعتمدة بالشركة.</p>
    </div>
  );
}
