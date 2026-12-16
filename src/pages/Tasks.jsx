import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, Badge, Btn, Field, Input, Select, Modal, Tabs, Empty, Alert, PhotoPicker, SignaturePad, toast, Icon } from '../components/ui.jsx';
import ReportView from '../components/ReportView.jsx';
import { useDB, startVisit, saveDraft, submitReport, elLabel, elevatorHealth, can, uid } from '../lib/store.js';
import { CATEGORIES, CHECK_STATES, ELEVATOR_STATUS, PRIORITIES, VISIT_RESULTS, VISIT_STATUS } from '../lib/constants.js';
import { getChecklist } from '../lib/checklist.js';
import { fmtDT, fmtTime, isSameDay, relTime } from '../lib/util.js';

/* ---------- مسح QR ---------- */
export function ScanModal({ onClose, onCode }) {
  const vid = useRef(); const [err, setErr] = useState(''); const [manual, setManual] = useState('');
  useEffect(() => {
    let stream, raf, stop = false;
    (async () => {
      if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) { setErr('المسح بالكاميرا غير مدعوم هنا - أدخل رقم المصعد يدويًا.'); return; }
      try {
        const det = new window.BarcodeDetector({ formats: ['qr_code'] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        vid.current.srcObject = stream; await vid.current.play();
        const tick = async () => {
          if (stop) return;
          try { const r = await det.detect(vid.current); if (r[0]) { onCode(r[0].rawValue); return; } } catch (e) { /* */ }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch (e) { setErr('تعذر فتح الكاميرا - أدخل رقم المصعد يدويًا.'); }
    })();
    return () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [onCode]);
  return (
    <Modal title="مسح QR الخاص بالمصعد" onClose={onClose}>
      <video ref={vid} muted playsInline style={{ width: '100%', borderRadius: 12, background: '#000', maxHeight: 300 }} />
      {err && <Alert kind="info">{err}</Alert>}
      <div className="row" style={{ marginTop: 10 }}><Input placeholder="مثال: EL-007" value={manual} onChange={(e) => setManual(e.target.value)} /><Btn onClick={() => manual && onCode(manual)}>فتح</Btn></div>
    </Modal>
  );
}

/* ---------- نموذج التقرير الفني ---------- */
function VisitRun({ id, go, user }) {
  const d = useDB();
  const v = d.visits.find((x) => x.id === id);
  const el = v && d.elevators.find((e) => e.id === v.elevatorId);
  const list = useMemo(() => getChecklist(d, el), [d, el]);
  const [step, setStep] = useState(0);
  const [r, setR] = useState(() => ({ generalStatus: 'working', checks: {}, spares: [], photosBefore: [], photosAfter: [], result: '', notes: '', signature: null, signerName: '', ...(v?.report || {}) }));
  const [geoBusy, setGeoBusy] = useState(false);
  if (!v) return <Empty>أمر العمل غير موجود</Empty>;
  const t = v.ticketId && d.tickets.find((x) => x.id === v.ticketId);
  const hist = d.visits.filter((x) => x.elevatorId === v.elevatorId && x.id !== v.id && x.report && x.status === 'approved').sort((a, b) => b.finishedAt - a.finishedAt).slice(0, 3);
  const health = elevatorHealth(d, v.elevatorId);
  const editable = ['in_progress', 'returned'].includes(v.status) && (v.techId === user.id || can(d, user, 'techReports', 'e'));

  const doStart = () => {
    setGeoBusy(true);
    const finish = (geo) => { startVisit(v.id, geo); setGeoBusy(false); toast('تم تسجيل وقت الوصول'); };
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition((p) => finish({ lat: p.coords.latitude, lng: p.coords.longitude }), () => finish(null), { timeout: 5000, maximumAge: 60000 });
    else finish(null);
  };

  const header = (
    <Card>
      <div className="row"><b style={{ fontSize: 17 }}>{v.wo}</b><Badge tone={VISIT_STATUS[v.status].tone}>{VISIT_STATUS[v.status].label}</Badge>{t && <Badge tone={PRIORITIES[t.priority].tone}>{PRIORITIES[t.priority].label}</Badge>}<div className="sp" /><Btn kind="sec" size="sm" icon="back" onClick={() => go('tasks')}>رجوع</Btn></div>
      <dl className="kv" style={{ marginTop: 8 }}>
        <dt>المصعد</dt><dd><button className="btn ghost sm" onClick={() => go('elevators', el.id)}>{elLabel(d, el.id)}</button></dd>
        <dt>العميل</dt><dd>{d.customers.find((c) => c.id === el.customerId)?.name}</dd>
        <dt>الموقع</dt><dd>{d.buildings.find((b) => b.id === el.buildingId)?.address}</dd>
        <dt>البيانات الفنية</dt><dd>{el.maker} {el.model} • {el.type} • {el.capacity}</dd>
        <dt>الموعد</dt><dd>{fmtDT(v.scheduledAt)}</dd>
        {t && <><dt>نوع المشكلة</dt><dd>{CATEGORIES[t.category]}</dd><dt>وصف العطل</dt><dd>{t.description}</dd></>}
        <dt>صحة المصعد</dt><dd><Badge tone={health.tone}>{health.score}% - {health.label}</Badge></dd>
      </dl>
      {t?.repeat && <Alert kind="warn">⚠️ عطل متكرر في هذا المصعد - ركّز على السبب الجذري.</Alert>}
      {v.supNotes && v.status === 'returned' && <Alert kind="danger">أُعيد التقرير من المشرف: {v.supNotes}</Alert>}
    </Card>
  );

  if (v.status === 'scheduled') {
    return (
      <div className="grid">{header}
        {hist.length > 0 && <Card title="آخر زيارات معتمدة">{hist.map((h) => <div key={h.id} className="small" style={{ marginBottom: 4 }}>• {fmtDT(h.finishedAt)} - {VISIT_RESULTS[h.report.result]} {h.report.notes ? `(${h.report.notes})` : ''}</div>)}</Card>}
        <Btn icon="pin" disabled={geoBusy || (v.techId !== user.id && !can(d, user, 'tasks', 'e'))} onClick={doStart} style={{ padding: 16, justifyContent: 'center', fontSize: 17 }}>{geoBusy ? 'جارٍ التسجيل...' : 'بدء الزيارة (تسجيل الوصول والموقع)'}</Btn>
      </div>
    );
  }
  if (!editable) return (<div className="grid">{header}<Card title="التقرير الفني"><ReportView visit={v} /></Card></div>);

  /* --- المعالج --- */
  const STEPS = ['الحالة العامة', 'قائمة الفحص', 'قطع الغيار', 'الصور', 'النتيجة والاعتماد'];
  const set = (k, val) => setR((x) => ({ ...x, [k]: val }));
  const setCheck = (cid, patch) => setR((x) => ({ ...x, checks: { ...x.checks, [cid]: { state: 'ok', faults: [], note: '', ...(x.checks[cid] || {}), ...patch } } }));
  const go2 = (n) => { saveDraft(v.id, r); setStep(n); window.scrollTo(0, 0); };
  const unchecked = list.filter((it) => !r.checks[it.id]);

  const submit = () => {
    if (unchecked.length) { toast(`لم يتم فحص: ${unchecked[0].name}${unchecked.length > 1 ? ` و${unchecked.length - 1} أخرى` : ''}`, true); setStep(1); return; }
    if (!r.result) { toast('اختر نتيجة الزيارة', true); return; }
    submitReport(v.id, r);
    toast(navigator.onLine ? 'تم إرسال التقرير للمشرف' : 'لا يوجد إنترنت - سيُزامن التقرير تلقائيًا عند عودة الاتصال');
    go('tasks');
  };

  const addSpare = () => set('spares', [...r.spares, { id: uid('s'), partId: '', name: '', qty: 1, reason: '', action: 'request' }]);
  const upSpare = (sid, patch) => set('spares', r.spares.map((s) => (s.id === sid ? { ...s, ...patch } : s)));

  return (
    <div className="grid">
      {header}
      <div className="stepper">{STEPS.map((s, i) => <i key={s} className={i <= step ? 'on' : ''} />)}</div>
      <div className="row"><b>{STEPS[step]}</b><span className="muted small">الخطوة {step + 1} من {STEPS.length}</span></div>

      {step === 0 && (
        <Card>
          <div className="row" style={{ marginBottom: 10 }}><span className="small muted">وقت الوصول: {fmtTime(v.arrivedAt)} • وقت بدء العمل: {fmtTime(v.startedAt)}</span></div>
          <Field label="الحالة العامة للمصعد">
            <div className="pills">{Object.entries(ELEVATOR_STATUS).map(([k, s]) => <button key={k} className={`pill ${r.generalStatus === k ? 'on ' + s.tone : ''}`} onClick={() => set('generalStatus', k)}>{s.label}</button>)}</div>
          </Field>
          <Alert kind="info">اختيار "يعمل بصورة طبيعية" لا يعني اعتبار المصعد آمنًا أو جاهزًا للتشغيل؛ تخضع السلامة والاعتماد للإجراءات الفنية الرسمية المعتمدة في الشركة.</Alert>
        </Card>
      )}

      {step === 1 && (
        <div>
          <div className="row" style={{ marginBottom: 8 }}><Btn kind="sec" size="sm" onClick={() => list.forEach((it) => !r.checks[it.id] && setCheck(it.id, { state: 'ok' }))}>تعيين غير المفحوص "سليم"</Btn><span className="small muted">تبقى {unchecked.length} بنود</span></div>
          {list.map((it) => {
            const c = r.checks[it.id];
            return (
              <div key={it.id} className={`chk ${c && c.state !== 'ok' ? 'bad' : ''}`}>
                <b>{it.name}</b>
                <div className="pills" style={{ marginTop: 8 }}>
                  {Object.entries(CHECK_STATES).map(([k, s]) => <button key={k} className={`pill ${c?.state === k ? 'on ' + s.tone : ''}`} onClick={() => setCheck(it.id, { state: k, faults: k === 'ok' ? [] : c?.faults || [] })}>{s.label}</button>)}
                </div>
                {c && c.state !== 'ok' && (
                  <div style={{ marginTop: 10 }}>
                    <div className="small muted" style={{ marginBottom: 4 }}>الأعطال المرتبطة بهذا الجزء:</div>
                    <div className="pills">{it.faults.map((f) => { const on = c.faults.includes(f); return <button key={f} className={`pill ${on ? 'on orange' : ''}`} onClick={() => setCheck(it.id, { faults: on ? c.faults.filter((x) => x !== f) : [...c.faults, f] })}>{f}</button>; })}</div>
                    <Input style={{ marginTop: 8 }} placeholder="وصف إضافي إن لم تجد العطل في القائمة" value={c.note} onChange={(e) => setCheck(it.id, { note: e.target.value })} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {step === 2 && (
        <Card>
          {r.spares.length === 0 && <Empty>لا توجد قطع غيار - أضف قطعة عند الحاجة</Empty>}
          {r.spares.map((s) => (
            <div key={s.id} className="chk">
              <Field label="القطعة"><Select value={s.partId} onChange={(pid) => { const p = d.parts.find((x) => x.id === pid); upSpare(s.id, { partId: pid, name: p ? p.name : s.name }); }} placeholder="— قطعة من المخزن أو اكتب اسمًا —" options={d.parts.map((p) => ({ value: p.id, label: `${p.name} (متاح ${p.qty})` }))} /></Field>
              {!s.partId && <Field label="اسم القطعة"><Input value={s.name} onChange={(e) => upSpare(s.id, { name: e.target.value })} /></Field>}
              <div className="two">
                <Field label="الكمية"><Input type="number" min="1" value={s.qty} onChange={(e) => upSpare(s.id, { qty: Math.max(1, +e.target.value || 1) })} /></Field>
                <Field label="الإجراء"><Select value={s.action} onChange={(a) => upSpare(s.id, { action: a })} options={[{ value: 'request', label: 'طلب صرف من المخزن' }, { value: 'replace', label: 'تم استبدالها فعلًا' }]} /></Field>
              </div>
              <Field label="سبب التغيير"><Input value={s.reason} onChange={(e) => upSpare(s.id, { reason: e.target.value })} /></Field>
              <Btn kind="ghost" size="sm" onClick={() => set('spares', r.spares.filter((x) => x.id !== s.id))}>حذف</Btn>
            </div>
          ))}
          <Btn kind="sec" icon="plus" onClick={addSpare}>إضافة قطعة</Btn>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <PhotoPicker label="قبل الإصلاح" ids={r.photosBefore} onChange={(x) => set('photosBefore', x)} />
          <PhotoPicker label="بعد الإصلاح" ids={r.photosAfter} onChange={(x) => set('photosAfter', x)} />
        </Card>
      )}

      {step === 4 && (
        <Card>
          <Field label="نتيجة الزيارة"><div className="pills">{Object.entries(VISIT_RESULTS).map(([k, l]) => <button key={k} className={`pill ${r.result === k ? 'on' : ''}`} onClick={() => set('result', k)}>{l}</button>)}</div></Field>
          <Field label="ملاحظات"><textarea className="inp" value={r.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
          <Field label="اسم الموقّع (مسؤول المبنى / العميل)"><Input value={r.signerName} onChange={(e) => set('signerName', e.target.value)} /></Field>
          <SignaturePad value={r.signature} onChange={(x) => set('signature', x)} />
          {!navigator.onLine && <Alert kind="warn">أنت بدون إنترنت: سيُحفظ التقرير ويُرسل تلقائيًا عند عودة الاتصال، وسيظهر بعلامة "بانتظار المزامنة".</Alert>}
          <div style={{ height: 8 }} />
          <Btn icon="check" onClick={submit} style={{ width: '100%', justifyContent: 'center', padding: 14 }}>إرسال التقرير للمشرف</Btn>
        </Card>
      )}

      <div className="row">
        {step > 0 && <Btn kind="sec" onClick={() => go2(step - 1)}>السابق</Btn>}
        <div className="sp" />
        <Btn kind="ghost" onClick={() => { saveDraft(v.id, r); toast('تم حفظ المسودة'); }}>حفظ مسودة</Btn>
        {step < STEPS.length - 1 && <Btn onClick={() => go2(step + 1)}>التالي</Btn>}
      </div>
    </div>
  );
}

/* ---------- الشاشة الرئيسية للفني ---------- */
export default function Tasks({ route, go, user }) {
  const d = useDB();
  const [tab, setTab] = useState('today');
  const [scan, setScan] = useState(false);
  if (route.id) return <VisitRun id={route.id} go={go} user={user} />;

  const mine = d.visits.filter((v) => (can(d, user, 'techReports', 'a') && user.role !== 'technician' ? true : v.techId === user.id));
  const now = Date.now();
  const startDay = new Date().setHours(0, 0, 0, 0);
  const active = (v) => ['scheduled', 'in_progress', 'returned'].includes(v.status);
  const sets = {
    today: mine.filter((v) => active(v) && isSameDay(v.scheduledAt, now)),
    upcoming: mine.filter((v) => active(v) && v.scheduledAt > startDay + 86400000),
    urgent: mine.filter((v) => active(v) && v.ticketId && ['critical', 'urgent'].includes(d.tickets.find((t) => t.id === v.ticketId)?.priority)),
    progress: mine.filter((v) => v.status === 'in_progress'),
    done: mine.filter((v) => ['submitted', 'approved'].includes(v.status)),
    late: mine.filter((v) => active(v) && v.scheduledAt < startDay),
    returned: mine.filter((v) => v.status === 'returned' || (v.status === 'in_progress' && v.report?.draft)),
    parts: [],
  };
  const myParts = d.partRequests.filter((r) => r.techId === user.id);
  const tabs = [
    { value: 'today', label: 'زيارات اليوم', count: sets.today.length }, { value: 'urgent', label: 'عاجلة', count: sets.urgent.length },
    { value: 'progress', label: 'قيد التنفيذ', count: sets.progress.length }, { value: 'late', label: 'متأخرة', count: sets.late.length },
    { value: 'upcoming', label: 'القادمة', count: sets.upcoming.length }, { value: 'returned', label: 'تحتاج استكمال', count: sets.returned.length },
    { value: 'done', label: 'المكتملة', count: sets.done.length }, { value: 'parts', label: 'طلبات القطع', count: myParts.length },
  ];
  const onCode = (code) => {
    const m = String(code).match(/EL-\d+/i); setScan(false);
    if (!m) return toast('الكود غير معروف', true);
    const e = d.elevators.find((x) => x.id.toUpperCase() === m[0].toUpperCase());
    e ? go('elevators', e.id) : toast('المصعد غير مسجل', true);
  };
  return (
    <div>
      <div className="row" style={{ marginBottom: 12 }}>
        <div><b style={{ fontSize: 17 }}>مرحبًا {user.name.split(' ')[0]} 👋</b><div className="small muted">لديك {sets.today.length} زيارات اليوم و{sets.late.length} متأخرة</div></div>
        <div className="sp" /><Btn icon="qr" onClick={() => setScan(true)}>مسح QR</Btn>
      </div>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'parts' ? (
        <div className="list">{myParts.length === 0 && <Empty>لا توجد طلبات</Empty>}{myParts.map((r) => (
          <div key={r.id} className="item"><div className="row"><b>{r.name} × {r.qty}</b><Badge tone={{ pending: 'orange', issued: 'green', rejected: 'red', unavailable: 'red', approved: 'blue' }[r.status]}>{{ pending: 'بانتظار المخزن', issued: 'تم الصرف', rejected: 'مرفوض', unavailable: 'غير متوفر', approved: 'تمت الموافقة' }[r.status]}</Badge></div><span className="small muted">{r.reason} • {relTime(r.at)}</span>{r.note && <span className="small">{r.note}</span>}</div>
        ))}</div>
      ) : (
        <div className="list">
          {sets[tab].length === 0 && <Empty>لا توجد مهام هنا</Empty>}
          {[...sets[tab]].sort((a, b) => a.scheduledAt - b.scheduledAt).map((v) => {
            const t = v.ticketId && d.tickets.find((x) => x.id === v.ticketId);
            return (
              <button key={v.id} className={`item ${t?.priority === 'critical' ? 'crit' : v.scheduledAt < startDay && active(v) ? 'warn' : ''}`} onClick={() => go('tasks', v.id)}>
                <div className="row"><b>{v.wo}</b><Badge tone={VISIT_STATUS[v.status].tone}>{VISIT_STATUS[v.status].label}</Badge>{t && <Badge tone={PRIORITIES[t.priority].tone}>{PRIORITIES[t.priority].label}</Badge>}{v.type === 'periodic' && <Badge tone="teal">صيانة دورية</Badge>}{v.report?.syncState === 'pending' && <Badge tone="orange"><Icon n="sync" s={13} /> بانتظار المزامنة</Badge>}<div className="sp" /><span className="small muted">{fmtDT(v.scheduledAt)}</span></div>
                <div>{elLabel(d, v.elevatorId)}</div>
                {t && <div className="small muted">{CATEGORIES[t.category]}: {t.description}</div>}
                {user.role !== 'technician' && <div className="small muted">الفني: {d.users.find((u) => u.id === v.techId)?.name}</div>}
              </button>
            );
          })}
        </div>
      )}
      {scan && <ScanModal onClose={() => setScan(false)} onCode={onCode} />}
    </div>
  );
}
