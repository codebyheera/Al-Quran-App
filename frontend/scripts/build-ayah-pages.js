/**
 * scripts/build-ayah-pages.js — data for the single ayah pages.
 *
 * Joins data/ayahContent.js with the verses in src/data/surahs/ and writes
 *   public/ayah-data/<surah>/<ayah>.json   what AyahPage.jsx shows
 *   public/sitemap-ayahs.xml               kept apart from sitemap.xml so Search
 *                                          Console reports these pages on their own
 * Runs before `vite build`. Run it by hand after editing ayahContent.js to see
 * the change in dev: npm run build:ayahs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AYAH_PAGES, ayahDataPath, ayahPath, getAyahPage } from '../src/data/ayahIndex.js';
import { ayahContent } from '../src/data/ayahContent.js';
import { SURAHS } from '../src/data/surahIndex.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://alquranhub.org';
const CONTEXT_RANGE = 6; // ayahs shown before and after
const paths = [];

for (const [key, { ayahs }] of Object.entries(AYAH_PAGES)) {
  const surahNumber = Number(key);
  const slug = SURAHS[surahNumber - 1].englishName;
  const surah = JSON.parse(fs.readFileSync(path.join(root, 'src/data/surahs', `${slug}.json`), 'utf-8'));

  for (const { number } of ayahs) {
    const verse = surah.verses.find((v) => v.number === number);
    const content = ayahContent[surahNumber]?.[number];
    if (!verse || !content) throw new Error(`Ayah ${surahNumber}:${number} is in ayahIndex.js but has no ${verse ? 'content' : 'verse'}.`);

    const data = {
      surahNumber,
      surahName: slug,
      arabicSurahName: surah.arabicName,
      number,
      versesCount: surah.versesCount,
      juz: verse.juz,
      page: verse.page,
      revelation: surah.revelation,
      ...getAyahPage(surahNumber, number),
      arabic: verse.arabic.replace(/\uFEFF/g, ''),
      translation: verse.translation,
      urduTranslation: verse.urduTranslation,
      audioUrl: verse.audioUrl,
      englishAudioUrl: verse.englishAudioUrl,
      urduAudioUrl: verse.urduAudioUrl,
      words: verse.words.map((w) => ({
        arabic: w.text_uthmani || w.text,
        transliteration: w.transliteration?.text || '',
        translation: w.translation?.text || '',
        audioUrl: w.audioUrl,
      })),
      // The ayahs around this one, for "Read in Context"
      context: surah.verses
        .filter((v) => Math.abs(v.number - number) <= CONTEXT_RANGE)
        .map((v) => ({ number: v.number, en: v.translation, ur: v.urduTranslation })),
      ...content,
    };
    const file = path.join(root, 'public', ayahDataPath(surahNumber, number));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${JSON.stringify(data)}\n`);
    paths.push(ayahPath(surahNumber, number));
  }
}

fs.writeFileSync(path.join(root, 'public/sitemap-ayahs.xml'), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...paths.map((p) => `  <url><loc>${SITE}${p.replace(/'/g, '&apos;')}</loc></url>`),
  '</urlset>',
  '',
].join('\n'));
console.log(`✅ Built ${paths.length} ayah page(s) and sitemap-ayahs.xml`);
