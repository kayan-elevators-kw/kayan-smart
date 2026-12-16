import React from 'react';
import { Card, Badge, Btn, Empty } from '../components/ui.jsx';
import { useDB, notificationsFor, markRead } from '../lib/store.js';
import { NOTIF_LEVEL } from '../lib/constants.js';
import { relTime } from '../lib/util.js';

export default function Notifications({ user, go }) {
  const d = useDB();
  const list = notificationsFor(d, user);
  const unread = list.filter((n) => !n.readBy[user.id]);
  const askPerm = () => { if ('Notification' in window) Notification.requestPermission(); };
  return (
    <div>
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="muted small">{unread.length} غير مقروءة</span><div className="sp" />
        {'Notification' in window && Notification.permission === 'default' && <Btn size="sm" kind="sec" onClick={askPerm}>تفعيل إشعارات الجهاز</Btn>}
        <Btn size="sm" kind="sec" disabled={!unread.length} onClick={() => markRead(unread.map((n) => n.id), user.id)}>تعليم الكل كمقروء</Btn>
      </div>
      <div className="list">
        {list.length === 0 && <Empty>لا توجد تنبيهات</Empty>}
        {list.map((n) => (
          <button key={n.id} className={`item ${n.level === 'danger' ? 'crit' : n.level === 'warn' ? 'warn' : ''}`} style={!n.readBy[user.id] ? { background: '#f4fafd' } : null} onClick={() => { markRead([n.id], user.id); if (n.link) go(n.link.page, n.link.id); }}>
            <div className="row"><b>{n.title}</b>{!n.readBy[user.id] && <Badge tone={NOTIF_LEVEL[n.level]}>جديد</Badge>}<div className="sp" /><span className="small muted">{relTime(n.at)}</span></div>
            <div className="small">{n.body}</div>
            <div className="small muted">{n.readBy[user.id] ? '✓✓ تمت القراءة' : n.deliveredTo[user.id] ? '✓ تم الاستلام' : 'أُرسل'}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
