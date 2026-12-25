/**
 * hooks/useTranslationFontSize.js — Shared translation text size.
 *
 * One preference for every translation, English and Urdu alike: the
 * "Translation" stepper on Surah/Juz pages and Settings → Translation font
 * size change the same value. Persisted in localStorage ('translationTextSize',
 * a multiplier) and applied as the --translation-size CSS
 * variable on <html>. global.css folds it into --urdu-scale, so all Urdu text
 * follows it too (Surah, Juz, Verse of the Day, topics, Dua …) with no React
 * re-render. index.html applies a saved size before first paint (keep the
 * limits there in sync), and global.css holds the default.
 *
 * The key was 'translationFontSize' until December 2026, renamed for the same
 * reason as in useArabicFontSize.js.
 */

import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'translationTextSize'; // also in index.html and lib/cloudSync.js
const CHANGE_EVENT = 'translation-font-size-change';

export const TRANSLATION_FONT_MIN = 0.8;
export const TRANSLATION_FONT_MAX = 2.0;
export const TRANSLATION_FONT_STEP = 0.1;
export const TRANSLATION_FONT_DEFAULT = 1.1; // shown as 4 in Settings; also --translation-size in global.css

function clamp(v) {
  const n = Math.round(v * 10) / 10;
  return Math.min(Math.max(n, TRANSLATION_FONT_MIN), TRANSLATION_FONT_MAX);
}

function readSize() {
  try {
    const v = parseFloat(localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(v) ? clamp(v) : TRANSLATION_FONT_DEFAULT;
  } catch {
    return TRANSLATION_FONT_DEFAULT;
  }
}

function apply(v) {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--translation-size', String(v));
}

export default function useTranslationFontSize() {
  const [size, setSize] = useState(readSize);

  useEffect(() => {
    const sync = () => {
      const v = readSize();
      apply(v);
      setSize(v);
    };
    sync();
    const onStorage = (e) => { if (e.key === STORAGE_KEY) sync(); };
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const updateSize = useCallback((next) => {
    const v = clamp(next);
    try { localStorage.setItem(STORAGE_KEY, String(v)); } catch {}
    apply(v);
    setSize(v);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return [size, updateSize];
}
