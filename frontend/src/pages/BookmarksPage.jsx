/**
 * pages/BookmarksPage.jsx — Lists all saved bookmarks
 * Allows navigation to the bookmarked verse and deletion. Logged-in users'
 * bookmarks are synced across devices (see context/BookmarkContext.jsx).
 */

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  IconArrowRight, IconBookmark, IconBookmarkFilled, IconBookmarkOff, IconCloudCheck, IconCloudUp,
} from '@tabler/icons-react';
import { useBookmarks } from '../context/BookmarkContext';
import { useAuth } from '../context/AuthContext';
import { useAudio } from '../context/AudioContext';
import { Helmet } from 'react-helmet-async';
import { pageSeo } from '../data/pageSeo';
import Breadcrumb from '../components/Breadcrumb';
import './BookmarksPage.css';

export default function BookmarksPage() {
  const { bookmarks, loading, removeBookmark, loadMissingTexts } = useBookmarks();
  const { user, configured, openLogin, status: authStatus } = useAuth();
  const { showEn, showUr, preferredLanguage } = useAudio();

  // Same translation as the reading pages: Urdu when the reader has Urdu on
  // (or chose Urdu and has both turned off), English otherwise.
  const wantUrdu = showUr || (!showEn && preferredLanguage === 'urdu');

  // Bookmarks made on another device arrive without their text, and older
  // bookmarks have no Urdu yet, so fetch what's missing.
  const missingText = bookmarks.some((b) => (!b.arabicText && !b.translation)
    || (wantUrdu && b.urduTranslation == null));
  useEffect(() => {
    if (!loading && missingText) loadMissingTexts({ urdu: wantUrdu });
  }, [loading, missingText, wantUrdu, loadMissingTexts]);

  const countText = loading
    ? 'Loading your saved verses…'
    : bookmarks.length === 0
      ? 'Verses you save while reading will show up here.'
      : `${bookmarks.length} saved verse${bookmarks.length !== 1 ? 's' : ''}`;

  // Header + sync banner render right away (also while loading), so the
  // page doesn't jump when the list arrives.
  return (
    <div className="bookmarks-page page-enter">
      <Helmet>
        <title>{pageSeo.bookmarks.title}</title>
        <meta name="description" content={pageSeo.bookmarks.description} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.bookmarks.path}`} />
      </Helmet>

      {/* Same width and side padding as the Surah and Juz pages (.container) */}
      <div className="container bp-inner">
        <Breadcrumb crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Bookmarks', href: pageSeo.bookmarks.path },
        ]} />

        <header className="bp-header">
          <h1>Your <span className="text-gold">Bookmarks</span></h1>
          <p className="text-muted bp-subtitle">{countText}</p>
        </header>

        {/* Sync status / invite */}
        {authStatus === 'loading' ? null : user ? (
          <p className="bp-sync-on">
            <IconCloudCheck size={17} stroke={1.9} aria-hidden="true" />
            Synced to your account and available on all your devices.
          </p>
        ) : configured && (
          <section className="star-card star-cta" aria-labelledby="bp-sync-title">
            <div className="star-row star-cta__main">
              <span className="star star--icon" aria-hidden="true"><IconCloudUp stroke={1.7} /></span>
              <div>
                <h2 id="bp-sync-title" className="star-card__title">Keep your bookmarks safe</h2>
                <p className="star-card__sub">Login to see your saved verses on every device.</p>
              </div>
            </div>
            <button type="button" className="btn btn-primary bp-sync-btn" onClick={openLogin}>Login</button>
          </section>
        )}

        {loading && (
          <div className="loading-center bp-loading" role="status" aria-label="Loading bookmarks">
            <div className="spinner" />
          </div>
        )}

        {/* Empty state */}
        {!loading && bookmarks.length === 0 && (
          <section className="star-card bp-empty">
            <span className="star star--icon" aria-hidden="true"><IconBookmark stroke={1.7} /></span>
            <h2>No bookmarks yet</h2>
            <p className="text-muted">While reading a Surah or Juz, press the Bookmark button on any verse to save it here.</p>
            <Link to="/surah" className="btn btn-primary">Browse Surahs</Link>
          </section>
        )}

        {/* Bookmark list */}
        {bookmarks.length > 0 && (
          <div className="bookmark-grid list-cards">
            {bookmarks.map((b) => {
              const label = b.surahName || `Surah ${b.surahNumber}`;
              const href = `/surah/${encodeURIComponent(b.surahName || b.surahNumber)}#verse-${b.verseNumber}`;
              const textPending = !b.arabicText && !b.translation;
              // Urdu still loading: hold the space instead of flashing English
              const urduPending = wantUrdu && !textPending && b.urduTranslation == null;
              const showUrduText = wantUrdu && !!b.urduTranslation;
              return (
                <article key={b._id} className="star-card bookmark-card">
                  {/* Surah / verse reference */}
                  <div className="bm-head">
                    <Link to={href} className="star-row bm-ref">
                      <span className="star" aria-hidden="true"><span>{b.verseNumber}</span></span>
                      <span className="bm-ref-text">
                        <span className="star-card__title">{label}</span>
                        <span className="star-card__sub">Verse {b.verseNumber}</span>
                      </span>
                    </Link>
                    {/* Saved bookmark; on hover/focus it shows "bookmark off" to make
                        clear that clicking removes it. */}
                    <button
                      type="button"
                      className="btn btn-ghost bm-delete"
                      onClick={() => removeBookmark(b._id)}
                      title="Remove bookmark"
                      aria-label={`Remove bookmark: ${label} verse ${b.verseNumber}`}
                    >
                      <IconBookmarkFilled className="bm-icon-saved" size={18} aria-hidden="true" />
                      <IconBookmarkOff className="bm-icon-remove" size={18} stroke={1.8} aria-hidden="true" />
                    </button>
                  </div>

                  {/* Text still loading (bookmark made on another device) */}
                  {textPending && (
                    <div className="bm-skeleton" aria-hidden="true">
                      <span /><span /><span />
                    </div>
                  )}

                  {/* Arabic and translation, clamped so the cards line up */}
                  {b.arabicText && (
                    <p className="bm-arabic" lang="ar" dir="rtl">{b.arabicText}</p>
                  )}
                  {urduPending ? (
                    <div className="bm-skeleton bm-skeleton--text" aria-hidden="true">
                      <span /><span />
                    </div>
                  ) : showUrduText ? (
                    <p className="bm-translation bm-translation--ur" lang="ur" dir="rtl">{b.urduTranslation}</p>
                  ) : b.translation && (
                    <p className="bm-translation">{b.translation}</p>
                  )}

                  {/* Date saved + go to verse */}
                  <div className="bm-foot">
                    <span className="bm-date">
                      Saved {new Date(b.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                    <Link to={href} className="btn btn-secondary bm-goto">
                      Read verse
                      <IconArrowRight size={16} stroke={2} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
