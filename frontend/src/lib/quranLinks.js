/**
 * lib/quranLinks.js — Which Surah or Juz a path of this site opens.
 */

import { resolveSurahNumber } from './surahSlug';

/** '/surah/Al-Kahf' → { kind: 'surah', number: 18 }, '/juz/30' → { kind: 'juz', number: 30 }, else null. */
export function getSurahJuzLink(pathname) {
  const [, kind, name] = /^\/(surah|juz)\/([^/]+)\/?$/.exec(pathname) || [];
  if (kind === 'surah') {
    const number = resolveSurahNumber(name);
    return number ? { kind, number } : null;
  }
  const number = Number(name);
  return kind === 'juz' && number >= 1 && number <= 30 ? { kind, number } : null;
}
