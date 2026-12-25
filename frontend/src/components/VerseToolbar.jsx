/**
 * components/VerseToolbar.jsx — Top bar of every verse card, all screen sizes.
 *
 *   Desktop/tablet:  [① Al-Faatiha · 1:1]   [Translation] [▶ Play] 🔖 ⧉ ↗ ⋯
 *   Phones:          [① Al-Faatiha]         [文] [▶ Play] 🔖 ⋯   (Copy/Share live in ⋯)
 *                       1:1
 *
 * The ⋯ button opens the Ayah options sheet/dialog (VerseActions).
 * Part of every VerseCard, so it takes everything as props: using the audio
 * context here would redraw every ayah of the page on each change.
 */

import {
  IconPlayerPlayFilled, IconPlayerPauseFilled, IconBookmark, IconBookmarkFilled,
  IconCopy, IconShare, IconDots, IconLanguage,
} from '@tabler/icons-react';
import './VerseToolbar.css';

/**
 * @param {object}  props.verse
 * @param {number}  props.index       Index of this verse on the page
 * @param {object}  props.actions     play, copy, share, toggleBookmark, openMenu, reveal
 * @param {boolean} props.current     This ayah is in the player
 * @param {boolean} props.playing     … and playing right now
 * @param {boolean} props.bookmarked
 * @param {boolean} props.revealed    Its translation was opened on its own
 * @param {boolean} props.canReveal   Both translations are off, so offer that
 */
export default function VerseToolbar({ verse, index, actions, current, playing, bookmarked, revealed, canReveal }) {
  const playLabel = playing ? 'Pause' : current ? 'Resume' : 'Play';

  return (
    <div className="vt-bar">
      <div className="vt-ref">
        <span className="star" aria-hidden="true"><span>{verse.number}</span></span>
        <span className="vt-ref-text">
          <span className="vt-ref-name">{verse.surahName} <span className="vt-dot">·</span> </span>
          <span className="vt-ref-num">{verse.surahNumber}:{verse.number}</span>
        </span>
      </div>

      <div className="vt-actions">
        {canReveal && (
          <button
            type="button"
            className={`vt-translate${revealed ? ' is-on' : ''}`}
            onClick={() => actions.reveal(verse)}
            aria-pressed={revealed}
            aria-label={revealed ? 'Hide translation' : 'Show translation'}
          >
            <IconLanguage size={15} stroke={1.8} />
            <span className="vt-label">Translation</span>
          </button>
        )}

        <button
          type="button"
          className={`vt-play${playing ? ' is-playing' : ''}`}
          onClick={() => actions.play(index)}
          aria-label={`${playLabel} ayah ${verse.number}`}
        >
          {playing ? (
            <>
              <span className="vt-eq" aria-hidden="true"><span /><span /><span /></span>
              <IconPlayerPauseFilled size={14} />
            </>
          ) : (
            <IconPlayerPlayFilled size={14} />
          )}
          <span className="vt-label">{playLabel}</span>
        </button>

        <button
          type="button"
          className={`vt-icon${bookmarked ? ' is-on' : ''}`}
          onClick={() => actions.toggleBookmark(verse)}
          aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this ayah'}
          aria-pressed={bookmarked}
          data-tip={bookmarked ? 'Remove bookmark' : 'Bookmark'}
        >
          {bookmarked ? <IconBookmarkFilled size={17} /> : <IconBookmark size={17} stroke={1.8} />}
        </button>
        <button type="button" className="vt-icon vt-wide-only" onClick={() => actions.copy(verse)} aria-label="Copy ayah" data-tip="Copy">
          <IconCopy size={17} stroke={1.8} />
        </button>
        <button type="button" className="vt-icon vt-wide-only" onClick={() => actions.share(verse)} aria-label="Share ayah" data-tip="Share">
          <IconShare size={17} stroke={1.8} />
        </button>
        <button
          type="button"
          className="vt-icon"
          onClick={() => actions.openMenu(index)}
          aria-label={`More options for ayah ${verse.number}`}
          aria-haspopup="dialog"
          data-tip="More"
        >
          <IconDots size={17} stroke={2} />
        </button>
      </div>
    </div>
  );
}
