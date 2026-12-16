import React, { useRef, useState } from 'react';
import { Btn, toast } from './ui.jsx';
import { exportBackup, importBackup } from '../lib/store.js';
import { downloadText } from '../lib/util.js';

// زرار النسخة الاحتياطية: تنزيل على الجهاز (أو مشاركة على الموبايل) + استعادة
export function BackupButtons({ compact }) {
  const file = useRef();
  const [busy, setBusy] = useState(false);
  const doExport = async () => {
    setBusy(true);
    try {
      const name = `kayan-backup-${new Date().toISOString().slice(0, 10)}.json`;
      await downloadText(name, await exportBackup());
      toast('تم تجهيز النسخة الاحتياطية');
    } catch (e) { toast('تعذر إنشاء النسخة: ' + (e?.message || ''), true); }
    setBusy(false);
  };
  const doImport = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!confirm('الاستعادة ستستبدل كل البيانات الحالية بمحتوى النسخة. متأكد؟')) return;
    try { await importBackup(await f.text()); toast('تمت الاستعادة بنجاح'); } catch (err) { toast('ملف النسخة غير صالح', true); }
  };
  return (
    <>
      <Btn icon="dl" size={compact ? 'sm' : ''} disabled={busy} onClick={doExport}>{busy ? 'جارٍ التجهيز...' : 'تنزيل نسخة احتياطية'}</Btn>
      <Btn kind="sec" size={compact ? 'sm' : ''} onClick={() => file.current.click()}>استعادة من نسخة</Btn>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={doImport} />
    </>
  );
}
