import React, { useState } from 'react';
import { Card, Badge, Input, Select, Empty, Btn } from '../components/ui.jsx';
import { useDB } from '../lib/store.js';
import { fmtDT, downloadCSV } from '../lib/util.js';

export default function Audit() {
  const d = useDB();
  const [q, setQ] = useState(''); const [u, setU] = useState('');
  const rows = d.audit.filter((a) => (!u || a.userId === u) && (a.action + a.entity + a.details).includes(q));
  return (
    <div>
      <div className="row" style={{ marginBottom: 12 }}>
        <Input style={{ flex: 1, minWidth: 150 }} placeholder="بحث في السجل..." value={q} onChange={(e) => setQ(e.target.value)} />
        <Select style={{ width: 190 }} value={u} onChange={setU} placeholder="كل المستخدمين" options={d.users.map((x) => ({ value: x.id, label: x.name }))} />
        <Btn kind="sec" icon="dl" onClick={() => downloadCSV('audit.csv', [['الوقت', 'المستخدم', 'العملية', 'الكيان', 'التفاصيل'], ...rows.map((a) => [fmtDT(a.at), d.users.find((x) => x.id === a.userId)?.name || 'النظام', a.action, a.entity, a.details])])}>CSV</Btn>
      </div>
      <Card>{rows.length === 0 ? <Empty /> : <div className="scroll-x"><table className="tbl"><thead><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>الكيان</th><th>التفاصيل</th></tr></thead><tbody>{rows.slice(0, 300).map((a) => <tr key={a.id}><td>{fmtDT(a.at)}</td><td>{d.users.find((x) => x.id === a.userId)?.name || 'النظام'}</td><td><Badge tone="blue">{a.action}</Badge></td><td>{a.entity}</td><td>{a.details}</td></tr>)}</tbody></table></div>}</Card>
    </div>
  );
}
