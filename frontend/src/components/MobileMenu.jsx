/**
 * components/MobileMenu.jsx — The menu behind the header's ☰ button (phones and
 * tablets): every page of the site on one screen. The reading pages are star
 * cards, then a card asking for support, then the pages about the site.
 *
 * The cards share the height that is left, so the whole menu fits without
 * scrolling and without a gap (MobileMenu.css).
 */

import { useEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  IconBook, IconBook2, IconBookmark, IconCategory, IconChevronRight, IconClock, IconHeart, IconHome,
  IconMessageQuestion, IconMoonStars, IconRosette, IconSearch, IconSparkles,
  IconUser, IconWriting, IconX,
} from '@tabler/icons-react';
import { useAuth } from '../context/AuthContext';
import { useBookmarks } from '../context/BookmarkContext';
import { trackDonation } from '../data/donation';
import { Avatar } from './AccountMenu';
import './MobileMenu.css';

// 12 pages: 3 columns of 4 upright, 6 columns of 2 on a phone held sideways.
// Another page needs a new row, so check the smallest phones after adding one.
const PAGES = [
  { to: '/', label: 'Home', Icon: IconHome },
  { to: '/surah', label: 'Surahs', Icon: IconBook },
  { to: '/juz', label: 'Juz', Icon: IconBook2 },
  { to: '/search', label: 'Search', Icon: IconSearch },
  { to: '/bookmarks', label: 'Bookmarks', Icon: IconBookmark },
  { to: '/verse-of-the-day', label: 'Verse of the Day', Icon: IconSparkles },
  { to: '/quran-verses', label: 'Verses by Topic', Icon: IconCategory },
  { to: '/prayer-times', label: 'Prayer Times', Icon: IconClock },
  { to: '/tasbih', label: 'Tasbih', Icon: IconRosette },
  { to: '/durood-sharif', label: 'Durood Sharif', Icon: IconMoonStars },
  { to: '/islamic-ai-chatbot', label: 'Ask Noor', Icon: IconMessageQuestion },
  { to: '/blog', label: 'Blog', Icon: IconWriting },
];

const SITE_PAGES = [
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy-policy', label: 'Privacy' },
  { to: '/terms-and-conditions', label: 'Terms' },
];

/**
 * @param {boolean}  props.open
 * @param {Function} props.onClose
 * @param {object}   props.returnFocusRef  The ☰ button
 */
export default function MobileMenu({ open, onClose, returnFocusRef }) {
  const { bookmarks } = useBookmarks();
  const { user, profile, avatarSrc, status, openLogin } = useAuth();
  const panelRef = useRef(null);

  // Page behind stays still; the keyboard starts in the menu and goes back to ☰.
  useEffect(() => {
    if (!open) return undefined;
    const returnTo = returnFocusRef.current;
    const { body } = document;
    const before = body.style.overflow;
    body.style.overflow = 'hidden';
    panelRef.current.focus({ preventScroll: true });
    // A tablet turned sideways gets the full header instead
    const wide = window.matchMedia('(min-width: 1024px)');
    wide.addEventListener('change', onClose);
    return () => {
      wide.removeEventListener('change', onClose);
      body.style.overflow = before;
      returnTo?.focus({ preventScroll: true });
    };
  }, [open, onClose, returnFocusRef]);

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = [...panelRef.current.querySelectorAll('a, button:not([disabled])')];
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <div className={`menu-root${open ? ' is-open' : ''}`}>
      <div className="menu-overlay" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        id="mobile-menu"
        className="menu-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <div className="menu-head">
          <NavLink to="/" className="navbar-logo" onClick={onClose}>
            <span className="navbar-logo-icon">☪</span>
            <span className="navbar-logo-text">Al-<span>Quran</span> Hub</span>
          </NavLink>
          <button type="button" className="menu-close" onClick={onClose} aria-label="Close menu">
            <IconX size={22} stroke={2} />
          </button>
        </div>

        {user ? (
          <NavLink
            to="/profile"
            className={({ isActive }) => `star-card star-row menu-account${isActive ? ' is-active' : ''}`}
            onClick={onClose}
          >
            <Avatar src={avatarSrc} name={profile?.name} email={user.email} size={36} />
            <span className="menu-account-text">
              <span className="star-card__title">{profile?.name || 'My Profile'}</span>
              <span className="star-card__sub">View profile</span>
            </span>
            <IconChevronRight size={18} stroke={2} className="menu-account-arrow" aria-hidden="true" />
          </NavLink>
        ) : (
          <button
            type="button"
            className="star-card star-row menu-account"
            onClick={() => { onClose(); openLogin(); }}
            disabled={status === 'loading'}
          >
            <span className="star star--icon star--sm"><IconUser stroke={1.8} /></span>
            <span className="menu-account-text">
              <span className="star-card__title">Login</span>
              <span className="star-card__sub">Sync across your devices</span>
            </span>
            <IconChevronRight size={18} stroke={2} className="menu-account-arrow" aria-hidden="true" />
          </button>
        )}

        <nav className="menu-grid" aria-label="Pages">
          {PAGES.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `star-card menu-tile${isActive ? ' is-active' : ''}`}
              onClick={onClose}
              aria-label={to === '/bookmarks' && bookmarks.length ? `${label}, ${bookmarks.length} saved` : undefined}
            >
              <span className="star star--icon"><Icon stroke={1.8} aria-hidden="true" /></span>
              <span className="menu-tile-label">{label}</span>
              {to === '/bookmarks' && bookmarks.length > 0 && (
                <span className="nav-badge menu-tile-count">{bookmarks.length > 99 ? '99+' : bookmarks.length}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="star-card menu-support">
          <span className="star star--icon star--sm"><IconHeart stroke={1.8} aria-hidden="true" /></span>
          <div className="menu-support-text">
            <p className="star-card__title">Support Al-Quran Hub</p>
            <p className="star-card__sub">The Quran here is free, with no ads. Even a small amount helps.</p>
          </div>
          <Link
            to="/support"
            className="btn btn-primary"
            onClick={() => { trackDonation('menu_support_click'); onClose(); }}
          >
            <span>Support<span className="menu-support-now"> now</span></span>
          </Link>
        </div>

        <nav className="menu-site" aria-label="About the site">
          {SITE_PAGES.map(({ to, label }) => (
            <NavLink key={to} to={to} onClick={onClose}>{label}</NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
