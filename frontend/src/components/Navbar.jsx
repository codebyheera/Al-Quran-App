/**
 * components/Navbar.jsx — Sticky top navigation bar
 * Includes rich slide-in sidebar for mobile; the right-side icon cluster
 * (search, theme, notifications, settings) lives in HeaderActions.
 */

import { NavLink } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';
import { IconX, IconHome, IconBook, IconBook2, IconRosette, IconBookmark, IconWriting, IconHeart, IconClock, IconMoonStars, IconChevronDown, IconMailbox, IconUserCircle, IconChevronRight, IconSparkles, IconCategory, IconInfoCircle, IconMessageQuestion } from '@tabler/icons-react';
import { useBookmarks } from '../context/BookmarkContext';
import { useAudio } from '../context/AudioContext';
import { useAuth } from '../context/AuthContext';
import HeaderActions from './HeaderActions';
import { Avatar } from './AccountMenu';
import '../styles/Navbar.css';

// "More" dropdown — consolidates the lower-priority links (Bookmarks,
// Support, Contact) out of the main inline row so the desktop nav doesn't
// feel crowded. With a mouse it opens on hover (and closes a moment after
// the pointer leaves); on touch screens it opens on tap.
const canHover = () => typeof window !== 'undefined'
  && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

function MoreDropdown({ bookmarkCount }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const closeTimer = useRef(null);
  const openedByHover = useRef(false);

  const onEnter = () => {
    if (!canHover()) return;
    clearTimeout(closeTimer.current);
    if (!open) openedByHover.current = true;
    setOpen(true);
  };
  const onLeave = () => {
    if (!canHover()) return;
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 200);
  };
  // A click right after hover opened it keeps it open instead of closing it
  const onTriggerClick = () => {
    if (openedByHover.current && open) { openedByHover.current = false; return; }
    openedByHover.current = false;
    setOpen((o) => !o);
  };
  useEffect(() => () => clearTimeout(closeTimer.current), []);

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

  return (
    <div className="navbar-dropdown navbar-more" ref={ref} onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <button
        className={`navbar-link navbar-more-trigger ${open ? 'open' : ''}`}
        onClick={onTriggerClick}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        More
        <IconChevronDown size={15} stroke={2} className="navbar-more-chevron" />
      </button>

      {open && (
        <div className="dropdown-panel navbar-more-panel" role="menu">
          <NavLink to="/bookmarks" className="dropdown-option" role="menuitem" onClick={() => setOpen(false)}>
            <span className="dropdown-option-info">
              <IconBookmark size={16} stroke={2} />
              <span className="dropdown-option-name">Bookmarks</span>
            </span>
            {bookmarkCount > 0 && <span className="nav-badge">{bookmarkCount}</span>}
          </NavLink>
          <NavLink to="/durood-sharif" className="dropdown-option" role="menuitem" onClick={() => setOpen(false)}>
            <span className="dropdown-option-info">
              <IconMoonStars size={16} stroke={2} />
              <span className="dropdown-option-name">Durood Sharif</span>
            </span>
          </NavLink>
          <NavLink to="/verse-of-the-day" className="dropdown-option" role="menuitem" onClick={() => setOpen(false)}>
            <span className="dropdown-option-info">
              <IconSparkles size={16} stroke={2} />
              <span className="dropdown-option-name">Verse of the Day</span>
            </span>
          </NavLink>
          <NavLink to="/quran-verses" className="dropdown-option" role="menuitem" onClick={() => setOpen(false)}>
            <span className="dropdown-option-info">
              <IconCategory size={16} stroke={2} />
              <span className="dropdown-option-name">Verses by Topic</span>
            </span>
          </NavLink>
          <NavLink to="/support" className="dropdown-option" role="menuitem" onClick={() => setOpen(false)}>
            <span className="dropdown-option-info">
              <IconHeart size={16} stroke={2} />
              <span className="dropdown-option-name">Support</span>
            </span>
          </NavLink>
          <NavLink to="/about" className="dropdown-option" role="menuitem" onClick={() => setOpen(false)}>
            <span className="dropdown-option-info">
              <IconInfoCircle size={16} stroke={2} />
              <span className="dropdown-option-name">About</span>
            </span>
          </NavLink>
          <NavLink to="/contact" className="dropdown-option" role="menuitem" onClick={() => setOpen(false)}>
            <span className="dropdown-option-info">
              <IconMailbox size={16} stroke={2} />
              <span className="dropdown-option-name">Contact</span>
            </span>
          </NavLink>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { bookmarks } = useBookmarks();
  const { isPlaying } = useAudio();
  const { user, profile, avatarSrc, status: authStatus, openLogin } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const lastScrollY = useRef(0);
  const playingResumeTimerRef = useRef(null);

  // Lock body scroll when sidebar is open
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [sidebarOpen]);

  // Handle header hiding when playing
  useEffect(() => {
    if (!isPlaying) {
      // In "combine" mode (Arabic + translation audio back-to-back), the
      // <audio> element briefly fires a native 'pause' event while the next
      // track's src is being swapped in, so `isPlaying` flickers false then
      // true again a moment later even though playback never really
      // stopped. Reacting to that instantly made the header pop back in
      // and vanish again right away. Wait a beat before actually revealing
      // it — if playback resumes within that window (the normal
      // track-switch case), the reveal is cancelled and the header just
      // stays hidden the whole time.
      playingResumeTimerRef.current = setTimeout(() => setIsHidden(false), 350);
      return () => clearTimeout(playingResumeTimerRef.current);
    }

    if (playingResumeTimerRef.current) {
      clearTimeout(playingResumeTimerRef.current);
      playingResumeTimerRef.current = null;
    }

    // Wrap layout read in rAF to avoid forced reflow
    requestAnimationFrame(() => {
      if (window.scrollY >= 10) {
        setIsHidden(true);
      }
    });
  }, [isPlaying]);

  useEffect(() => {
    const handleScroll = () => {
      // Batch layout read + write inside rAF to prevent forced reflow
      requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;

        if (currentScrollY < 10) {
          setIsHidden(false);
        } else if (currentScrollY < lastScrollY.current) {
          setIsHidden(false);
        } else if (currentScrollY > lastScrollY.current && isPlaying) {
          setIsHidden(true);
        }

        lastScrollY.current = currentScrollY;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isPlaying]);

  function closeSidebar() { setSidebarOpen(false); }

  return (
    <>
      <nav className={`navbar ${isHidden ? 'navbar-hidden' : ''}`}>
        <div className="navbar-inner">
          {/* Logo */}
          <NavLink to="/" className="navbar-logo" onClick={closeSidebar}>
            <span className="navbar-logo-icon">☪</span>
            <span className="navbar-logo-text">Al-<span>Quran</span> Hub</span>
          </NavLink>

          {/* Nav links (desktop) — priority-ordered; lower-priority links
              (Bookmarks/Support/Contact) live in the "More" dropdown instead
              of the inline row, so this doesn't feel crowded. */}
          <div className="navbar-links">
            <NavLink to="/" end className={({ isActive }) => 'navbar-link' + (isActive ? ' active' : '')}>Home</NavLink>
            <NavLink to="/surah" className={({ isActive }) => 'navbar-link' + (isActive ? ' active' : '')}>Surahs</NavLink>
            <NavLink to="/juz" className={({ isActive }) => 'navbar-link' + (isActive ? ' active' : '')}>Juz</NavLink>
            <NavLink to="/islamic-ai-chatbot" className={({ isActive }) => 'navbar-link' + (isActive ? ' active' : '')}>Ask Noor</NavLink>
            <NavLink to="/tasbih" className={({ isActive }) => 'navbar-link' + (isActive ? ' active' : '')}>Tasbih</NavLink>
            <NavLink to="/prayer-times" className={({ isActive }) => 'navbar-link' + (isActive ? ' active' : '')}>Prayer Times</NavLink>
            <NavLink to="/blog" className={({ isActive }) => 'navbar-link' + (isActive ? ' active' : '')}>Blog</NavLink>
            <MoreDropdown bookmarkCount={bookmarks.length} />
          </div>

          {/* Right actions */}
          <div className="navbar-actions">
            {/* Search · Theme · Bell (when unread) · Settings */}
            <HeaderActions />

            {/* Hamburger (mobile only) */}
            <button
              type="button"
              className={`hamburger ${sidebarOpen ? 'open' : ''}`}
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Menu"
              aria-expanded={sidebarOpen}
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </nav>

      {/* ── Mobile Sidebar ── */}
      {/* Backdrop */}
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'visible' : ''}`}
        onClick={closeSidebar}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          opacity: sidebarOpen ? 1 : 0,
          pointerEvents: sidebarOpen ? 'auto' : 'none',
          zIndex: 200
        }}
      />

      {/* Sidebar panel */}
      <aside
        className={`sidebar ${sidebarOpen ? 'open' : ''}`}
        aria-label="Mobile navigation"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
          zIndex: 300
        }}
      >

        {/* Sidebar Header */}
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <span className="sidebar-logo-icon">☪</span>
            <span className="sidebar-logo-text">Al-<span>Quran</span> Hub</span>
          </div>
          <button className="sidebar-close-btn" onClick={closeSidebar} aria-label="Close menu">
            <IconX size={24} />
          </button>
        </div>

        {/* Account (phones — the header button is hidden there) */}
        {user ? (
          <NavLink to="/profile" className="sidebar-account" onClick={closeSidebar}>
            <Avatar src={avatarSrc} name={profile?.name} email={user.email} size={40} />
            <span className="sidebar-account-text">
              <span className="sidebar-account-title">{profile?.name || 'My Profile'}</span>
              <span className="sidebar-account-sub">View profile</span>
            </span>
            <IconChevronRight size={18} stroke={2} className="sidebar-account-chevron" aria-hidden="true" />
          </NavLink>
        ) : (
          <button
            type="button"
            className="sidebar-account"
            onClick={() => { closeSidebar(); openLogin(); }}
            disabled={authStatus === 'loading'}
          >
            <span className="sidebar-account-icon"><IconUserCircle size={24} stroke={1.75} /></span>
            <span className="sidebar-account-text">
              <span className="sidebar-account-title">Login</span>
              <span className="sidebar-account-sub">Sync bookmarks &amp; progress across devices</span>
            </span>
            <IconChevronRight size={18} stroke={2} className="sidebar-account-chevron" aria-hidden="true" />
          </button>
        )}

        {/* Stats Row */}
        <div className="sidebar-stats-boxes">
          <div className="stat-box">
            <span className="stat-num">114</span>
            <span className="stat-label">SURAHS</span>
          </div>
          <div className="stat-box">
            <span className="stat-num">30</span>
            <span className="stat-label">JUZ</span>
          </div>
          <div className="stat-box">
            <span className="stat-num">6,236</span>
            <span className="stat-label">AYAHS</span>
          </div>
        </div>

        {/* Navigation Section */}
        <div className="sidebar-nav-label">NAVIGATION</div>

        <nav className="sidebar-nav-links">
          <NavLink to="/" end className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconHome className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Home</span>
          </NavLink>

          <NavLink to="/surah" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconBook className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Surahs</span>
          </NavLink>

          <NavLink to="/juz" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconBook2 className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Juz</span>
          </NavLink>

          <NavLink to="/islamic-ai-chatbot" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconMessageQuestion className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Ask Noor (AI)</span>
          </NavLink>

          <NavLink to="/tasbih" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconRosette className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Tasbih Counter</span>
          </NavLink>

          <NavLink to="/prayer-times" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconClock className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Prayer Times</span>
          </NavLink>

          <NavLink to="/durood-sharif" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconMoonStars className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Durood Sharif</span>
          </NavLink>

          <NavLink to="/verse-of-the-day" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconSparkles className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Verse of the Day</span>
          </NavLink>

          <NavLink to="/quran-verses" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconCategory className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Verses by Topic</span>
          </NavLink>

          <NavLink to="/bookmarks" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconBookmark className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Bookmarks</span>
            {bookmarks.length > 0 && <span className="nav-badge">{bookmarks.length}</span>}
          </NavLink>

          <NavLink to="/blog" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconWriting className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">Blog</span>
          </NavLink>

          <NavLink to="/about" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconInfoCircle className="nav-icon" size={20} stroke={2} />
            <span className="nav-text">About</span>
          </NavLink>

          <NavLink to="/support" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <IconHeart className="nav-icon text-accent" size={20} stroke={2} />
            <span className="nav-text text-accent">Support Us</span>
          </NavLink>
        </nav>

        {/* Footer */}
        <div className="sidebar-bottom-footer">
          <div className="footer-line1">Free · Non-Profit · No Ads</div>
          <div className="footer-line2">alquranhub.org</div>
        </div>

      </aside>
    </>
  );
}