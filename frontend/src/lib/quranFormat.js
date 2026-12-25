/**
 * lib/quranFormat.js — The small Surah/Juz data format the readers load.
 *
 * The committed Surah files (src/data/surahs) are what the API answers: about
 * 2.4 MB for Al-Baqara, most of it audio links and field names. Everything that
 * can be worked out (links, names, numbering) is left out here, and every ayah
 * is one row:
 *   [surah, ayah, arabic, translation, urdu, indopakEnd, [uthmani words], [word meanings], [IndoPak words]]
 *
 * The Quran text itself is copied exactly as it is, never changed.
 *
 * Used in three places, so plain JS with no browser or Vite code:
 * scripts/quran-data-plugin.js (writes the files), scripts/prerender.js (embeds
 * them in the pages) and lib/quranData.js (reads them in the browser).
 */

import { SURAHS } from '../data/surahIndex.js';

// Raise when the row layout changes: it is part of the files' address, so an
// older page can never read a newer layout.
export const FORMAT_VERSION = 1;

// Ayahs before each Surah, for the 1 to 6236 numbering the audio CDN uses.
const AYAHS_BEFORE = [];
SURAHS.reduce((sum, s) => { AYAHS_BEFORE.push(sum); return sum + s.versesCount; }, 0);

const globalNumber = (surah, ayah) => AYAHS_BEFORE[surah - 1] + ayah;
const pad3 = (n) => String(n).padStart(3, '0');

/** Mishary Al-Afasy's recitation of an ayah; lib/reciterAudio.js has the other reciters. */
export function alafasyAudioUrl(surah, ayah) {
  return `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalNumber(surah, ayah)}.mp3`;
}

/** Recording of one word (position starts at 1). */
export function wordAudioUrl(surah, ayah, position) {
  return `https://audio.qurancdn.com/wbw/${pad3(surah)}_${pad3(ayah)}_${pad3(position)}.mp3`;
}

function packVerse(surahNumber, v) {
  const words = v.words || [];
  return [
    surahNumber, v.number, v.arabic, v.translation, v.urduTranslation, v.indopakEnd || '',
    words.map((w) => w.text_uthmani || w.text),
    words.map((w) => w.translation?.text || ''),
    words.map((w) => w.text_indopak || ''),
  ];
}

/**
 * Packs a Surah or Juz as the API (or src/data/surahs) has it.
 * Verses of a Surah don't carry their Surah number, so it comes from `number`.
 */
export function packQuran(kind, number, data) {
  return {
    kind,
    number,
    verses: data.verses.map((v) => packVerse(v.surahNumber || number, v)),
  };
}

/** All verses of a Juz, from the 114 Surah files (in Quran order). */
export function juzFromSurahs(juzNumber, surahFiles) {
  return {
    verses: surahFiles.flatMap((s) => s.verses
      .filter((v) => v.juz === juzNumber)
      .map((v) => ({ ...v, surahNumber: s.surahNumber }))),
  };
}

function expandVerse([surahNumber, number, arabic, translation, urduTranslation, indopakEnd, uthmani, meanings, indopak]) {
  const surah = SURAHS[surahNumber - 1];
  const global = globalNumber(surahNumber, number);
  return {
    surahNumber,
    surahName: surah.englishName,
    arabicSurahName: surah.name,
    number,
    globalNumber: global,
    arabic,
    translation,
    urduTranslation,
    indopakEnd,
    audioUrl: alafasyAudioUrl(surahNumber, number),
    englishAudioUrl: `https://cdn.islamic.network/quran/audio/192/en.walk/${global}.mp3`,
    urduAudioUrl: `https://cdn.islamic.network/quran/audio/64/ur.khan/${global}.mp3`,
    words: uthmani.map((text, i) => ({
      position: i + 1,
      text_uthmani: text,
      text_indopak: indopak[i],
      meaning: meanings[i],
    })),
  };
}

/** The packed data as the readers use it. */
export function expandQuran(packed) {
  return { kind: packed.kind, number: packed.number, verses: packed.verses.map(expandVerse) };
}

/** True for packed data of this Surah or Juz (guards against a wrong or HTML answer). */
export function isPacked(data, kind, number) {
  return data?.kind === kind && data.number === number && Array.isArray(data.verses) && data.verses.length > 0;
}
