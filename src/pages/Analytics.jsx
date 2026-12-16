import React, { useMemo, useState } from 'react';
import { Card, Badge, Btn, Select, Empty, Stat } from '../components/ui.jsx';
import { useDB, elLabel, DAYMS } from '../lib/store.js';
import { CATEGORIES, PRIORITIES, VISIT_STATUS, VISIT_RESULTS } from '../lib/constants.js';
import { fmtDate, fmtMoney, durText, downloadCSV, printPage } from '../lib/util.js';
import { getChecklist } from '../lib/checklist.js';

export default function Analytics() {
  const d = useDB();
  const [days, setDays] = useState('90');
  const [cust, setCust] = useState('');
  const [tech, setTech] = useState('');
  const [rep, setRep] = useState('monthly');
  const now = Date.now();
  const since = days === 'all' ? 0 : now - +days * DAYMS;

  const data = useMemo(() => {
    const inCust = (elId) => !cust || d.elevators.find((e) => e.id === elId)?.customerId === cust;
    const tickets = d.tickets.filter((t) => t.createdAt >= since && inCust(t.elevatorId) && (!tech || t.techId === tech));
    const visits = d.visits.filter((v) => v.scheduledAt >= since && inCust(v.elevatorId) && (!tech || v.techId === tech) && v.status !== 'cancelled');
    return { tickets, visits };
  }, [d, since, cust, tech]);
  const { tickets, visits } = data;
  const closed = tickets.filter((t) => t.status === 'closed');
  const responded = tickets.filter((t) => t.arrivedAt);
  const avgResp = responded.length ? responded.reduce((s, t) => s + (t.arrivedAt - t.receivedAt), 0) / responded.length : null;
  const avgFix = closed.length ? closed.reduce((s, t) => s + (t.closedAt - t.receivedAt), 0) / closed.length : null;
  const apprVisits = visits.filter((v) => v.status === 'approved');
  const firstFix = (() => {
    const done = closed.filter((t) => d.visits.some((v) => v.ticketId === t.id));
    if (!done.length) return null;
    const ok = done.filter((t) => d.visits.filter((v) => v.ticketId === t.id && v.status !== 'cancelled').length === 1).length;
    return Math.round((ok / done.length) * 100);
  })();
  const rated = visits.filter((v) => v.rating);
  const avgRate = rated.length ? (rated.reduce((s, v) => s + v.rating.stars, 0) / rated.length).toFixed(1) : '—';

  const techRows = d.users.filter((u) => u.role === 'technician').map((u) => {
    const vs = visits.filter((v) => v.techId === u.id);
    const done = vs.filter((v) => ['submitted', 'approved'].includes(v.status));
    const onTime = done.filter((v) => (v.arrivedAt || v.finishedAt) <= v.scheduledAt + 4 * 3600000).length;
    const late = vs.filter((v) => ['scheduled', 'returned'].includes(v.status) && v.scheduledAt < now - DAYMS).length;
    const quality = done.length ? Math.round(done.reduce((s, v) => { const l = getChecklist(d, d.elevators.find((e) => e.id === v.elevatorId)); return s + (l.length ? Object.keys(v.report?.checks || {}).length / l.length : 1); }, 0) / done.length * 100) : null;
    const ts = tickets.filter((t) => t.techId === u.id);
    const resp = ts.filter((t) => t.arrivedAt);
    const ff = ts.filter((t) => t.status === 'closed');
    const ffRate = ff.length ? Math.round(ff.filter((t) => d.visits.filter((v) => v.ticketId === t.id && v.status !== 'cancelled').length === 1).length / ff.length * 100) : null;
    const repeat = ff.filter((t) => d.tickets.some((x) => x.id !== t.id && x.elevatorId === t.elevatorId && x.category === t.category && x.createdAt > t.closedAt && x.createdAt - t.closedAt < 30 * DAYMS)).length;
    const rt = vs.filter((v) => v.rating); const rate = rt.length ? (rt.reduce((s, v) => s + v.rating.stars, 0) / rt.length).toFixed(1) : '—';
    return { u, total: vs.length, done: done.length, punctual: done.length ? Math.round(onTime / done.length * 100) : null, late, quality, ffRate, repeat, resp: resp.length ? resp.reduce((s, t) => s + (t.arrivedAt - t.receivedAt), 0) / resp.length : null, rate };
  });

  const partsCost = (elId) => d.partMoves.filter((m) => m.elevatorId === elId && m.kind === 'out' && m.at >= since).reduce((s, m) => s + m.qty * (d.parts.find((p) => p.id === m.partId)?.price || 0), 0);

  const REPORTS = {
    monthly: { title: 'إجمالي الصيانة الشهرية', head: ['الشهر', 'زيارات', 'منفذة', 'بلاغات'], rows: () => { const m = {}; visits.forEach((v) => { const k = new Intl.DateTimeFormat('ar-KW-u-nu-latn', { month: 'long', year: 'numeric' }).format(v.scheduledAt); m[k] = m[k] || [0, 0, 0]; m[k][0]++; if (['submitted', 'approved'].includes(v.status)) m[k][1]++; }); tickets.forEach((t) => { const k = new Intl.DateTimeFormat('ar-KW-u-nu-latn', { month: 'long', year: 'numeric' }).format(t.createdAt); m[k] = m[k] || [0, 0, 0]; m[k][2]++; }); return Object.entries(m).map(([k, v]) => [k, ...v]); } },
    emergency: { title: 'الأعطال الطارئة', head: ['البلاغ', 'المصعد', 'التاريخ', 'زمن الاستجابة', 'الحالة'], rows: () => tickets.filter((t) => t.priority === 'critical').map((t) => [t.ref, elLabel(d, t.elevatorId), fmtDate(t.createdAt), durText(t.arrivedAt ? t.arrivedAt - t.receivedAt : null), t.status]) },
    repeat: { title: 'الأعطال المتكررة', head: ['المصعد', 'نوع العطل', 'عدد المرات'], rows: () => { const m = {}; tickets.forEach((t) => { const k = t.elevatorId + '|' + t.category; m[k] = (m[k] || 0) + 1; }); return Object.entries(m).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([k, n]) => { const [e, c] = k.split('|'); return [elLabel(d, e), CATEGORIES[c], n]; }); } },
    visits: { title: 'الزيارات المنفذة والمتأخرة', head: ['أمر العمل', 'المصعد', 'الفني', 'الموعد', 'الحالة'], rows: () => visits.map((v) => [v.wo, elLabel(d, v.elevatorId), d.users.find((u) => u.id === v.techId)?.name, fmtDate(v.scheduledAt), (['scheduled', 'returned'].includes(v.status) && v.scheduledAt < now - DAYMS) ? 'متأخرة' : VISIT_STATUS[v.status].label]) },
    techs: { title: 'أداء الفنيين (للتحسين وليس للمفاضلة العقابية)', head: ['الفني', 'الزيارات', 'المنفذة', 'الالتزام بالموعد %', 'جودة التقارير %', 'الإصلاح من أول زيارة %', 'أعطال بعد الإصلاح', 'متوسط الاستجابة', 'المتأخرة', 'تقييم العملاء'], rows: () => techRows.map((r) => [r.u.name, r.total, r.done, r.punctual ?? '—', r.quality ?? '—', r.ffRate ?? '—', r.repeat, durText(r.resp), r.late, r.rate]) },
    attention: { title: 'مصاعد تحتاج متابعة', head: ['المصعد', 'الحالة', 'أعطال', 'ملاحظات'], rows: () => d.elevators.filter((e) => e.status !== 'working' && (!cust || e.customerId === cust)).map((e) => [elLabel(d, e.id), e.status, tickets.filter((t) => t.elevatorId === e.id).length, d.tickets.some((t) => t.elevatorId === e.id && t.repeat) ? 'أعطال متكررة' : '']) },
    parts: { title: 'قطع الغيار المستخدمة', head: ['التاريخ', 'القطعة', 'الكمية', 'المصعد', 'أمر العمل'], rows: () => d.partMoves.filter((m) => m.kind === 'out' && m.at >= since).map((m) => [fmtDate(m.at), d.parts.find((p) => p.id === m.partId)?.name, m.qty, m.elevatorId, m.woId || '']) },
    cost: { title: 'تكاليف الصيانة (قطع الغيار) لكل مصعد', head: ['المصعد', 'التكلفة'], rows: () => d.elevators.filter((e) => !cust || e.customerId === cust).map((e) => [elLabel(d, e.id), partsCost(e.id)]).filter((r) => r[1] > 0).sort((a, b) => b[1] - a[1]).map(([a, b]) => [a, fmtMoney(b)]) },
    contracts: { title: 'العقود السارية والمنتهية', head: ['العقد', 'العميل', 'النوع', 'ينتهي', 'الحالة'], rows: () => d.contracts.filter((c) => !cust || c.customerId === cust).map((c) => [c.no, d.customers.find((x) => x.id === c.customerId)?.name, c.type, fmtDate(c.end), c.end < now ? 'منتهي' : 'ساري']) },
    satisfaction: { title: 'رضا العملاء', head: ['أمر العمل', 'الفني', 'التقييم', 'التعليق'], rows: () => rated.map((v) => [v.wo, d.users.find((u) => u.id === v.techId)?.name, v.rating.stars + ' / 5', v.rating.comment]) },
    tickets: { title: 'البلاغات المفتوحة والمغلقة', head: ['البلاغ', 'المصعد', 'النوع', 'الأولوية', 'الحالة', 'التاريخ'], rows: () => tickets.map((t) => [t.ref, elLabel(d, t.elevatorId), CATEGORIES[t.category], PRIORITIES[t.priority].label, t.status === 'closed' ? 'مغلق' : 'مفتوح', fmtDate(t.createdAt)]) },
    response: { title: 'متوسط زمن الاستجابة والإصلاح', head: ['المؤشر', 'القيمة'], rows: () => [['متوسط زمن الاستجابة', durText(avgResp)], ['متوسط زمن الإصلاح', durText(avgFix)], ['نسبة الإصلاح من أول زيارة', firstFix == null ? '—' : firstFix + '%']] },
  };
  const R = REPORTS[rep];
  const rows = R.rows();

  const byCat = Object.entries(tickets.reduce((a, t) => ({ ...a, [t.category]: (a[t.category] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxC = byCat[0]?.[1] || 1;

  return (
    <div className="grid">
      <div className="row no-print">
        <Select style={{ width: 150 }} value={days} onChange={setDays} options={[{ value: '30', label: 'آخر 30 يومًا' }, { value: '90', label: 'آخر 90 يومًا' }, { value: '365', label: 'آخر سنة' }, { value: 'all', label: 'كل الفترات' }]} />
        <Select style={{ width: 190 }} value={cust} onChange={setCust} placeholder="كل العملاء" options={d.customers.map((c) => ({ value: c.id, label: c.name }))} />
        <Select style={{ width: 170 }} value={tech} onChange={setTech} placeholder="كل الفنيين" options={d.users.filter((u) => u.role === 'technician').map((u) => ({ value: u.id, label: u.name }))} />
      </div>
      <div className="stats">
        <Stat label="إجمالي البلاغات" value={tickets.length} color="#4382a1" />
        <Stat label="المغلقة" value={closed.length} color="#2e9d6a" />
        <Stat label="متوسط الاستجابة" value={durText(avgResp)} color="#e08a1e" />
        <Stat label="متوسط الإصلاح" value={durText(avgFix)} color="#24556c" />
        <Stat label="إصلاح من أول زيارة" value={firstFix == null ? '—' : `${firstFix}%`} color="#7a5bb5" />
        <Stat label="رضا العملاء" value={`${avgRate} / 5`} color="#2e9d6a" />
      </div>
      <Card title="أكثر أنواع الأعطال">
        {byCat.length === 0 ? <Empty /> : <div className="chart">{byCat.map(([k, n]) => <div className="col" key={k}><b>{n}</b><i style={{ height: `${(n / maxC) * 100}px` }} /><span style={{ textAlign: 'center' }}>{CATEGORIES[k].replace('أعطال ', '').replace('مشاكل ', '')}</span></div>)}</div>}
      </Card>
      <Card title={R.title} actions={<div className="row no-print"><Btn size="sm" kind="sec" icon="dl" onClick={() => downloadCSV(`${rep}.csv`, [R.head, ...rows])}>Excel (CSV)</Btn><Btn size="sm" kind="sec" icon="print" onClick={printPage}>PDF / طباعة</Btn></div>}>
        <div className="no-print" style={{ marginBottom: 10 }}><Select value={rep} onChange={setRep} options={Object.entries(REPORTS).map(([value, r]) => ({ value, label: r.title }))} /></div>
        {rows.length === 0 ? <Empty>لا توجد بيانات في هذه الفترة</Empty> : <div className="scroll-x"><table className="tbl"><thead><tr>{R.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>}
      </Card>
    </div>
  );
}
