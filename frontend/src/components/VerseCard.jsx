/**
 * components/VerseCard.jsx — One ayah of the Surah and Juz readers: top bar,
 * Arabic text word by word (tap a word to hear it), translations.
 *
 * Memoised: a page can hold hundreds of these, and only the ones whose own
 * props change are redrawn. `actions` is the reader's stable set of functions
 * (hooks/useQuranReader.js).
 *
 * "verse-card " and "ghost-line" are checked by scripts/prerender.js.
 */

import { Fragment, memo } from 'react';
import { verseHasIndopak } from '../hooks/useQuranScript';
import VerseToolbar from './VerseToolbar';
import './VerseCard.css';

const TRANSLATIONS = { display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' };
const ENGLISH = { margin: 0, color: 'var(--accent-gold)', fontSize: 'var(--translation-font-size, 1rem)', lineHeight: '1.8' };
const URDU = {
  margin: 0, fontFamily: 'var(--font-urdu)', fontStyle: 'normal', textAlign: 'right',
  fontSize: 'calc(1rem * var(--urdu-scale, 1.6))', lineHeight: 'var(--urdu-line-height, 2.8)', color: 'var(--accent-gold)',
};

function VerseCard({
  id, verse, index, actions, current, playing, bookmarked, revealed, activeWord, script, showEn, showUr,
}) {
  // IndoPak only when the whole verse has it; otherwise Uthmani.
  const indopak = script === 'indopak' && verseHasIndopak(verse);
  const english = (showEn || revealed) && verse.translation;
  const urdu = (showUr || revealed) && verse.urduTranslation;

  // One handler for the whole line instead of one per word
  function handleWord(e) {
    const word = e.target.closest('.quran-word');
    if (!word) return;
    const position = [...e.currentTarget.querySelectorAll('.quran-word')].indexOf(word) + 1;
    actions.playWord(verse, position);
  }

  return (
    <div className={`verse-card star-card${current ? ' active-playing is-active' : ''}`} id={id}>
      <div className="verse-card-main">
        <VerseToolbar
          verse={verse}
          index={index}
          actions={actions}
          current={current}
          playing={playing}
          bookmarked={bookmarked}
          revealed={revealed}
          canReveal={!showEn && !showUr}
        />

        <div
          className={`arabic verse-arabic${indopak ? ' arabic--indopak' : ''}`}
          lang="ar"
          dir="rtl"
          data-script={indopak ? 'indopak' : script === 'indopak' ? 'fallback' : 'uthmani'}
          onClick={handleWord}
        >
          {/* The space keeps words separate in the text itself (search engines,
              copy-paste, screen readers); visually the flex gap does it. */}
          {verse.words.length ? verse.words.map((word) => (
            <Fragment key={word.position}>
              <span
                className={`quran-word${activeWord === word.position ? ' quran-word--active' : ''}`}
                title={word.meaning}
              >
                {indopak ? word.text_indopak : word.text_uthmani}
              </span>{' '}
            </Fragment>
          )) : verse.arabic}
          {/* IndoPak ayah-end marker: the font draws the ayah number with its
              Ruku/Sajda signs. Shown exactly as received. */}
          {indopak && <span className="quran-ayah-end">{verse.indopakEnd}</span>}
        </div>

        {(english || urdu) && (
          <div className="translations-container" style={TRANSLATIONS}>
            {english && <p className="translation verse-translation" lang="en" style={ENGLISH}>{english}</p>}
            {urdu && <p className="translation verse-translation-ur" lang="ur" dir="rtl" style={URDU}>{urdu}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(VerseCard);

/**
 * The place of an ayah whose text is still on its way: the same card and
 * number, with quiet lines that only appear if the text takes a moment.
 */
export function VerseGhost({ surahName, surahNumber, number }) {
  return (
    <div className="star-card verse-ghost" aria-hidden="true">
      <div className="vt-bar">
        <div className="vt-ref">
          <span className="star"><span>{number}</span></span>
          <span className="vt-ref-text">
            <span className="vt-ref-name">{surahName} <span className="vt-dot">·</span> </span>
            <span className="vt-ref-num">{surahNumber}:{number}</span>
          </span>
        </div>
      </div>
      <span className="ghost-line verse-ghost-ar" />
      <span className="ghost-line" />
      <span className="ghost-line ghost-line--short" />
    </div>
  );
}

/** Shown in place of the verses when they couldn't be loaded at all. */
export function VersesError({ what, onRetry }) {
  return (
    <div className="panel-card verses-error" role="alert">
      <p>Couldn’t load this {what}. Please check your connection and try again.</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button>
    </div>
  );
}
