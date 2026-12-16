import React, { useState } from 'react';
import { Card, Badge, Btn, Field, Input, Select, Modal, Empty, toast } from '../components/ui.jsx';
import { useDB, can, saveEntity } from '../lib/store.js';
import { SPECIALTIES, ROLES } from '../lib/constants.js';
import { durText } from '../lib/util.js';

export default function Team({ user, go }) {
  const d = useDB();
  const [mv, setMv] = useState(null);
  const [nt, setNt] = useState(null);
  const canE = can(d, user, 'team', 'e');
  const techs = d.users.filter((u) => u.role === 'technician');
  const busy = new Set(d.visits.filter((v) => v.status === 'in_progress').map((v) => v.techId));
  const card = (u) => {
    const open = d.visits.filter((v) => v.techId === u.id && ['scheduled', 'in_progress', 'returned'].includes(v.status)).length;
    const late = d.visits.filter((v) => v.techId === u.id && ['scheduled', 'returned'].includes(v.status) && v.scheduledAt < new Date().setHours(0, 0, 0, 0)).length;
    return (
      <div key={u.id} className="item" style={{ cursor: 'default' }}>
        <div className="row"><b>{u.name}</b><Badge tone={u.active ? (busy.has(u.id) ? 'orange' : 'green') : 'gray'}>{!u.active ? 'غير نشط' : busy.has(u.id) ? 'في مهمة' : 'متاح'}</Badge><div className="sp" />{canE && <Btn size="sm" kind="ghost" onClick={() => setMv(u)}>نقل لفريق</Btn>}</div>
        <div className="small muted">{u.governorate} • {(u.specialty || []).map((s) => SPECIALTIES[s]).join('، ')} • 📞 {u.phone}</div>
        <div className="small">مهام مفتوحة: {open} {late > 0 && <Badge tone="red">{late} متأخرة</Badge>}</div>
      </div>
    );
  };
  return (
    <div className="grid">
      {canE && <div className="row"><div className="sp" /><Btn icon="plus" onClick={() => setNt({ name: '', supervisorId: '' })}>فريق جديد</Btn></div>}
      {d.teams.length === 0 && <Empty>لا توجد فرق بعد - أنشئ فريقًا وحدّد مشرفه</Empty>}
      {d.teams.map((t) => {
        const sup = d.users.find((u) => u.id === t.supervisorId);
        const members = techs.filter((u) => u.teamId === t.id);
        return (<Card key={t.id} title={t.name} actions={<Badge tone="purple">المشرف: {sup?.name}</Badge>}><div className="grid g2">{members.length ? members.map(card) : <Empty>لا يوجد فنيون</Empty>}</div></Card>);
      })}
      {techs.filter((u) => !u.teamId).length > 0 && <Card title="بدون فريق"><div className="grid g2">{techs.filter((u) => !u.teamId).map(card)}</div></Card>}
      {nt && (
        <Modal title="فريق جديد" onClose={() => setNt(null)}>
          <Field label="اسم الفريق"><Input value={nt.name} onChange={(e) => setNt({ ...nt, name: e.target.value })} /></Field>
          <Field label="المشرف"><Select value={nt.supervisorId} onChange={(v) => setNt({ ...nt, supervisorId: v })} placeholder="— اختر —" options={d.users.filter((u) => u.role === 'supervisor' && u.active).map((u) => ({ value: u.id, label: u.name }))} /></Field>
          <Btn icon="check" onClick={() => { if (!nt.name.trim()) return toast('اكتب اسم الفريق', true); saveEntity('teams', nt, 'فريق'); toast('تم إنشاء الفريق'); setNt(null); }}>حفظ</Btn>
        </Modal>
      )}
      {mv && (
        <Modal title={`نقل ${mv.name}`} onClose={() => setMv(null)}>
          <Field label="الفريق الجديد"><Select value={mv.teamId || ''} onChange={(v) => setMv({ ...mv, teamId: v })} placeholder="بدون فريق" options={d.teams.map((t) => ({ value: t.id, label: t.name }))} /></Field>
          <Btn icon="check" onClick={() => { const t = d.teams.find((x) => x.id === mv.teamId); saveEntity('users', { ...mv, teamId: mv.teamId || null, supervisorId: t?.supervisorId || null }, 'مستخدم'); toast('تم النقل'); setMv(null); }}>حفظ</Btn>
        </Modal>
      )}
    </div>
  );
}
