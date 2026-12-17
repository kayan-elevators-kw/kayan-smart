import React, { useState } from 'react';
import { Card, Stat, Badge, Modal, Empty, Icon } from '../components/ui.jsx';
import { useDB, can, elevatorHealth, elLabel, DAYMS, lastBackupAt } from '../lib/store.js';
import { BackupButtons } from '../components/Backup.jsx';
import { PRIORITIES, TICKET_STATUS, CATEGORIES, ROLES } from '../lib/constants.js';
import { fmtDT, relTime, durText } from '../lib/util.js';

export default function Dashboard({ go, user }) {
  const d = useDB();
  const pendingUsers = user && can(d, user, 'users', 'e') ? d.users.filter((u) => !u.active).length : 0;
  const [detail, setDetail] = useState(null);
  const now = Date.now();
  const startDay = new Date().setHours(0, 0, 0, 0);
  const endDay = startDay + DAYMS;

  const openT = d.tickets.filter((t) => t.status !== 'closed');
  const activeContracts = d.contracts.filter((c) => c.start <= now && c.end >= now);
  const expiring = activeContracts.filter((c) => c.end - now <= d.settings.contractAlertDays * DAYMS);
  const dueToday = d.visits.filter((v) => v.type === 'periodic' && v.status === 'scheduled' && v.scheduledAt >= startDay && v.scheduledAt < endDay);
  const overdue = d.visits.filter((v) => ['scheduled', 'returned'].includes(v.status) && v.scheduledAt < startDay);
  const techs = d.users.filter((u) => u.role === 'technician' && u.active);
  const busyIds = new Set(d.visits.filter((v) => v.status === 'in_progress').map((v) => v.techId));
  const pendingReports = d.visits.filter((v) => v.status === 'submitted');
  const pendingParts = d.partRequests.filter((r) => r.status === 'pending');
  const emergencies = openT.filter((t) => t.priority === 'critical');

  const tkRow = (t) => ({ key: t.id, title: `${t.ref} - ${CATEGORIES[t.category]}`, sub: `${elLabel(d, t.elevatorId)} • ${relTime(t.createdAt)}`, badge: <Badge tone={PRIORITIES[t.priority].tone}>{PRIORITIES[t.priority].label}</Badge>, go: ['tickets', t.id] });
  const visRow = (v) => ({ key: v.id, title: `${v.wo} - ${elLabel(d, v.elevatorId)}`, sub: `${d.users.find((u) => u.id === v.techId)?.name || 'بدون فني'} • ${fmtDT(v.scheduledAt)}`, go: [v.status === 'submitted' ? 'techReports' : 'visits'] });

  const stats = [
    { label: 'إجمالي المصاعد', value: d.elevators.length, color: '#24556c', rows: () => d.elevators.map((e) => ({ key: e.id, title: elLabel(d, e.id), sub: `${e.type} • ${e.maker}`, go: ['elevators', e.id] })) },
    { label: 'العملاء', value: d.customers.length, color: '#4382a1', rows: () => d.customers.map((c) => ({ key: c.id, title: c.name, sub: c.phone, go: ['customers'] })) },
    { label: 'المباني', value: d.buildings.length, color: '#606264', rows: () => d.buildings.map((b) => ({ key: b.id, title: b.name, sub: `${b.gov} • ${d.elevators.filter((e) => e.buildingId === b.id).length} مصاعد`, go: ['customers'] })) },
    { label: 'عقود سارية', value: activeContracts.length, color: '#2e9d6a', rows: () => activeContracts.map((c) => ({ key: c.id, title: c.no, sub: d.customers.find((x) => x.id === c.customerId)?.name, go: ['contracts'] })) },
    { label: 'عقود قاربت الانتهاء', value: expiring.length, color: '#e08a1e', rows: () => expiring.map((c) => ({ key: c.id, title: c.no, sub: `ينتهي ${fmtDT(c.end).split(' - ')[0]} (${Math.ceil((c.end - now) / DAYMS)} يوم)`, go: ['contracts'] })) },
    { label: 'بلاغات جديدة', value: d.tickets.filter((t) => t.status === 'new').length, color: '#d64545', rows: () => d.tickets.filter((t) => t.status === 'new').map(tkRow) },
    { label: 'قيد التنفيذ', value: d.tickets.filter((t) => t.status === 'in_progress' || t.status === 'assigned').length, color: '#e08a1e', rows: () => d.tickets.filter((t) => ['in_progress', 'assigned'].includes(t.status)).map(tkRow) },
    { label: 'بلاغات بلا تعامل', value: d.tickets.filter((t) => t.status === 'new' && !t.techId).length, color: '#d64545', rows: () => d.tickets.filter((t) => t.status === 'new' && !t.techId).map(tkRow) },
    { label: 'أعطال طارئة', value: emergencies.length, color: '#b32a2a', rows: () => emergencies.map(tkRow) },
    { label: 'زيارات دورية مستحقة اليوم', value: dueToday.length, color: '#4382a1', rows: () => dueToday.map(visRow) },
    { label: 'زيارات متأخرة', value: overdue.length, color: '#d64545', rows: () => overdue.map(visRow) },
    { label: 'فنيون متاحون', value: techs.filter((u) => !busyIds.has(u.id)).length, color: '#2e9d6a', rows: () => techs.filter((u) => !busyIds.has(u.id)).map((u) => ({ key: u.id, title: u.name, sub: u.governorate, go: ['team'] })) },
    { label: 'فنيون في مهام حالية', value: techs.filter((u) => busyIds.has(u.id)).length, color: '#e08a1e', rows: () => techs.filter((u) => busyIds.has(u.id)).map((u) => ({ key: u.id, title: u.name, sub: 'في مهمة الآن', go: ['team'] })) },
    { label: 'تقارير تنتظر الاعتماد', value: pendingReports.length, color: '#7a5bb5', rows: () => pendingReports.map(visRow) },
    { label: 'طلبات قطع غيار معلقة', value: pendingParts.length, color: '#1f9aa0', rows: () => pendingParts.map((r) => ({ key: r.id, title: `${r.name} × ${r.qty}`, sub: r.reason, go: ['inventory'] })) },
  ];

  const worst = d.elevators.map((e) => ({ e, h: elevatorHealth(d, e.id) })).sort((a, b) => a.h.score - b.h.score).slice(0, 5);
  const late = overdue.concat(d.visits.filter((v) => v.status === 'in_progress' && now - (v.startedAt || now) > 4 * 3600000));

  return (
    <div className="grid">
      {pendingUsers > 0 && (
        <div className="alert warn" style={{ flexWrap: 'wrap' }}><span style={{ flex: 1 }}>🔔 {pendingUsers} طلب انضمام بانتظار موافقتك</span><button className="btn sm" onClick={() => go('users')}>مراجعة وقبول</button></div>
      )}
      {(!lastBackupAt() || now - lastBackupAt() > 7 * DAYMS) && (
        <div className="alert warn" style={{ flexWrap: 'wrap' }}><span style={{ flex: 1 }}>💾 {lastBackupAt() ? 'مر أكثر من 7 أيام على آخر نسخة احتياطية' : 'لم تُؤخذ نسخة احتياطية بعد'} - البيانات محفوظة على هذا الجهاز فقط.</span><BackupButtons compact /></div>
      )}
      {emergencies.length > 0 && (
        <Card title="🚨 بلاغات طارئة تحتاج تدخلًا فوريًا" style={{ borderColor: '#f3b4b4', background: '#fff9f9' }}>
          <div className="list">
            {emergencies.map((t) => (
              <button key={t.id} className="item crit" onClick={() => go('tickets', t.id)}>
                <div className="row"><b>{t.ref}</b><Badge tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Badge>{t.escalated && <Badge tone="red">تم التصعيد</Badge>}<div className="sp" /><span className="small muted">{relTime(t.receivedAt)}</span></div>
                <div>{elLabel(d, t.elevatorId)} - {t.description}</div>
                <div className="small muted">المسؤول: {d.users.find((u) => u.id === t.techId)?.name || 'لم يُعيَّن بعد'}</div>
              </button>
            ))}
          </div>
        </Card>
      )}

      <div className="stats">{stats.map((s) => <Stat key={s.label} label={s.label} value={s.value} color={s.color} onClick={() => setDetail(s)} />)}</div>

      <div className="grid g2">
        <Card title="المهام المتأخرة والمتابعة">
          {late.length === 0 ? <Empty>لا توجد مهام متأخرة 👌</Empty> : (
            <div className="list">
              {late.map((v) => (
                <button className="item warn" key={v.id} onClick={() => go('visits')}>
                  <b>{v.wo} - {elLabel(d, v.elevatorId)}</b>
                  <span className="small muted">المسؤول: {d.users.find((u) => u.id === v.techId)?.name} • المدة: {durText(now - (v.status === 'in_progress' ? v.startedAt : v.scheduledAt))}</span>
                </button>
              ))}
            </div>
          )}
        </Card>
        <Card title="مصاعد تحتاج فحصًا إضافيًا (الملف الصحي)">
          <div className="list">
            {worst.map(({ e, h }) => (
              <button className="item" key={e.id} onClick={() => go('elevators', e.id)}>
                <div className="row"><b>{elLabel(d, e.id)}</b><div className="sp" /><Badge tone={h.tone}>{h.score}% • {h.label}</Badge></div>
                <div className="bar"><i style={{ width: `${h.score}%`, background: `var(--${h.tone})` }} /></div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      <Card title="آخر العمليات في النظام" actions={<button className="btn ghost sm" onClick={() => go('audit')}>السجل الكامل</button>}>
        <div className="list">
          {d.audit.slice(0, 7).map((a) => (
            <div key={a.id} className="row small"><Badge tone="blue">{a.action}</Badge><span>{a.entity}: {a.details}</span><div className="sp" /><span className="muted">{d.users.find((u) => u.id === a.userId)?.name || 'النظام'} • {relTime(a.at)}</span></div>
          ))}
        </div>
      </Card>

      {detail && (
        <Modal title={`${detail.label} (${detail.value})`} onClose={() => setDetail(null)}>
          {detail.rows().length === 0 ? <Empty /> : (
            <div className="list">
              {detail.rows().map((r) => (
                <button key={r.key} className="item" onClick={() => { setDetail(null); go(...r.go); }}>
                  <div className="row"><b>{r.title}</b><div className="sp" />{r.badge}</div>
                  <span className="small muted">{r.sub}</span>
                </button>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
