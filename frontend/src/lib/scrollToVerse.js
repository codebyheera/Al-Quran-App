/**
 * lib/scrollToVerse.js — Scroll a verse card into view, accurately.
 *
 * Off-screen verse cards use `content-visibility: auto` (global.css), so the
 * browser only estimates their height until they are shown. A long jump
 * (e.g. Al-Baqara verse 250) would then stop in the wrong place. So, just for
 * the jump, every verse is rendered at its real size; once the scroll ends the
 * optimisation comes back (the browser keeps the measured heights).
 */

const CLASS = 'verses-rendered';
let restoreTimer = null;

export function scrollToVerse(el, { behavior = 'smooth' } = {}) {
  if (!el) return;
  // The next ayah of a recitation is on screen or just below it, where verses
  // are already at their real height: no need to lay out the whole Surah.
  if (Math.abs(el.getBoundingClientRect().top) < window.innerHeight) {
    el.scrollIntoView({ behavior, block: 'start' });
    return;
  }
  const root = document.documentElement;
  root.classList.add(CLASS);
  void el.getBoundingClientRect(); // lay out all verses at their real height first
  el.scrollIntoView({ behavior, block: 'start' });

  window.clearTimeout(restoreTimer);
  const restore = () => {
    window.clearTimeout(restoreTimer);
    window.removeEventListener('scrollend', restore);
    // Two frames: the browser notes the real heights while drawing one, and an
    // instant jump can end before that.
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove(CLASS)));
  };
  if ('onscrollend' in window) window.addEventListener('scrollend', restore, { once: true });
  // Fallback (and safety net if the page didn't need to scroll at all)
  restoreTimer = window.setTimeout(restore, 1500);
}

const HOLD_MS = 2500;
const USER_INPUT = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

/**
 * For a page that opens at one of its verses: goes straight there and keeps it
 * there while fonts and images above it are still arriving, until the visitor
 * takes over.
 */
export function openAtVerse(el) {
  if (!el) return;
  scrollToVerse(el, { behavior: 'instant' });
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const timer = window.setInterval(() => {
    if (!el.isConnected) stop();
    else if (Math.abs(el.getBoundingClientRect().top - margin) > 2) {
      el.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }, 100);
  const end = window.setTimeout(stop, HOLD_MS);
  function stop() {
    window.clearInterval(timer);
    window.clearTimeout(end);
    USER_INPUT.forEach((name) => window.removeEventListener(name, stop));
  }
  USER_INPUT.forEach((name) => window.addEventListener(name, stop, { passive: true }));
}

const GOLD_MS = 2200; // .verse-card--jump in VerseCard.css

/** Turns the border of the verse that was jumped to gold for a moment. */
export function markVerse(el) {
  if (!el) return;
  el.classList.remove('verse-card--jump');
  void el.offsetWidth; // start again if the same verse is picked twice
  el.classList.add('verse-card--jump');
  window.setTimeout(() => el.classList.remove('verse-card--jump'), GOLD_MS);
}
