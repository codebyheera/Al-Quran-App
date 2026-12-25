/**
 * components/Navbar.jsx — Sticky top navigation bar
 * The right-side icon cluster (search, theme, notifications, settings) lives
 * in HeaderActions, the menu on phones and tablets in MobileMenu.
 */

import { NavLink } from 'react-router-dom';
import { useCallback, useState, useRef, useEffect } from 'react';
import { IconBookmark, IconHeart, IconMoonStars, IconChevronDown, IconMailbox, IconSparkles, IconCategory, IconInfoCircle } from '@tabler/icons-react';
import { useBookmarks } from '../context/BookmarkContext';
import { useAudio } from '../context/AudioContext';
import HeaderActions from './HeaderActions';
import MobileMenu from './MobileMenu';
import '../styles/Navbar.css';

// "More" dropdown — consolidates the lower-priority links (Bookmarks,
// Support, Contact) out of the main inline row so the desktop nav doesn't
// feel crowded. Opens on click only, never on hover.
function MoreDropdown({ bookmarkCount }) {
  const [open, setOpen] = useState(false);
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

  return (
    <div className="navbar-dropdown navbar-more" ref={ref}>
      <button
        className={`navbar-link navbar-more-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen((o) => !o)}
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef(null);
  const [isHidden, setIsHidden] = useState(false);
  const lastScrollY = useRef(0);
  const playingResumeTimerRef = useRef(null);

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

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <nav className={`navbar ${isHidden ? 'navbar-hidden' : ''}`}>
        <div className="navbar-inner">
          {/* Logo */}
          <NavLink to="/" className="navbar-logo">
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
              ref={menuBtnRef}
              type="button"
              className="hamburger"
              onClick={() => setMenuOpen(true)}
              aria-label="Menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </nav>

      <MobileMenu open={menuOpen} onClose={closeMenu} returnFocusRef={menuBtnRef} />
    </>
  );
}