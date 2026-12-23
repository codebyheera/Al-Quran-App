/**
 * data/ayahIndex.js — which ayahs have their own page (/surah/<slug>/<ayah>).
 *
 * Small on purpose: SurahView imports it for its links. The written content
 * is in data/ayahContent.js, which only scripts/build-ayah-pages.js reads.
 * An ayah listed here must have an entry there (the build checks this).
 * `name` is how people know the ayah; it goes in links and page titles.
 */

import { SURAHS } from './surahIndex.js';

export const AYAH_PAGES = {
  1: {
    commonName: 'Surah Fatiha',
    ayahs: [
      { number: 1, name: 'Bismillah' },
      { number: 2, name: 'Alhamdulillah' },
      { number: 3, name: 'Ar Rahman Ar Raheem' },
      { number: 4, name: 'Maliki Yawmid Deen' },
      { number: 5, name: 'Iyyaka Nabudu' },
      { number: 6, name: 'Siratal Mustaqeem' },
      { number: 7, name: 'Siratal Lazeena' },
    ],
  },
};

export const ayahPath = (surahNumber, ayah) => `/surah/${SURAHS[surahNumber - 1].englishName}/${ayah}`;
export const ayahDataPath = (surahNumber, ayah) => `/ayah-data/${surahNumber}/${ayah}.json`;

/** { commonName, name, number } for an ayah that has a page, else null. */
export function getAyahPage(surahNumber, ayah) {
  const surah = AYAH_PAGES[surahNumber];
  // Only the plain number is a page: "05" or "5.0" would be a duplicate URL.
  const entry = surah?.ayahs.find((a) => String(a.number) === String(ayah));
  return entry ? { ...entry, commonName: surah.commonName } : null;
}

export function ayahTitle({ commonName, number, name }) {
  return `${commonName} Ayat ${number} (${name}): Urdu Translation`;
}
