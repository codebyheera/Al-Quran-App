/**
 * scripts/build-verse-of-day.js
 *
 * Builds the Verse of the Day data from src/data/verseOfDay.js:
 *   • public/votd/<index>.json      — one small file per list entry (Arabic in
 *                                      Uthmani text, translations,
 *                                      transliteration, audio), fetched by the
 *                                      VerseOfDay component. Static, so it is
 *                                      served from the CDN with no API call.
 *   • public/votd/themes/<theme>.json — every entry on a theme (Arabic,
 *                                      English, Urdu, audio), for the
 *                                      /quran-verses/:topic pages.
 *   • ../backend/data/verse-of-day.json — reference + English text per entry,
 *                                      for the daily push notification.
 *   • ../backend/data/quran-topics.json — topic page paths, for the backend
 *                                      sitemap.
 *
 * Sources: Arabic, Sahih International English, Urdu (Jalandhry) and audio
 * come from the committed Surah cache (src/data/surahs). Transliteration,
 * Indonesian and French come from api.alquran.cloud (fetched once per run).
 *
 * Run from frontend/ after editing the list:  node scripts/build-verse-of-day.js
 * Not part of `npm run build` — the output is committed.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { VOTD_LIST } from '../src/data/verseOfDay.js';
import { getSurah } from '../src/data/surahIndex.js';
import { QURAN_TOPICS, TOPICS_COMPLETE, topicPath } from '../src/data/quranTopics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SURAH_DIR = path.resolve(__dirname, '../src/data/surahs');
const OUT_DIR = path.resolve(__dirname, '../public/votd');
const BACKEND_OUT = path.resolve(__dirname, '../../backend/data/verse-of-day.json');
const BACKEND_TOPICS_OUT = path.resolve(__dirname, '../../backend/data/quran-topics.json');
const EDITIONS = { translit: 'en.transliteration', id: 'id.indonesian', fr: 'fr.hamidullah' };

async function fetchEdition(edition) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/quran/${edition}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.code !== 200 || json.data?.surahs?.length !== 114) throw new Error('unexpected payload');
      return json.data.surahs;
    } catch (err) {
      if (attempt === 3) throw new Error(`${edition}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

const clean = (s) => (s || '').replace(/﻿/g, '').replace(/\s+/g, ' ').trim();

async function main() {
  if (!TOPICS_COMPLETE) throw new Error('A theme in verseOfDay.js has no topic in quranTopics.js');
  console.log('Fetching transliteration / Indonesian / French editions…');
  const editions = {};
  for (const [key, edition] of Object.entries(EDITIONS)) editions[key] = await fetchEdition(edition);

  const surahCache = new Map();
  const loadSurah = (n) => {
    if (!surahCache.has(n)) {
      const file = path.join(SURAH_DIR, `${getSurah(n).englishName}.json`);
      surahCache.set(n, JSON.parse(fs.readFileSync(file, 'utf-8')));
    }
    return surahCache.get(n);
  };

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const backendList = [];
  const byTheme = {};
  VOTD_LIST.forEach((entry, index) => {
    const meta = getSurah(entry.surah);
    if (!meta) throw new Error(`Unknown surah in ${entry.ref}`);
    if (entry.from < 1 || entry.to < entry.from || entry.to > meta.versesCount || entry.to - entry.from > 6) {
      throw new Error(`Bad range ${entry.ref}`);
    }
    const surah = loadSurah(entry.surah);
    const verses = [];
    for (let n = entry.from; n <= entry.to; n++) {
      const v = surah.verses.find((x) => x.number === n);
      if (!v) throw new Error(`Missing ${entry.surah}:${n} in Surah cache`);
      const words = (v.words || []).filter((w) => !w.char_type_name || w.char_type_name === 'word');
      const uthmani = words.map((w) => w.text_uthmani || w.text).filter(Boolean);
      const ed = (key) => clean(editions[key][entry.surah - 1].ayahs[n - 1]?.text);
      verses.push({
        n,
        arabic: uthmani.length ? uthmani.join(' ') : clean(v.arabic),
        // Uthmani only: the IndoPak font's permission covers the Surah and Juz
        // pages, not the Verse of the Day, so IndoPak text isn't shipped here.
        en: clean(v.translation),
        ur: clean(v.urduTranslation),
        id: ed('id'),
        fr: ed('fr'),
        translit: ed('translit'),
        audio: v.audioUrl || '',
      });
    }
    if (verses.some((v) => !v.en || !v.ur || !v.arabic)) throw new Error(`Incomplete text for ${entry.ref}`);

    const data = {
      index,
      ref: entry.ref,
      surah: entry.surah,
      surahName: meta.englishName,
      surahNameAr: meta.shortName,
      surahNameUr: meta.urduName,
      surahMeaning: meta.nameTranslation,
      from: entry.from,
      to: entry.to,
      theme: entry.theme,
      verses,
    };
    fs.writeFileSync(path.join(OUT_DIR, `${index}.json`), JSON.stringify(data));
    (byTheme[entry.theme] ||= []).push({
      index,
      ref: entry.ref,
      surah: entry.surah,
      surahName: meta.englishName,
      from: entry.from,
      to: entry.to,
      verses: verses.map(({ n, arabic, en, ur, audio }) => ({ n, arabic, en, ur, audio })),
    });
    backendList.push({
      ref: entry.ref,
      surahName: meta.englishName,
      from: entry.from,
      en: verses.map((v) => v.en).join(' '),
    });
  });

  fs.writeFileSync(BACKEND_OUT, JSON.stringify(backendList));

  const themesDir = path.join(OUT_DIR, 'themes');
  fs.mkdirSync(themesDir, { recursive: true });
  for (const [theme, entries] of Object.entries(byTheme)) {
    fs.writeFileSync(path.join(themesDir, `${theme}.json`), JSON.stringify({ theme, entries }));
  }
  fs.writeFileSync(BACKEND_TOPICS_OUT, JSON.stringify(
    QURAN_TOPICS.map((t) => ({ path: topicPath(t), label: t.h1 })),
  ));
  console.log(`✅ Wrote ${VOTD_LIST.length} files to public/votd/ and backend/data/verse-of-day.json`);
}

main().catch((err) => {
  console.error('❌', err.message);
  process.exit(1);
});
