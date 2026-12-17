import React, { useEffect, useMemo, useRef, useState } from 'react';

// سبلاش سكرين بموشن جرافيك: الشعار الأصلي يظهر بحركة صعود (مصعد) ثم لمعة ضوء تمر عليه
export default function Splash({ onDone }) {
  const [out, setOut] = useState(false);
  const done = useRef(onDone); done.current = onDone;
  const lines = useMemo(() => Array.from({ length: 22 }, (_, i) => ({
    left: `${(i * 4.7 + (i % 3) * 1.3) % 100}%`, dur: `${3 + (i % 5) * 0.9}s`, delay: `${-(i % 7) * 0.7}s`, h: `${24 + (i % 4) * 8}%`,
  })), []);
  useEffect(() => {
    const a = setTimeout(() => setOut(true), 4000);
    const b = setTimeout(() => done.current(), 4700);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return (
    <div className={`splash ${out ? 'out' : ''}`} style={{ pointerEvents: 'all' }}>
      <div className="sp-lines">{lines.map((l, i) => <i key={i} style={{ left: l.left, animationDuration: l.dur, animationDelay: l.delay, height: l.h }} />)}</div>
      <div className="sp-glow" />
      <div className="sp-logo">
        <img className="ghost" src="logo.png" alt="" />
        <img className="rise" src="logo.png" alt="كيان للمصاعد" />
        <div className="shine" style={{ WebkitMaskImage: 'url(logo.png)', maskImage: 'url(logo.png)' }} />
      </div>
      <div className="sp-tag">نظام الإدارة والتشغيل والصيانة الذكي</div>
      <div className="sp-bar"><b /></div>
    </div>
  );
}
