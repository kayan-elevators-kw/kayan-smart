// اختيار قائمة الفحص المناسبة: (شركة|موديل) ثم نوع المصعد ثم الافتراضية
export function getChecklist(d, el) {
  const c = d.settings.checklists || {};
  if (el) {
    return c[`${el.maker}|${el.model}`] || c[el.maker] || c[el.type] || c.default || [];
  }
  return c.default || [];
}
