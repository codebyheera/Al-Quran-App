/**
 * lib/reciterAudio.js — Ayah recitation URL for the chosen reciter.
 *
 * Same rule as the backend (backend/routes/surah.js, buildLocalSurah and
 * buildEveryAyahUrl): Mishary Al-Afasy uses the stored cdn.islamic.network
 * URL, every other reciter uses everyayah.com. Keep the two in sync if a
 * reciter is added or a path changes.
 */

const EVERYAYAH_PATH = {
  abdulsamad: 'AbdulSamad_64kbps_QuranExplorer.Com',
  sudais: 'Abdurrahmaan_As-Sudais_64kbps',
  ghamidi: 'Ghamadi_40kbps',
  alafasy: 'Mishary_Rashid_Alafasy_128kbps',
  yasser: 'Yasser_Ad-Dussary_128kbps',
};

/**
 * @param {string} reciter      reciter id from QariContext ('alafasy', 'sudais', …)
 * @param {number} surah        Surah number
 * @param {number} ayah         ayah number in the Surah
 * @param {string} alafasyUrl   the stored Alafasy URL for this ayah, if known
 */
export function ayahAudioUrl(reciter, surah, ayah, alafasyUrl) {
  if ((reciter === 'alafasy' || !EVERYAYAH_PATH[reciter]) && alafasyUrl) return alafasyUrl;
  const path = EVERYAYAH_PATH[reciter] || EVERYAYAH_PATH.alafasy;
  const s = String(surah).padStart(3, '0');
  const a = String(ayah).padStart(3, '0');
  return `https://www.everyayah.com/data/${path}/${s}${a}.mp3`;
}
