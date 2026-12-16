import React, { useEffect, useRef, useState } from 'react';
import { getMedia, putMedia, fileToDataUrl } from '../lib/media.js';

const P = {
  dash: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  alert: 'M12 2 1 21h22L12 2zm1 15h-2v-2h2v2zm0-4h-2V9h2v4z',
  wrench: 'M22 19 13.5 10.5a6 6 0 0 0-8-7.6l4 4-2.8 2.8-4-4a6 6 0 0 0 7.6 8L19 22l3-3z',
  cal: 'M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7zm12 8H5v10h14V10z',
  doc: 'M6 2a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6H6zm7 1.5L18.5 9H13V3.5zM8 13h8v2H8v-2zm0 4h8v2H8v-2z',
  users: 'M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1 1.2.8 2 2 2 3.4V19h6v-2.5c0-2.3-4.700-3.500-7-3.500z',
  lift: 'M5 2h14a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zm7 5-3 4h6l-3-4zm0 10 3-4H9l3 4z',
  box: 'M21 7.5 12 2 3 7.5V17l9 5 9-5V7.5zM12 4.2l5.800 3.500L12 11 6.200 7.700 12 4.200zM5 9.500l6 3.500v6.500l-6-3.300V9.500zm8 10V13l6-3.500v6.700L13 19.500z',
  contract: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 7V3.500L18.500 9H13zM8 14h8v1.500H8V14zm0 3h5v1.500H8V17z',
  heart: 'M12 21s-8-5.300-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 10c0 5.700-8 11-8 11z',
  team: 'M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm0 2c-3.300 0-8 1.700-8 5v2h16v-2c0-3.300-4.700-5-8-5z',
  chart: 'M4 20V10h3v10H4zm6.500 0V4h3v16h-3zM17 20v-7h3v7h-3z',
  lock: 'M17 9V7a5 5 0 0 0-10 0v2H5v13h14V9h-2zm-8-2a3 3 0 0 1 6 0v2H9V7z',
  log: 'M4 4h16v2H4V4zm0 7h16v2H4v-2zm0 7h10v2H4v-2z',
  gear: 'M19.400 13a7.500 7.500 0 0 0 0-2l2-1.600-2-3.400-2.400 1a7.600 7.600 0 0 0-1.700-1L15 3.300h-4l-.3 2.700a7.600 7.600 0 0 0-1.700 1l-2.400-1-2 3.400 2 1.600a7.500 7.500 0 0 0 0 2l-2 1.600 2 3.400 2.400-1a7.600 7.600 0 0 0 1.700 1l.3 2.700h4l.3-2.700a7.600 7.600 0 0 0 1.700-1l2.400 1 2-3.400-2-1.600zM13 15.500a3.500 3.500 0 1 1 0-7 3.500 3.500 0 0 1 0 7z',
  home: 'M12 3 2 12h3v9h6v-6h2v6h6v-9h3L12 3z',
  bell: 'M12 22a2.500 2.500 0 0 0 2.500-2.500h-5A2.500 2.500 0 0 0 12 22zm7-6V11a7 7 0 0 0-5-6.700V3a2 2 0 0 0-4 0v1.300A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2z',
  menu: 'M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z',
  plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  check: 'M9 16.200 4.800 12l-1.400 1.400L9 19 21 7l-1.400-1.400L9 16.200z',
  x: 'M19 6.400 17.600 5 12 10.600 6.400 5 5 6.400 10.600 12 5 17.600 6.400 19 12 13.400 17.600 19 19 17.600 13.400 12 19 6.400z',
  cam: 'M9 2 7.200 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3.200L15 2H9zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10z',
  pin: 'M12 2a7 7 0 0 0-7 7c0 5.300 7 13 7 13s7-7.700 7-13a7 7 0 0 0-7-7zm0 9.500A2.500 2.500 0 1 1 12 6.500a2.500 2.500 0 0 1 0 5z',
  qr: 'M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm8 0h2v2h-2v-2zm4 0h4v2h-4v-2zm-4 4h2v2h-2v-2zm4 0h4v2h-4v-2z',
  out: 'M10 17v-3H3v-4h7V7l5 5-5 5zM20 3h-8v2h8v14h-8v2h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z',
  back: 'M12 4 10.600 5.400 16.200 11H4v2h12.200l-5.600 5.600L12 20l8-8-8-8z',
  phone: 'M6.600 10.800a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.25 11.500 11.500 0 0 0 3.600.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.300.2 2.500.57 3.600a1 1 0 0 1-.25 1l-2.200 2.200z',
  print: 'M19 8H5a3 3 0 0 0-3 3v6h4v4h12v-4h4v-6a3 3 0 0 0-3-3zm-3 11H8v-5h8v5zm3-7a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM18 3H6v4h12V3z',
  dl: 'M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z',
  star: 'M12 17.300 18.200 21l-1.600-7L22 9.200l-7.200-.6L12 2 9.200 8.600 2 9.200 7.400 14l-1.600 7 6.200-3.700z',
  sync: 'M12 4V1L8 5l4 4V6a6 6 0 0 1 5.700 8l1.500 1.500A8 8 0 0 0 12 4zm0 14a6 6 0 0 1-5.700-8L4.800 8.500A8 8 0 0 0 12 20v3l4-4-4-4v3z',
};
export function Icon({ n, s = 20 }) {
  return (<svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={P[n] || P.dash} /></svg>);
}

export const Badge = ({ tone = 'gray', children }) => <span className={`badge ${tone}`}>{children}</span>;
export const Btn = ({ kind = '', size = '', icon, children, ...p }) => (
  <button className={`btn ${kind} ${size}`} {...p}>{icon && <Icon n={icon} s={size === 'sm' ? 16 : 18} />}{children}</button>
);
export const Card = ({ title, actions, children, style, className = '' }) => (
  <div className={`card ${className}`} style={style}>
    {(title || actions) && <div className="row" style={{ marginBottom: 10 }}><h3 style={{ margin: 0 }}>{title}</h3><div className="sp" />{actions}</div>}
    {children}
  </div>
);
export const Field = ({ label, children }) => (<div className="field"><label>{label}</label>{children}</div>);
export const Input = (p) => <input className="inp" {...p} />;
export const Select = ({ options, value, onChange, placeholder, ...p }) => (
  <select className="inp" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...p}>
    {placeholder !== undefined && <option value="">{placeholder}</option>}
    {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
);
export const Empty = ({ children = 'لا توجد بيانات' }) => <div className="empty">{children}</div>;
export const Alert = ({ kind = 'info', children }) => <div className={`alert ${kind}`}>{children}</div>;

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={wide ? { maxWidth: 900 } : null}>
        <h3><span style={{ flex: 1 }}>{title}</span><button className="icon-btn" onClick={onClose} aria-label="إغلاق"><Icon n="x" /></button></h3>
        {children}
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return <div className="tabs">{tabs.map((t) => <button key={t.value} className={`tab ${value === t.value ? 'on' : ''}`} onClick={() => onChange(t.value)}>{t.label}{t.count != null ? ` (${t.count})` : ''}</button>)}</div>;
}
export const Stat = ({ label, value, color, onClick }) => (
  <button className="stat" style={{ '--c': color }} onClick={onClick}><b>{value}</b><span>{label}</span></button>
);

/* toast */
let toastSet = null;
export const toast = (msg, err) => toastSet && toastSet({ msg, err, k: Date.now() });
export function Toaster() {
  const [t, setT] = useState(null);
  useEffect(() => { toastSet = setT; return () => { toastSet = null; }; }, []);
  useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), 2600); return () => clearTimeout(id); }, [t]);
  return t ? <div key={t.k} className={`toast ${t.err ? 'err' : ''}`}>{t.msg}</div> : null;
}

/* صورة من IndexedDB */
export function MediaImg({ id, onClick, ...p }) {
  const [src, setSrc] = useState(null);
  useEffect(() => { let on = true; getMedia(id).then((v) => on && setSrc(v)); return () => { on = false; }; }, [id]);
  return src ? <img src={src} alt="" onClick={onClick} {...p} /> : <div style={{ width: 84, height: 84, background: '#eef2f4', borderRadius: 10 }} />;
}

export function PhotoPicker({ label, ids, onChange, readOnly }) {
  const ref = useRef();
  const [big, setBig] = useState(null);
  const add = async (e) => {
    const files = [...e.target.files];
    const out = [];
    for (const f of files) { try { out.push(await putMedia(await fileToDataUrl(f))); } catch (err) { /* skip */ } }
    onChange([...(ids || []), ...out]);
    e.target.value = '';
  };
  return (
    <div className="field">
      <label>{label}</label>
      <div className="photos">
        {(ids || []).map((id) => (
          <div key={id} style={{ position: 'relative' }}>
            <MediaImg id={id} onClick={() => setBig(id)} />
            {!readOnly && <button className="icon-btn" style={{ position: 'absolute', top: -6, insetInlineStart: -6, width: 24, height: 24, borderRadius: 12 }} onClick={() => onChange(ids.filter((x) => x !== id))}><Icon n="x" s={14} /></button>}
          </div>
        ))}
        {!readOnly && <button type="button" className="btn sec" onClick={() => ref.current.click()}><Icon n="cam" /> إضافة صورة</button>}
        <input ref={ref} type="file" accept="image/*" capture="environment" multiple hidden onChange={add} />
      </div>
      {big && <Modal title="معاينة الصورة" onClose={() => setBig(null)}><MediaImg id={big} style={{ width: '100%', height: 'auto', maxHeight: '70vh', objectFit: 'contain' }} /></Modal>}
    </div>
  );
}

export function SignaturePad({ value, onChange }) {
  const cv = useRef(); const drawing = useRef(false); const [has, setHas] = useState(false);
  useEffect(() => {
    const c = cv.current; const r = c.getBoundingClientRect(); c.width = r.width * 2; c.height = r.height * 2;
    const x = c.getContext('2d'); x.scale(2, 2); x.lineWidth = 2.2; x.lineCap = 'round'; x.strokeStyle = '#17394a';
    if (value) getMedia(value).then((v) => { if (v) { const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0, r.width, r.height); setHas(true); }; im.src = v; } });
    // eslint-disable-next-line
  }, []);
  const pos = (e) => { const r = cv.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e) => { drawing.current = true; const p = pos(e); const x = cv.current.getContext('2d'); x.beginPath(); x.moveTo(p.x, p.y); cv.current.setPointerCapture(e.pointerId); };
  const move = (e) => { if (!drawing.current) return; const p = pos(e); const x = cv.current.getContext('2d'); x.lineTo(p.x, p.y); x.stroke(); setHas(true); };
  const up = async () => { if (!drawing.current) return; drawing.current = false; onChange(await putMedia(cv.current.toDataURL('image/png'))); };
  const clear = () => { const c = cv.current; c.getContext('2d').clearRect(0, 0, c.width, c.height); setHas(false); onChange(null); };
  return (
    <div className="field"><label>توقيع مسؤول المبنى / العميل</label>
      <canvas ref={cv} className="sig" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} />
      <div className="row"><span className="muted small">{has ? 'تم تسجيل التوقيع' : 'وقّع داخل المربع'}</span><div className="sp" /><Btn kind="ghost" size="sm" type="button" onClick={clear}>مسح</Btn></div>
    </div>
  );
}
