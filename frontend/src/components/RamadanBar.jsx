/**
 * RamadanBar.jsx: thin bar above the header before and during Ramadan, linking
 * to /support. It scrolls away with the page; only the header sticks.
 *
 * Shows from SHOW_DAYS before the expected first fast until Ramadan ends. The
 * × hides it until the next page load; the second × hides it for 24 hours.
 * index.html reads CLOSED_KEY before first paint, so the prerendered bar
 * doesn't flash during those 24 hours.
 */

import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { IconArrowRight, IconX } from '@tabler/icons-react';
import { RAMADAN_STARTS } from '../data/ramadan';
import './RamadanBar.css';

const SHOW_DAYS = 60;
const DAY_MS = 86_400_000;
const CLOSED_KEY = 'ramadanBarClosedUntil'; // also in index.html
const COUNT_KEY = 'ramadanBarCloses';
const CLOSES_TO_PAUSE = 2;
// The support page itself, and the chat page, which fills the screen exactly
const HIDDEN_ON = ['/support', '/islamic-ai-chatbot'];

/** Days to the first fast in Pakistan: 0 or less during Ramadan, null out of season. */
function daysToRamadan() {
  for (const { y, m, d } of RAMADAN_STARTS) {
    const days = Math.ceil((Date.UTC(y, m - 1, d, -5) - Date.now()) / DAY_MS);
    if (days > -30) return days <= SHOW_DAYS ? days : null;
  }
  return null;
}

function isClosed() {
  try { return Number(localStorage.getItem(CLOSED_KEY)) > Date.now(); } catch { return false; }
}

function track(event) {
  try { window.gtag?.('event', event); } catch { /* analytics is optional */ }
}

export default function RamadanBar() {
  const [closed, setClosed] = useState(isClosed);
  const { pathname } = useLocation();
  const days = daysToRamadan();

  if (closed || days === null || HIDDEN_ON.includes(pathname.replace(/\/$/, ''))) return null;

  function close() {
    try {
      const closes = (Number(localStorage.getItem(COUNT_KEY)) || 0) + 1;
      if (closes >= CLOSES_TO_PAUSE) {
        localStorage.setItem(CLOSED_KEY, String(Date.now() + DAY_MS));
        localStorage.removeItem(COUNT_KEY);
      } else {
        localStorage.setItem(COUNT_KEY, String(closes));
      }
    } catch { /* private mode */ }
    setClosed(true);
    track('ramadan_bar_close');
  }

  // The prerendered HTML is only rebuilt on deploy, so it carries no day count
  let lead = 'Ramadan is near.';
  if (!import.meta.env.SSR) {
    if (days <= 0) lead = 'Ramadan Mubarak.';
    else if (days === 1) lead = 'Ramadan may begin tomorrow.';
    else lead = `About ${days} days to Ramadan.`;
  }

  return (
    <aside className="ramadan-bar" aria-label="Ramadan message" data-nosnippet>
      <Link to="/support" onClick={() => track('ramadan_bar_click')}>
        <span className="ramadan-bar__inner">
          <span>
            <strong>{lead}</strong>{' '}
            <span className="ramadan-bar__wide">The Quran here is free, with no ads. </span>
            Even a small amount helps<span className="ramadan-bar__more"> us keep this site running</span>.
          </span>
          {/* Looks like a button; the whole bar is the link */}
          <span className="ramadan-bar__cta">
            <span>Support<span className="ramadan-bar__more"> now</span></span>
            <IconArrowRight size={16} stroke={2.2} aria-hidden="true" />
          </span>
        </span>
      </Link>
      <button type="button" onClick={close} aria-label="Close this message">
        <IconX size={18} stroke={2} aria-hidden="true" />
      </button>
    </aside>
  );
}
