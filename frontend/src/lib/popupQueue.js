/**
 * lib/popupQueue.js — Shows the site's popups one at a time, never on arrival.
 *
 * Each popup says how long after arrival it may show (afterMs):
 *   support 1 minute, notifications 10 minutes, durood 20 minutes.
 * It shows at most once per visit, and never sooner than GAP_MS after another
 * popup was closed. A banner the visitor ignores for GAP_MS makes way for the
 * next popup; a dialog (modal) stays until it is closed.
 *
 * A visit is kept in sessionStorage, so page navigations and reloads don't
 * restart the clock. Coming back to the tab after AWAY_MS counts as a new visit:
 * phones keep tabs open for days, and a popup shouldn't greet them on return.
 *
 * With { everyMs } (support, 24 hours) a popup also waits that long after it was
 * last closed. That is kept in localStorage, so new tabs and visits respect it.
 */

import { useEffect, useState } from 'react';

const GAP_MS = 5 * 60 * 1000;
const AWAY_MS = 30 * 60 * 1000;
const TICK_MS = 2000;
const VISIT_KEY = 'popupVisit';
const LAST_KEY = 'popupLast:'; // + id: when a popup with everyMs was last up

// Lower number = asked first.
export const POPUP_PRIORITY = {
  support: 1,
  notifications: 2,
  durood: 3,
};

const waiting = new Map(); // id -> { setVisible, afterMs, everyMs, modal }
let activeId = null;
let activeSince = 0;
let timer = null;
let visit = null; // { start, seen, closedAt, shown: [ids] }

function saveVisit() {
  try { sessionStorage.setItem(VISIT_KEY, JSON.stringify(visit)); } catch {}
}

/** The current visit, or a new one after AWAY_MS without looking at the page. */
function touchVisit(now) {
  if (!visit) {
    try { visit = JSON.parse(sessionStorage.getItem(VISIT_KEY)); } catch {}
  }
  if (!visit || now - visit.seen >= AWAY_MS) {
    visit = { start: now, seen: now, closedAt: 0, shown: [] };
  }
  visit.seen = now;
  saveVisit();
}

function readLast(id) {
  try { return Number(localStorage.getItem(LAST_KEY + id)) || 0; } catch { return 0; }
}

function writeLast(id, now) {
  try { localStorage.setItem(LAST_KEY + id, String(now)); } catch {}
}

function isReady(id, now) {
  const { afterMs, everyMs } = waiting.get(id);
  if (id === activeId || visit.shown.includes(id)) return false;
  if (now < visit.start + afterMs) return false;
  return !everyMs || now >= readLast(id) + everyMs;
}

function tryShowNext() {
  // The clock only runs from when the visitor is actually looking at the page.
  if (document.visibilityState === 'hidden') return;

  const now = Date.now();
  touchVisit(now);

  if (activeId) {
    if (waiting.get(activeId)?.modal || now < activeSince + GAP_MS) return;
  } else if (now < visit.closedAt + GAP_MS) {
    return;
  }

  const [id] = [...waiting.keys()]
    .filter((key) => isReady(key, now))
    .sort((a, b) => (POPUP_PRIORITY[a] ?? 99) - (POPUP_PRIORITY[b] ?? 99));
  if (!id) return;

  if (activeId) waiting.get(activeId)?.setVisible(false); // ignored banner makes way
  activeId = id;
  activeSince = now;
  visit.shown.push(id);
  saveVisit();
  if (waiting.get(id).everyMs) writeLast(id, now); // in case the page is left while it's open
  waiting.get(id).setVisible(true);
}

function release(id, everyMs) {
  if (activeId !== id) return;
  const now = Date.now();
  activeId = null;
  visit.closedAt = now;
  saveVisit();
  if (everyMs) writeLast(id, now);
}

/**
 * usePopupTurn(id, wanted, { afterMs, everyMs, modal }) → [visible, done]
 * `wanted`: whether this popup still has a reason to show.
 * `afterMs`: earliest time after arrival to show.
 * `everyMs` (optional): don't show again until this long after it was closed.
 * `modal` (optional): covers the page, so nothing may take its place.
 * Call `done()` when the visitor closes or acts on it.
 */
export function usePopupTurn(id, wanted, { afterMs, everyMs, modal }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!wanted) return undefined;
    waiting.set(id, { setVisible, afterMs, everyMs, modal });
    // Only the timer shows popups: shown right here, one that is already due would
    // be closed again by StrictMode's second mount and count as seen
    if (!timer) timer = setInterval(tryShowNext, TICK_MS);
    return () => {
      waiting.delete(id);
      release(id, everyMs); // unmounted or no longer wanted while showing
      setVisible(false);
    };
  }, [id, wanted, afterMs, everyMs, modal]);

  function done() {
    setVisible(false);
    release(id, everyMs);
  }

  return [visible && wanted, done];
}
