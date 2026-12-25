/**
 * components/QuranTile.jsx — The Surah card (homepage, /surah, /search), the Juz
 * card (homepage, /juz, /search) and the Ayah card (/search): the number in an
 * eight-pointed star (the ۞ that marks each quarter hizb in the mushaf), names on
 * both sides. Place inside a `.surah-grid`. scripts/prerender.js counts them by class.
 *
 * On all three: `active` shows the hover look (the result picked with the arrow
 * keys on /search), `tabIndex` goes to the link.
 */

import { Link } from 'react-router-dom';
import { getJuzStart, getJuzVerseCount, getParaName, getParaNameArabic } from '../data/juzSeo';
import './QuranTile.css';

function Tile({ to, number, name, sub, arabic, side, className = '', active, tabIndex }) {
  return (
    <Link to={to} tabIndex={tabIndex} className={`star-card star-row quran-tile${className}${active ? ' is-active' : ''}`}>
      <span className="star"><span>{number}</span></span>
      <span className="quran-tile__name">
        <strong className="star-card__title">{name}</strong>
        <span className="star-card__sub">{sub}</span>
      </span>
      <span className="quran-tile__side">
        <span className="quran-tile__arabic" lang="ar" dir="rtl">{arabic}</span>
        <span>{side}</span>
      </span>
    </Link>
  );
}

/** `surah`: an entry of SURAHS (data/surahIndex.js). */
export function SurahTile({ surah: s, ...rest }) {
  return (
    <Tile
      {...rest}
      to={`/surah/${s.englishName}`}
      number={s.number}
      name={s.englishName}
      sub={s.nameTranslation}
      arabic={s.shortName}
      side={<><span className="quran-tile__revelation">{s.revelation}, </span>{s.versesCount} verses</>}
    />
  );
}

/** `label`: the Ayah's own name, if it has one ("Ayatul Kursi"). */
export function AyahTile({ surah: s, ayah, label, ...rest }) {
  const ref = `${s.englishName} ${s.number}:${ayah}`;
  return (
    <Tile
      {...rest}
      to={`/surah/${s.englishName}#verse-${ayah}`}
      number={ayah}
      name={label || ref}
      sub={label ? ref : `Surah ${s.englishName}`}
      arabic={s.shortName}
      side={`Ayah ${ayah} of ${s.versesCount}`}
    />
  );
}

/** `juz`: 1 to 30. `numbered`: "Juz 30" as the title, for lists that also have Surahs. */
export function JuzTile({ juz, numbered, ...rest }) {
  const { surah, verse } = getJuzStart(juz);
  return (
    <Tile
      {...rest}
      className=" quran-tile--juz"
      to={`/juz/${juz}`}
      number={juz}
      name={numbered ? `Juz ${juz}` : getParaName(juz)}
      sub={numbered ? getParaName(juz) : (
        <span className="quran-tile__start">
          <span className="quran-tile__from">From </span>{surah.englishName} {surah.number}:{verse}
        </span>
      )}
      arabic={getParaNameArabic(juz)}
      side={`${getJuzVerseCount(juz)} verses`}
    />
  );
}
