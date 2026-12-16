/**
 * pages/JuzView.jsx — Full Juz reader
 * Similar to SurahView but groups verses by Surah within the Juz
 */

import { Fragment, useEffect, useState, useRef, useMemo } from 'react';
import { useParams, Link, useLocation, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import api from '../lib/api';
import NotFound from './NotFound';
import { useBookmarks } from '../context/BookmarkContext';
import ReadingToolbar from '../components/ReadingToolbar';
import { useAudio } from '../context/AudioContext';
import { useQari } from '../context/QariContext';
import Breadcrumb from '../components/Breadcrumb';
import SurahIntro from '../components/SurahIntro';
import { getJuzContent } from '../data/juz-content';
import { getJuzSeo, getParaName } from '../data/juzSeo';
import { useReadingTimer } from '../hooks/useReadingTimer';
import { useReadingProgress } from '../hooks/useReadingProgress';
import useArabicFontSize from '../hooks/useArabicFontSize';
import useQuranScript, { verseHasIndopak } from '../hooks/useQuranScript';
import { scrollToVerse } from '../lib/scrollToVerse';
import VerseActions from '../components/VerseActions';
import VerseToolbar from '../components/VerseToolbar';
import './JuzView.css';

// Build-time Juz data (scripts/prerender.js): window.__PRELOADED_JUZ_DATA__
// during the prerender itself, then the #preloaded-juz-data script in the page.
// Only used when it is this Juz and the visitor's reciter (the embedded audio
// is Alafasy's) — otherwise the page fetches as usual.
function readPreloadedJuz(juzNum) {
  const reciter = (typeof localStorage !== 'undefined' && localStorage.getItem('selectedReciter')) || 'alafasy';
  const matches = (data) => data?.juzNumber === juzNum && (data.preloadedReciter || 'alafasy') === reciter;
  if (typeof window !== 'undefined' && matches(window.__PRELOADED_JUZ_DATA__)) {
    return window.__PRELOADED_JUZ_DATA__;
  }
  if (typeof document !== 'undefined') {
    const el = document.getElementById('preloaded-juz-data');
    if (el) {
      try {
        const data = JSON.parse(el.textContent);
        if (matches(data)) return data;
      } catch (e) {
        console.error('Error parsing preloaded Juz data', e);
      }
    }
  }
  return null;
}

// /juz/:id is /juz/1 … /juz/30. Other forms that carry the number
// (/juz/01, /juz/para-5, /juz/juz-30) go to that URL, keeping the #verse
// hash; anything else gets the 404 page instead of a failed API call.
export default function JuzView() {
  const { id } = useParams();
  const location = useLocation();
  const digits = String(id).match(/\d+/);
  const juzNum = digits ? Number(digits[0]) : NaN;
  if (!(juzNum >= 1 && juzNum <= 30)) return <NotFound />;
  if (String(juzNum) !== id) {
    return <Navigate replace to={{ pathname: `/juz/${juzNum}`, search: location.search, hash: location.hash }} />;
  }
  return <JuzReader juzNum={juzNum} />;
}

function JuzReader({ juzNum }) {
  useReadingTimer(); // counts active time on this page toward the daily reading streak
  const location = useLocation();

  const [juz, setJuz] = useState(() => readPreloadedJuz(juzNum));
  const [loading, setLoading] = useState(() => !juz);
  const [error, setError] = useState(null);
  // Bumped by the "Try again" button to rerun the fetch effect.
  const [retryCount, setRetryCount] = useState(0);

  // Powers the homepage "Continue Reading" card — tracks which ayah the
  // user is currently viewing and saves it as their last reading position.
  const readingProgressItems = useMemo(() => {
    if (!juz?.verses?.length) return [];
    return juz.verses.map((v) => ({
      elementId: `verse-${v.surahNumber}:${v.number}`,
      surahNumber: v.surahNumber,
      surahName: v.surahName,
      ayahNumber: v.number,
      url: `/surah/${v.surahNumber}#verse-${v.number}`,
    }));
  }, [juz]);
  useReadingProgress(readingProgressItems);

  const [fontSize, setArabicFontSize] = useArabicFontSize();
  const [quranScript] = useQuranScript();

  const [translationFontSize, setTranslationFontSize] = useState(() => {
    return parseFloat(localStorage.getItem('translationFontSize')) || 1.0;
  });

  // Index (in the playlist) of the verse whose "Ayah options" sheet is open
  const [activeMenu, setActiveMenu] = useState(null);
  // Per-verse translation reveal (used when global showTranslation is off)
  const [revealedVerses, setRevealedVerses] = useState(new Set());
  // Track which word is currently being played for visual highlight
  const [activeWordId, setActiveWordId] = useState(null);

  const toggleVerseTranslation = (e, uid) => {
    e.stopPropagation();
    setRevealedVerses(prev => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };
  const openMenu = (e, verseIndex) => {
    e.stopPropagation();
    setActiveMenu(verseIndex);
  };

  const {
    currentVerse,
    isPlaying,
    playPlaylist,
    updatePlaylist,
    togglePlay,
    stop,
    audioLanguage,
    setAudioLanguage,
    showEn,
    setShowEn,
    showUr,
    setShowUr
  } = useAudio();
  // Latest playing verse, readable inside async fetch callbacks
  const currentVerseRef = useRef(currentVerse);
  currentVerseRef.current = currentVerse;
  const { reciter } = useQari();
  const { addBookmark, removeBookmark, isBookmarked, bookmarks } = useBookmarks();
  const topRef = useRef(null);

  const prevJuzRef = useRef(juzNum);

  // Track currently playing word audio to prevent overlaps
  const wordAudioRef = useRef(null);

  const isInitialMount = useRef(true);

  useEffect(() => {
    const isJuzChange = prevJuzRef.current !== juzNum;
    prevJuzRef.current = juzNum;

    // Landed on a prerendered Juz with matching data: it is already on screen.
    if (isInitialMount.current) {
      isInitialMount.current = false;
      if (juz && juz.juzNumber === juzNum && (juz.preloadedReciter || 'alafasy') === reciter) return;
    }

    // A reciter change on the same Juz refetches quietly (no loader, audio
    // keeps playing); a new Juz, or one that failed or hasn't loaded yet,
    // shows the loader.
    const isReload = isJuzChange || !juz || juz.juzNumber !== juzNum || !!error;
    if (isReload) {
      setLoading(true);
      setError(null);
      stop(); // Stop audio only on juz change
      topRef.current?.scrollIntoView({ behavior: 'smooth' });
    }

    if (wordAudioRef.current && isJuzChange) {
      wordAudioRef.current.pause();
      wordAudioRef.current = null;
    }

    // lib/api.js already times out and retries network failures. Leaving the
    // page or switching Juz/reciter cancels this request, so a slow answer for
    // an earlier Juz can never replace the one now open.
    const controller = new AbortController();
    api.get(`/api/juz/${juzNum}?reciter=${reciter}`, { signal: controller.signal })
      .then(({ data }) => {
        setJuz(data);
        setError(null);
        setLoading(false);
        if (!isJuzChange) syncPlaylist(data, audioLanguage);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Failed to load Juz:', err);
        if (isReload) setError("Couldn't load this Juz. Please check your connection and try again.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [juzNum, reciter, retryCount]);

  // Recitation language: every verse already has its Arabic, English and Urdu
  // audio, so nothing is refetched — only the playing playlist is updated.
  const prevLangRef = useRef(audioLanguage);
  useEffect(() => {
    if (prevLangRef.current === audioLanguage) return;
    prevLangRef.current = audioLanguage;
    if (juz) syncPlaylist(juz, audioLanguage);
  }, [audioLanguage]);

  // Refresh the queued ayahs only while this Juz is the one playing.
  function syncPlaylist(data, lang) {
    const playing = currentVerseRef.current;
    if (!updatePlaylist || !playing) return;
    const inThisJuz = data.verses.some((v) => v.surahNumber === playing.surahNumber && v.number === playing.number);
    if (!inThisJuz) return;
    updatePlaylist(data.verses.map((v) => ({
      ...v,
      audio: lang === 'en' ? v.englishAudioUrl : lang === 'ur' ? v.urduAudioUrl : v.audioUrl,
    })));
  }

  // Auto-scroll on initial load if hash is present
  useEffect(() => {
    if (!loading && juz && location.hash) {
      const id = location.hash.replace('#', '');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          scrollToVerse(el);
          el.classList.add('menu-open');
          setTimeout(() => el.classList.remove('menu-open'), 1500);
        }
      }, 150);
    }
  }, [loading, juz, location.hash]);

  // Auto-scroll when currentVerse changes
  useEffect(() => {
    if (currentVerse && juz) {
      // Check if the playing verse belongs to this juz
      const belongsToThisJuz = juz.verses.some(v => v.surahNumber === currentVerse.surahNumber && v.number === currentVerse.number);
      if (belongsToThisJuz) {
        const verseId = `verse-${currentVerse.surahNumber}:${currentVerse.number}`;
        const el = document.getElementById(verseId);
        if (el) {
          scrollToVerse(el);
        }
      }
    }
  }, [currentVerse, juz]);



  function handleFontChange(delta) {
    setArabicFontSize(fontSize + delta);
  }

  function handleTranslationFontChange(delta) {
    setTranslationFontSize((prev) => {
      const newSize = Math.min(Math.max(parseFloat((prev + delta).toFixed(1)), 0.8), 2.0);
      localStorage.setItem('translationFontSize', newSize);
      return newSize;
    });
  }

  function handlePlayAllToggle() {
    if (!juz || !juz.verses.length) return;

    // Simplification: Check if playing this juz already
    const isThisJuzPlaying = juz.verses.some(v => v.surahNumber === currentVerse?.surahNumber && v.number === currentVerse?.number);

    if (isThisJuzPlaying) {
      togglePlay();
    } else {
      const playlistVerses = juz.verses.map(v => ({
        ...v,
        audio: audioLanguage === 'en' ? v.englishAudioUrl : audioLanguage === 'ur' ? v.urduAudioUrl : v.audioUrl
      }));
      playPlaylist(playlistVerses, 0);
    }
  }

  async function handleBookmark(verse) {
    const alreadyBookmarked = isBookmarked(verse.surahNumber, verse.number);
    if (alreadyBookmarked) {
      const bm = bookmarks.find((b) => b.surahNumber === verse.surahNumber && b.verseNumber === verse.number);
      if (bm) { await removeBookmark(bm._id); }
    } else {
      await addBookmark({
        surahNumber: verse.surahNumber,
        surahName: verse.surahName,
        verseNumber: verse.number,
        arabicText: verse.arabic,
        translation: verse.translation,
      });
    }
  }

  const toggleEn = () => setShowEn((prev) => !prev);
  const toggleUr = () => setShowUr((prev) => !prev);

  const juzSeoData = getJuzSeo(juzNum);

  if (loading) return (
    <div className="loading-center">
      <Helmet encodeSpecialCharacters={false}>
        <title>{juzSeoData.title}</title>
        <meta name="description" content={juzSeoData.description} />
        <link rel="canonical" href={`https://alquranhub.org/juz/${juzNum}`} />
      </Helmet>
      <div className="spinner" />
      <p>Loading Juz…</p>
    </div>
  );
  if (error) return (
    <div className="loading-center">
      <Helmet encodeSpecialCharacters={false}>
        <title>{juzSeoData.title}</title>
        <meta name="description" content={juzSeoData.description} />
        <link rel="canonical" href={`https://alquranhub.org/juz/${juzNum}`} />
      </Helmet>
      <p style={{ color: 'var(--error)' }}>{error}</p>
      <button type="button" className="btn btn-primary" onClick={() => setRetryCount((n) => n + 1)}>
        Try again
      </button>
    </div>
  );

  const verses = juz.verses;

  // Pre-calculate mapped playlist for AudioPlayer
  const mappedPlaylist = verses.map(v => ({
    ...v,
    audio: audioLanguage === 'en' ? v.englishAudioUrl : audioLanguage === 'ur' ? v.urduAudioUrl : v.audioUrl
  }));

  // Group verses by surah for nicer rendering
  const groups = [];
  let current = null;
  for (const v of verses) {
    if (!current || current.surahNumber !== v.surahNumber) {
      current = { surahNumber: v.surahNumber, surahName: v.surahName, arabicName: v.arabicSurahName, verses: [] };
      groups.push(current);
    }
    current.verses.push(v);
  }

  const jvTitle = juzSeoData.title;
  const jvDescription = juzSeoData.description;
  const jvUrl = `https://alquranhub.org/juz/${juzNum}`;

  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": jvTitle,
    "url": jvUrl,
    "description": jvDescription,
    "inLanguage": "ar"
  };

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": `Surahs in Juz ${juzNum}`,
    "itemListElement": groups.map((group, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "url": `https://alquranhub.org/surah/${group.surahName}`,
      "name": `Surah ${group.surahName}`
    }))
  };

  return (
    <div
      className="juz-view page-enter"
      ref={topRef}
      style={{ '--arabic-font-size': `${fontSize}rem`, '--translation-font-size': `${translationFontSize}rem` }}
    >
      <Helmet encodeSpecialCharacters={false}>
        <title>{jvTitle}</title>
        <meta name="description" content={jvDescription} />
        <link rel="canonical" href={jvUrl} />
        <meta property="og:title" content={jvTitle} />
        <meta property="og:description" content={jvDescription} />
        <meta property="og:url" content={jvUrl} />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">
          {JSON.stringify(webPageSchema)}
        </script>
        <script type="application/ld+json">
          {JSON.stringify(itemListSchema)}
        </script>
      </Helmet>
      <div className="container">
        {/* ── Breadcrumb Navigation ───────────────────────── */}
        <Breadcrumb crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Juz', href: '/juz' },
          { label: `Juz ${juzNum}`, href: `/juz/${juzNum}` },
        ]} />

        {/* Header */}
        <div className="jv-header">
          <div className="jv-header-info">
            <div className="jv-title-row">
              <h1>Juz {juzNum}</h1>
            </div>
            <p className="jv-subtitle text-muted">
              {getParaName(juzNum) ? `Para ${juzNum} (${getParaName(juzNum)}) · ` : ''}{juz.totalVerses} verses
            </p>
          </div>
          <button
            className={`btn jv-play-btn ${isPlaying && juz?.verses.some(v => v.surahNumber === currentVerse?.surahNumber && v.number === currentVerse?.number) ? 'btn-secondary' : 'btn-primary'}`}
            onClick={handlePlayAllToggle}
          >
            {isPlaying && juz?.verses.some(v => v.surahNumber === currentVerse?.surahNumber && v.number === currentVerse?.number) ? '⏸ Pause' : '▶ Play'}
          </button>
        </div>

        {/* Reading controls */}
        <ReadingToolbar
          arabicSize={fontSize}
          onArabicSizeChange={handleFontChange}
          translationSize={translationFontSize}
          onTranslationSizeChange={handleTranslationFontChange}
          showEn={showEn}
          showUr={showUr}
          onToggleEn={toggleEn}
          onToggleUr={toggleUr}
        />

        {/* ── Intro (above verses, unique editorial content for SEO) ── */}
        <SurahIntro
          intro={getJuzContent(juzNum)?.intro}
          faqs={getJuzContent(juzNum)?.faqs}
          surahName={`Juz ${juzNum}`}
          pageUrl={jvUrl}
        >

        {/* Surah groups */}
        {groups.map((group) => (
          <div key={group.surahNumber} className="juz-surah-group">
            <div className="juz-surah-header">
              <Link to={`/surah/${group.surahName}`} className="juz-surah-link">
                {group.surahNumber}. {group.surahName}
              </Link>
              <span className="arabic" style={{ fontSize: '1.2rem', color: 'var(--accent-gold)', opacity: 0.8 }}>
                {group.arabicName}
              </span>
            </div>

            {group.verses.map((verse, idx) => {
              const verseUid = `${verse.surahNumber}:${verse.number}`;
              const bookmarked = isBookmarked(verse.surahNumber, verse.number);
              // Matched by Surah + ayah, not audio URL, so it survives a language switch
              const isPlayingVerse = currentVerse?.surahNumber === verse.surahNumber && currentVerse?.number === verse.number;
              // IndoPak only when the whole verse has it; otherwise Uthmani.
              const showIndopak = quranScript === 'indopak' && verseHasIndopak(verse);

              // Find the index of this verse in the current filtered verses array
              const index = verses.indexOf(verse);

              return (
                <div
                  key={verseUid}
                  className={`verse-card jv-verse ${isPlayingVerse ? 'active-playing' : ''}`}
                  id={`verse-${verseUid}`}
                >

                  <div className="verse-card-main">
                    {/* Top bar: ayah number + Play, Bookmark, Copy, Share, More (responsive) */}
                    <VerseToolbar
                      verse={mappedPlaylist[index]}
                      playlist={mappedPlaylist}
                      index={index}
                      bookmarked={bookmarked}
                      onBookmark={handleBookmark}
                      onMore={(e) => openMenu(e, index)}
                      translationToggle={!showEn && !showUr ? {
                        shown: revealedVerses.has(verseUid),
                        onToggle: (e) => toggleVerseTranslation(e, verseUid),
                      } : null}
                    />
                    {/* Arabic text with Word-by-Word Audio */}
                    <div
                      className={`arabic verse-arabic${showIndopak ? ' arabic--indopak' : ''}`}
                      lang="ar"
                      dir="rtl"
                      data-script={showIndopak ? 'indopak' : quranScript === 'indopak' ? 'fallback' : 'uthmani'}
                    >
                      {verse.words && verse.words.length > 0 ? (
                        verse.words.map((word) => {
                          const playWordAudio = (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (word.audioUrl) {
                              if (wordAudioRef.current) {
                                wordAudioRef.current.pause();
                                wordAudioRef.current.currentTime = 0;
                              }
                              setActiveWordId(word.id);
                              const audio = new Audio(word.audioUrl);
                              wordAudioRef.current = audio;
                              audio.play().catch(err => console.error('Word audio failed:', err));
                              audio.onended = () => setActiveWordId(null);
                            }
                          };

                          // The space keeps words separate in the text itself (search
                          // engines, copy-paste, screen readers); visually the flex
                          // gap does the spacing and this whitespace is not rendered.
                          return (
                            <Fragment key={word.id || word.position}>
                              <span
                                className={`quran-word${activeWordId === word.id ? ' quran-word--active' : ''}`}
                                onClick={playWordAudio}
                                title={word.translation?.text || ''}
                                style={{ cursor: word.audioUrl ? 'pointer' : 'text' }}
                              >
                                {showIndopak ? word.text_indopak : (word.text_uthmani || word.text)}
                              </span>{' '}
                            </Fragment>
                          );
                        })
                      ) : (
                        verse.arabic
                      )}
                      {/* IndoPak ayah-end marker: the font draws the ayah number
                          with its Ruku/Sajda signs. Shown exactly as received. */}
                      {showIndopak && (
                        <span className="quran-ayah-end">{verse.indopakEnd}</span>
                      )}
                    </div>

                    {/* Translations — shown if global toggle is on, OR this verse is individually revealed */}
                    {(showEn || showUr || revealedVerses.has(verseUid)) && (
                      <div className="translations-container" style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                        {(showEn || revealedVerses.has(verseUid)) && verse.translation && (
                          <p className="translation verse-translation" style={{ margin: 0, color: 'var(--accent-gold)', fontSize: 'var(--translation-font-size, 1rem)', lineHeight: '1.8' }}>
                            {verse.translation}
                          </p>
                        )}
                        {(showUr || revealedVerses.has(verseUid)) && verse.urduTranslation && (
                          <p className="translation verse-translation-ur" dir="rtl" style={{ margin: 0, fontFamily: 'var(--font-urdu)', fontStyle: 'normal', textAlign: 'right', fontSize: `calc(var(--translation-font-size, 1rem) * var(--urdu-scale, 1.6))`, lineHeight: 'var(--urdu-line-height, 2.8)', color: 'var(--accent-gold)' }}>
                            {verse.urduTranslation}
                          </p>
                        )}
                      </div>
                    )}

                  </div>
                </div>
              );
            })}
          </div>
        ))}

        </SurahIntro>

        {/* "Ayah options" — one sheet for the whole page */}
        <VerseActions
          verse={activeMenu != null ? mappedPlaylist[activeMenu] : null}
          playlist={mappedPlaylist}
          index={activeMenu ?? -1}
          bookmarked={activeMenu != null && isBookmarked(mappedPlaylist[activeMenu]?.surahNumber, mappedPlaylist[activeMenu]?.number)}
          onBookmark={handleBookmark}
          onClose={() => setActiveMenu(null)}
        />

        {/* Prev/Next — real links (not onClick buttons) so crawlers can follow them */}
        <div className="sv-nav">
          {juzNum > 1
            ? <Link to={`/juz/${juzNum - 1}`} className="btn btn-secondary">← Previous Juz</Link>
            : <button className="btn btn-secondary" disabled>← Previous Juz</button>}
          <Link to="/juz" className="btn btn-ghost">All Juz</Link>
          {juzNum < 30
            ? <Link to={`/juz/${juzNum + 1}`} className="btn btn-secondary">Next Juz →</Link>
            : <button className="btn btn-secondary" disabled>Next Juz →</button>}
        </div>
      </div>


    </div>
  );
}
