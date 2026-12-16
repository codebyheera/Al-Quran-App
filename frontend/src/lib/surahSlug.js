/**
 * lib/surahSlug.js — Map any spelling of a Surah in a URL to its canonical slug.
 *
 * Surah pages live at /surah/<englishName> (e.g. /surah/Ar-Rahmaan). Older
 * links, and the URLs Google indexed from them, use other spellings
 * (/surah/Ar-Rahman, /surah/Ya-Sin, /surah/55). SurahView sends those to the
 * canonical URL instead of failing.
 *
 * Matching is loose: case, punctuation, doubled letters ("aa"), "ee"/"oo"
 * and a final "h" are ignored, the leading article ("Al-", "Ar-") is optional,
 * as is a "surah-" prefix, and the aliases in data/surahIndex.js are
 * accepted too. A spelling that
 * could mean more than one Surah matches none.
 *
 * Keep looseKey() in step with backend/data/surahMapping.js.
 */

import { SURAHS } from '../data/surahIndex.js';

const ARTICLE = /^(al|an|ar|as|at|ad|adh|az|ash)[-\s_]+/i;

export function looseKey(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/(.)\1+/g, '$1')
    .replace(/(.{3,})h$/, '$1');
}

function withoutArticle(text) {
  return String(text).replace(ARTICLE, '');
}

// key → Set of Surah numbers; a key with more than one is ambiguous.
function addKey(map, key, number) {
  if (!key) return;
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(number);
}

const nameKeys = new Map();   // from the canonical names: checked first
const aliasKeys = new Map();  // from the search aliases
for (const s of SURAHS) {
  addKey(nameKeys, looseKey(s.englishName), s.number);
  addKey(nameKeys, looseKey(withoutArticle(s.englishName)), s.number);
  for (const alias of s.aliases) addKey(aliasKeys, looseKey(alias), s.number);
}

function lookup(map, key) {
  const hits = map.get(key);
  return hits && hits.size === 1 ? [...hits][0] : null;
}

/** Surah number for a URL segment, or null if it names no Surah. */
export function resolveSurahNumber(segment) {
  if (segment == null) return null;
  let text = String(segment).trim();
  try { text = decodeURIComponent(text); } catch { /* already decoded */ }
  text = text.replace(/^surah[-\s_]+(?=.)/i, ''); // "surah-yasin"

  if (/^\d+$/.test(text)) {
    const n = Number(text);
    return n >= 1 && n <= 114 ? n : null;
  }
  const exact = SURAHS.find((s) => s.englishName === text);
  if (exact) return exact.number;

  const keys = [looseKey(text), looseKey(withoutArticle(text))];
  for (const map of [nameKeys, aliasKeys]) {
    for (const key of keys) {
      const n = lookup(map, key);
      if (n) return n;
    }
  }
  return null;
}

/** Canonical slug ("Ar-Rahmaan") for a URL segment, or null if it names no Surah. */
export function resolveSurahSlug(segment) {
  const n = resolveSurahNumber(segment);
  return n ? SURAHS[n - 1].englishName : null;
}
