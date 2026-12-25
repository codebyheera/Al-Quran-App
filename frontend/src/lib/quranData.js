/**
 * lib/quranData.js — where the Surah and Juz pages get their verses, fastest first:
 *   1. memory:   anything opened or prefetched this visit
 *   2. the page: a prerendered Surah/Juz page carries its own data (scripts/prerender.js)
 *   3. static:   /quran-data/… files that ship with the site (scripts/quran-data-plugin.js)
 *   4. the API:  only when the static file can't be had
 *
 * One copy serves every reciter: the audio links are worked out from the ayah
 * number (lib/reciterAudio.js), so changing reciter never loads anything.
 */

import { useCallback, useEffect, useState } from 'react';
import { expandQuran, isPacked, packQuran } from './quranFormat';

/* global __QURAN_DATA__ */
const STATIC_BASE = __QURAN_DATA__; // set by the plugin
const API_BASE = import.meta.env.VITE_API_URL ?? '';

const KEEP = 10;           // Surahs/Juz held in memory
const memory = new Map();  // 'surah-18' → data, oldest first
const loads = new Map();   // 'surah-18' → Promise, while downloading

const keyOf = (kind, number) => `${kind}-${number}`;

function remember(key, data) {
  memory.delete(key);
  memory.set(key, data);
  if (memory.size > KEEP) memory.delete(memory.keys().next().value);
  return data;
}

/* ── Data inside a prerendered page ─────────────────────────────── */

// window.__PRELOADED_QURAN__ while prerendering, #preloaded-quran in the browser.
function readEmbedded(kind, number) {
  if (typeof window === 'undefined') return null;
  if (window.__PRELOADED_QURAN__) {
    return isPacked(window.__PRELOADED_QURAN__, kind, number) ? expandQuran(window.__PRELOADED_QURAN__) : null;
  }
  const el = document.getElementById?.('preloaded-quran');
  if (!el || el.dataset.key !== keyOf(kind, number)) return null;
  try {
    const packed = JSON.parse(el.textContent);
    return isPacked(packed, kind, number) ? expandQuran(packed) : null;
  } catch (err) {
    console.error('Could not read the data in this page:', err);
    return null;
  }
}

/** The data if it is already here (memory or this page), else null. */
export function getQuran(kind, number) {
  const key = keyOf(kind, number);
  if (memory.has(key)) return memory.get(key);
  const embedded = readEmbedded(kind, number);
  return embedded && remember(key, { ...embedded, fromPage: true });
}

/* ── Loading ────────────────────────────────────────────────────── */

// A stalled mobile connection never fails by itself, it just goes quiet. So a
// download is given up when nothing at all arrives for `quietMs`, while a slow
// one that keeps moving is left to finish.
async function getJson(url, quietMs, priority) {
  const controller = new AbortController();
  let timer;
  const alive = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), quietMs);
  };
  alive();
  try {
    const res = await fetch(url, { signal: controller.signal, priority });
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    if (!res.body?.getReader) return await res.json();
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    for (;;) {
      alive();
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()); // throws on an HTML error page
  } finally {
    clearTimeout(timer);
  }
}

async function fromStatic(kind, number, quietMs, priority) {
  const packed = await getJson(`${STATIC_BASE}/${kind}-${number}.json`, quietMs, priority);
  if (!isPacked(packed, kind, number)) throw new Error(`Unexpected ${kind} ${number} file`);
  return expandQuran(packed);
}

async function fromApi(kind, number, quietMs) {
  const data = await getJson(`${API_BASE}/api/${kind}/${number}?reciter=alafasy`, quietMs);
  const packed = packQuran(kind, number, data);
  if (!isPacked(packed, kind, number)) throw new Error(`Unexpected ${kind} ${number} answer`);
  return expandQuran(packed);
}

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function fetchQuran(kind, number, priority) {
  try {
    return await fromStatic(kind, number, 6000, priority);
  } catch { /* try the other server */ }
  try {
    return await fromApi(kind, number, 10000);
  } catch { /* once more from our own files */ }
  await wait(600);
  return fromStatic(kind, number, 10000, priority);
}

/** The data, downloading it if needed. Asking twice downloads once. */
export function loadQuran(kind, number, { priority = 'high' } = {}) {
  const ready = getQuran(kind, number);
  if (ready) return Promise.resolve(ready);
  const key = keyOf(kind, number);
  if (!loads.has(key)) {
    loads.set(key, fetchQuran(kind, number, priority)
      .then((data) => remember(key, data))
      .finally(() => loads.delete(key)));
  }
  return loads.get(key);
}

/** Data Saver is on, or the connection is 2G: load only what was asked for. */
export function savesData() {
  const { saveData, effectiveType = '' } = navigator.connection || {};
  return !!saveData || effectiveType.includes('2g');
}

/** Downloads a Surah or Juz the visitor is likely to open next. Never throws. */
export function prefetchQuran(kind, number) {
  loadQuran(kind, number, { priority: 'low' }).catch(() => {});
}

/* ── For the pages ──────────────────────────────────────────────── */

/**
 * The Surah or Juz a page shows. The page is keyed by it, so `kind` and
 * `number` never change while it is open.
 *
 * @returns {{ data: object|null, error: boolean, retry: Function }}
 *   data is null only while it downloads; a page that failed for lack of a
 *   connection loads by itself when the connection is back.
 */
export function useQuran(kind, number) {
  const [data, setData] = useState(() => getQuran(kind, number));
  const [error, setError] = useState(false);
  const missing = !data;

  useEffect(() => {
    if (!missing || error) return undefined;
    let open = true;
    loadQuran(kind, number).then(
      (loaded) => { if (open) setData(loaded); },
      (err) => {
        if (!open) return;
        console.error(`Failed to load ${kind} ${number}:`, err);
        setError(true);
      },
    );
    return () => { open = false; };
  }, [kind, number, missing, error]);

  const retry = useCallback(() => setError(false), []);

  useEffect(() => {
    if (!error) return undefined;
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [error, retry]);

  return { data, error, retry };
}
