/**
 * lib/popupQueue.js — Shows the site's popups one at a time, never on arrival.
 *
 * The support popup runs on its own clock: 1 minute in, then again 10 minutes
 * after each time it is closed. Everything else waits FIRST_DELAY_MS from arrival, or GAP_MS after the last popup was closed. When
 * more than one is ready, the highest priority goes first. Timing is kept in
 * sessionStorage so page navigations and reloads don't restart the clock.
 *
 * A popup asks for an earlier first slot with { afterMs } (the daily dua at 20s).
 * That only applies while no popup has shown yet this session; after that it
 * waits the normal GAP_MS like everyone else.
 *
 * With { afterMs, everyMs } (support) it ignores the shared delays and comes back
 * everyMs after it was closed. A banner left open doesn't hold it up: the banner
 * steps aside and returns later.
 */

import { useEffect, useState } from 'react';

const FIRST_DELAY_MS = 5 * 60 * 1000;
const GAP_MS = 5 * 60 * 1000;
const TICK_MS = 2000;
const NEXT_AT_KEY = 'popupQueueNextAt';
const START_KEY = 'popupQueueStart';     // session start (ms)
const SHOWN_KEY = 'popupQueueAnyShown';  // '1' once any popup has shown this session

// Lower number = asked first.
export const POPUP_PRIORITY = {
  support: 1,
  notifications: 2,
  durood: 3,
  dua: 4,
};

const CLOSED_KEY = 'popupQueueClosed:';   // + id: last time a repeating popup was up

const waiting = new Map(); // id -> { setVisible, afterMs, everyMs }
let activeId = null;
let timer = null;

function readNextAt() {
  try {
    const saved = Number(sessionStorage.getItem(NEXT_AT_KEY));
    if (saved) return saved;
    const first = Date.now() + FIRST_DELAY_MS;
    sessionStorage.setItem(NEXT_AT_KEY, String(first));
    return first;
  } catch {
    return Date.now() + FIRST_DELAY_MS;
  }
}

function writeNextAt(value) {
  try { sessionStorage.setItem(NEXT_AT_KEY, String(value)); } catch {}
}

function ssGet(key) { try { return sessionStorage.getItem(key); } catch { return null; } }
function ssSet(key, v) { try { sessionStorage.setItem(key, v); } catch {} }

function sessionStart() {
  const saved = Number(ssGet(START_KEY));
  if (saved) return saved;
  const now = Date.now();
  ssSet(START_KEY, String(now));
  return now;
}

function isReady(id, { afterMs, everyMs }, now) {
  if (everyMs) {
    const closedAt = Number(ssGet(CLOSED_KEY + id));
    return now >= (closedAt ? closedAt + everyMs : sessionStart() + afterMs);
  }
  if (now >= readNextAt()) return true;
  // Early slot: only before anything else has shown this session
  return afterMs != null && ssGet(SHOWN_KEY) !== '1' && now >= sessionStart() + afterMs;
}

function tryShowNext() {
  if (waiting.size === 0) return;
  // Only offer a turn while the visitor is actually looking at the page.
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

  const now = Date.now();
  const [id] = [...waiting.keys()]
    .filter((key) => key !== activeId && isReady(key, waiting.get(key), now))
    .sort((a, b) => (POPUP_PRIORITY[a] ?? 99) - (POPUP_PRIORITY[b] ?? 99));
  if (!id) return;
  if (activeId) {
    // Only a repeating popup may take the place of one that is showing
    if (!waiting.get(id).everyMs) return;
    waiting.get(activeId)?.setVisible(false);
  }
  activeId = id;
  if (waiting.get(id).everyMs) ssSet(CLOSED_KEY + id, String(now)); // in case of a reload while open
  ssSet(SHOWN_KEY, '1');
  waiting.get(id).setVisible(true);
}

function ensureTimer() {
  if (timer || typeof window === 'undefined') return;
  sessionStart(); // starts the clock on first load
  readNextAt();
  timer = setInterval(tryShowNext, TICK_MS);
}

function release(id) {
  if (activeId !== id) return;
  activeId = null;
  writeNextAt(Date.now() + GAP_MS);
  if (ssGet(CLOSED_KEY + id)) ssSet(CLOSED_KEY + id, String(Date.now()));
}

/**
 * usePopupTurn(id, wanted, { afterMs, everyMs }) → [visible, done]
 * `wanted`: whether this popup still has a reason to show.
 * `afterMs` (optional): earliest time after session start to show, instead
 * of the default FIRST_DELAY_MS.
 * `everyMs` (optional, needs afterMs): show again this long after `done()`.
 * Call `done()` when the visitor closes or acts on it.
 */
export function usePopupTurn(id, wanted, { afterMs, everyMs } = {}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!wanted) return;
    waiting.set(id, { setVisible, afterMs, everyMs });
    ensureTimer();
    tryShowNext();
    return () => {
      waiting.delete(id);
      // Unmounted (or no longer wanted) while showing — free the slot.
      if (activeId === id) release(id);
      setVisible(false);
    };
  }, [id, wanted, afterMs, everyMs]);

  function done() {
    setVisible(false);
    if (!everyMs) waiting.delete(id);
    release(id);
  }

  return [visible && wanted, done];
}
