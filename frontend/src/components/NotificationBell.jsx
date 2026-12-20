/**
 * components/NotificationBell.jsx — Header bell for in-site announcements
 * Reads from the hardcoded `notifications` array; read state lives in
 * localStorage only (no backend, no login).
 *
 * Read state is one id: every notification with a higher id is unread. The
 * dot and the highlight on unread items stay until "Mark all read" (which
 * also closes the panel) or a click on a notification.
 */

import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { IconBell, IconChecks } from '@tabler/icons-react';
import { notifications } from '../data/notifications';

const STORAGE_KEY = 'lastReadNotificationId';

function formatNotifDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function getLastReadId() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveLastReadId(id) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {}
}

// Ids are numbers kept as strings ('3', '4', ...): compare them as numbers.
function isUnread(notification, lastReadId) {
  return lastReadId === null || Number(notification.id) > Number(lastReadId);
}

export default function NotificationBell() {
  const latestId = notifications[0]?.id ?? null;
  const [open, setOpen] = useState(false);
  const [lastReadId, setLastReadId] = useState(getLastReadId);
  const unread = notifications.some((n) => isUnread(n, lastReadId));
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    function handleEscape(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  function handleToggle() {
    setOpen((o) => !o);
  }

  function markAllRead() {
    if (latestId !== null) {
      saveLastReadId(latestId);
      setLastReadId(latestId);
    }
    setOpen(false);
  }

  return (
    <div className="navbar-dropdown hdr-bell" ref={ref}>
      <button
        type="button"
        className={`hdr-icon-btn ${open ? 'is-active' : ''}`}
        onClick={handleToggle}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="Notifications"
        data-tip="Notifications"
      >
        <IconBell size={20} stroke={1.75} className="hdr-ico-bell" />
        {unread && <span className="notif-badge-dot" aria-hidden="true" />}
      </button>

      {open && (
        <div className="dropdown-panel notif-panel" role="menu">
          <div className="notif-panel-header">
            <span className="notif-panel-title">Notifications</span>
            {unread && (
              <button type="button" className="notif-mark-read" onClick={markAllRead}>
                <IconChecks size={15} stroke={2} aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          <div className="notif-list">
            {notifications.length === 0 ? (
              <div className="notif-empty">
                <span className="notif-empty-icon">🔕</span>
                <p>No notifications yet</p>
              </div>
            ) : (
              notifications.map((n) => {
                const isNew = isUnread(n, lastReadId);
                const itemClass = `notif-item${isNew ? ' notif-item--unread' : ''}`;
                const body = (
                  <>
                    <div className="notif-item-title">
                      {isNew && <span className="notif-item-dot" aria-label="Unread" />}
                      {n.title}
                    </div>
                    <div className="notif-item-message">{n.message}</div>
                    <div className="notif-item-date">{formatNotifDate(n.date)}</div>
                  </>
                );

                return n.link ? (
                  <Link
                    key={n.id}
                    to={n.link}
                    className={`${itemClass} notif-item-link`}
                    onClick={markAllRead}
                  >
                    {body}
                  </Link>
                ) : (
                  <div key={n.id} className={itemClass}>
                    {body}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
