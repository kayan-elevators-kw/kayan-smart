import React, { useRef, useState } from 'react';
import { Card, Badge, Btn, Field, Input, Select, Alert, toast } from '../components/ui.jsx';
import { useDB, saveSettings, resetDB, lastBackupAt, isCloud, enterDemo, useCloud } from '../lib/store.js';
import { BackupButtons } from '../components/Backup.jsx';
import { ELEVATOR_TYPES, DEFAULT_CHECKLIST } from '../lib/constants.js';
import { downloadText } from '../lib/util.js';

export default function Settings() {
  const d = useDB();
  const s = d.settings;
  const [key, setKey] = useState('default');
  const [newKey, setNewKey] = useState('');
  const file = useRef();
  const list = s.checklists[key] || [];
  const setList = (nl) => saveSettings({ checklists: { ...s.checklists, [key]: nl } });
  const up = (i, patch) => setList(list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const makeTpl = () => { const k = newKey.trim(); if (!k) return; if (s.checklists[k]) return toast('القالب موجود', true); saveSettings({ checklists: { ...s.checklists, [k]: JSON.parse(JSON.stringify(s.checklists.default)) } }); setKey(k); setNewKey(''); };
  return (
    <div className="grid">
      <Card title="سياسات التنبيه والتصعيد">
        <div className="grid g3">
          <Field label="التصعيد التلقائي للبلاغ الطارئ (دقائق)"><Input type="number" min="1" value={s.escalationMin} onChange={(e) => saveSettings({ escalationMin: +e.target.value || 1 })} /></Field>
          <Field label="تنبيه انتهاء العقد قبل (يوم)"><Input type="number" min="1" value={s.contractAlertDays} onChange={(e) => saveSettings({ contractAlertDays: +e.target.value || 1 })} /></Field>
          <Field label="اعتبار العطل متكررًا بعد (مرات)"><Input type="number" min="2" value={s.repeatFaultCount} onChange={(e) => saveSettings({ repeatFaultCount: +e.target.value || 2 })} /></Field>
          <Field label="خلال (يوم)"><Input type="number" min="1" value={s.repeatFaultDays} onChange={(e) => saveSettings({ repeatFaultDays: +e.target.value || 1 })} /></Field>
        </div>
      </Card>

      <Card title="قوائم الفحص الفني (قابلة للتخصيص حسب النوع أو الشركة أو الموديل)">
        <p className="small muted">يُختار القالب تلقائيًا بالترتيب: «الشركة|الموديل» ثم «الشركة» ثم «نوع المصعد» ثم القالب الافتراضي. أمثلة للمفاتيح: <b>Otis|Gen2</b> أو <b>Kone</b> أو <b>مصعد مستشفى</b>.</p>
        <div className="row" style={{ marginBottom: 10 }}>
          <Select style={{ maxWidth: 260 }} value={key} onChange={setKey} options={Object.keys(s.checklists).map((k) => ({ value: k, label: k === 'default' ? 'الافتراضي' : k }))} />
          <Input style={{ maxWidth: 220 }} placeholder="مفتاح قالب جديد" value={newKey} onChange={(e) => setNewKey(e.target.value)} list="tpl-keys" />
          <datalist id="tpl-keys">{ELEVATOR_TYPES.map((t) => <option key={t} value={t} />)}</datalist>
          <Btn size="sm" kind="sec" icon="plus" onClick={makeTpl}>إنشاء قالب</Btn>
          {key !== 'default' && <Btn size="sm" kind="ghost" onClick={() => { if (!confirm('حذف القالب؟')) return; const c = { ...s.checklists }; delete c[key]; saveSettings({ checklists: c }); setKey('default'); }}>حذف القالب</Btn>}
        </div>
        {list.map((it, i) => (
          <div key={it.id} className="chk">
            <div className="row"><Input value={it.name} onChange={(e) => up(i, { name: e.target.value })} /><Btn size="sm" kind="ghost" onClick={() => setList(list.filter((_, j) => j !== i))}>حذف</Btn></div>
            <Field label="الأعطال المرتبطة (افصل بينها بفاصلة)"><Input value={it.faults.join('، ')} onChange={(e) => up(i, { faults: e.target.value.split(/[،,]/).map((x) => x.trim()).filter(Boolean) })} /></Field>
          </div>
        ))}
        <Btn size="sm" kind="sec" icon="plus" onClick={() => setList([...list, { id: 'c' + Date.now().toString(36), name: 'بند جديد', faults: [] }])}>إضافة بند فحص</Btn>
      </Card>

      <Card title="البيانات والنسخ الاحتياطي">
        <Alert kind="info">آخر نسخة احتياطية: {lastBackupAt() ? new Date(lastBackupAt()).toLocaleString('ar-KW-u-nu-latn') : 'لم تُؤخذ بعد'}. النسخة تشمل البيانات والصور والتوقيعات. {isCloud() ? 'البيانات محفوظة على سيرفر Supabase ومتزامنة بين كل الأجهزة. خذ نسخة احتياطية دورية لأن الخطة المجانية لا تتضمن نسخًا تلقائية.' : 'هذه نسخة تجريبية: البيانات على هذا الجهاز فقط.'}</Alert>
        <div className="row" style={{ marginTop: 10 }}>
          <BackupButtons />
          {!isCloud() && <Btn kind="red" onClick={() => { if (confirm('سيتم مسح كل البيانات الحالية والعودة للبيانات التجريبية. متأكد؟')) { resetDB(); toast('تمت إعادة التهيئة'); } }}>إعادة البيانات التجريبية</Btn>}
        </div>
      </Card>
    </div>
  );
}
