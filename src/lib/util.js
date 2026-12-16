const loc = 'ar-KW-u-nu-latn';
export const fmtDate = (t) => (t ? new Intl.DateTimeFormat(loc, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(t)) : '—');
export const fmtTime = (t) => (t ? new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit' }).format(new Date(t)) : '—');
export const fmtDT = (t) => (t ? `${fmtDate(t)} - ${fmtTime(t)}` : '—');
export const fmtDay = (t) => new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(t));
export const fmtMoney = (n) => `${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 3 })} د.ك`;
export const toInputDT = (t) => { const d = new Date(t); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
export const toInputD = (t) => toInputDT(t).slice(0, 10);
export const fromInput = (s) => new Date(s).getTime();
export const isSameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

export function relTime(t) {
  const diff = Date.now() - t;
  const m = Math.round(diff / 60000);
  if (m < 1) return 'الآن';
  if (m < 60) return `منذ ${m} دقيقة`;
  const h = Math.round(m / 60);
  if (h < 24) return `منذ ${h} ساعة`;
  const d = Math.round(h / 24);
  return `منذ ${d} يوم`;
}
export function durText(ms) {
  if (ms == null || isNaN(ms) || ms < 0) return '—';
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} د`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} س ${m % 60} د`;
  return `${Math.floor(h / 24)} يوم ${h % 24} س`;
}

import { Capacitor } from '@capacitor/core';

// حفظ ملف: على الأندرويد/iOS يفتح قائمة المشاركة (حفظ في الملفات / درايف / واتساب)، وعلى المتصفح ينزّل مباشرة
export async function saveFile(name, text, type = 'application/json') {
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    const { uri } = await Filesystem.getUri({ path: name, directory: Directory.Cache });
    await Share.share({ title: name, url: uri, dialogTitle: 'حفظ / مشاركة الملف' });
    return;
  }
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
export function downloadCSV(name, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return saveFile(name, '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
}
export const downloadText = (name, text, type) => saveFile(name, text, type);
export const printPage = () => window.print();
