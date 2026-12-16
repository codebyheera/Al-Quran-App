// Hand-written, keyword-researched title/description per Juz.
// Shared by JuzView.jsx (runtime <Helmet>) and scripts/prerender.js (build-time static HTML)
// so prerendered pages always match exactly what the live page renders — single source of truth.

import { getSurah } from './surahIndex.js';

export const juzSeo = {
  4: {
    title: "Juz 4 / Para 4 Quran - Arabic, Urdu Translation & Audio",
    description:
      "Read Juz 4 (Para 4), also known as Lan Tanaloo, online. Covers Surah Aal-i-Imran and An-Nisa with Arabic text, Urdu translation, and free audio tilawat.",
  },
  26: {
    title: "Juz 26 (Para 26) - Arabic Text & Translation | Al-Quran Hub",
    description:
      "Juz 26 (Para 26) covers Surah Al-Ahqaf, Muhammad, Al-Fath, Al-Hujurat, and Qaf. Read Arabic text with Urdu translation and listen to free audio recitation.",
  },
  5: {
    title: "Juz 5: Read with English Translation - Al-Quran Hub",
    description:
      "Read Juz 5 online with English translation and audio recitation. Covers Surah An-Nisa verses 24 to 147, from marriage to inheritance.",
  },
  21: {
    title: "Juz 21 (Para 21) - Read Full Arabic Text | Al-Quran Hub",
    description:
      "Juz 21 (Para 21) covers Surah Al-Ankabut, Ar-Rum, Luqman, and As-Sajdah. Read the Arabic text with Urdu translation and listen to free audio recitation.",
  },
};

// Para names as commonly used in South Asia (from each Juz's opening words) —
// what people in Pakistan/India actually search for ("para 11 yatazeroon").
// Same names as PARA_NAMES in lib/searchEngine.js.
export const PARA_NAMES = [
  'Alif Lam Meem', 'Sayaqool', 'Tilkal Rusul', 'Lan Tanalu', 'Wal Mohsanat', 'La Yuhibbullah',
  'Wa Iza Samiu', 'Wa Lau Annana', 'Qalal Malao', 'Wa Alamu', 'Yatazeroon', 'Wa Ma Min Dabbah',
  'Wa Ma Ubrioo', 'Rubama', 'Subhanallazi', 'Qal Alam', 'Iqtaraba', 'Qad Aflaha', 'Wa Qalallazina',
  'Amman Khalaq', 'Utlu Ma Oohi', 'Wa Manyaqnut', 'Wa Mali', 'Faman Azlam', 'Elahe Yuruddo',
  'Ha Meem', 'Qala Fama Khatbukum', 'Qad Sami Allah', 'Tabarakallazi', 'Amma Yatasaaloon',
];

// First verse of each Juz (1–30) — same table as backend/routes/juz.js.
const JUZ_START = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41],
  [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
  [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
];

// Where a Juz starts: { surah: Surah object from surahIndex, verse }.
export function getJuzStart(juzNum) {
  const start = JUZ_START[juzNum - 1];
  return start ? { surah: getSurah(start[0]), verse: start[1] } : null;
}

export function getParaName(juzNum) {
  return PARA_NAMES[juzNum - 1] || null;
}

// First and last Surah a Juz contains, e.g. Juz 30 → { first: An-Naba, last: An-Naas }.
export function getJuzSurahRange(juzNum) {
  const start = JUZ_START[juzNum - 1];
  if (!start) return null;
  const next = JUZ_START[juzNum];
  // The next Juz starting at verse 1 means this one ends with the Surah before it.
  const lastNum = !next ? 114 : next[1] === 1 ? next[0] - 1 : next[0];
  return { first: getSurah(start[0]), last: getSurah(lastNum) };
}

export function getJuzSeo(juzNum) {
  const override = juzSeo[juzNum];
  if (override) return override;
  const para = getParaName(juzNum);
  const range = getJuzSurahRange(juzNum);
  if (!para || !range) {
    return {
      title: `Juz ${juzNum} – Arabic Recitation & English Translation - Al-Quran Hub`,
      description: `Read and listen to Juz ${juzNum} of the Holy Quran online. Arabic text, English translation, and beautiful recitation available.`,
    };
  }
  const covers = range.first.number === range.last.number
    ? `part of Surah ${range.first.englishName}`
    : `Surah ${range.first.englishName} to Surah ${range.last.englishName}`;
  return {
    title: `Para ${juzNum} (${para}) - Juz ${juzNum} Quran with Urdu & English Translation`,
    description: `Read Para ${juzNum} (${para}), Juz ${juzNum} of the Quran, covering ${covers}. Arabic text with English and Urdu translation and audio recitation, free.`,
  };
}
