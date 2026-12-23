/**
 * pages/SurahView.jsx — Full Surah reader
 * Displays Arabic text, English translation, verse numbers,
 * audio player per verse, and bookmark button per verse.
 * Includes Previous/Next navigation.
 */

import { Fragment, useEffect, useState, useRef, useMemo } from "react";
import { useParams, Link, useLocation, Navigate } from "react-router-dom";
import api from "../lib/api";
import { resolveSurahSlug } from "../lib/surahSlug";
import NotFound from "./NotFound";
import { useBookmarks } from "../context/BookmarkContext";
import ReadingToolbar from "../components/ReadingToolbar";
import { useAudio } from "../context/AudioContext";
import { useQari } from "../context/QariContext";
import { queuePrefetch } from "../lib/audioCache";
import { Helmet } from "react-helmet-async";
import Breadcrumb from "../components/Breadcrumb";
import SurahFaqSection from "../components/SurahFaqSection";
import { getSurahFaqs } from "../data/surahFaqs";
import { getSurahSeo } from "../data/surahSeo";
import SurahIntro, { stripLinks } from "../components/SurahIntro";
import SurahSchema from "../components/seo/SurahSchema";
import { getSurahContent } from "../data/surah-content";
import { AYAH_PAGES, ayahPath } from "../data/ayahIndex";
import { getRevelationOrder } from "../data/surahRevelationOrder";
import { useReadingTimer } from "../hooks/useReadingTimer";
import { useReadingProgress } from "../hooks/useReadingProgress";
import useArabicFontSize from "../hooks/useArabicFontSize";
import useTranslationFontSize from "../hooks/useTranslationFontSize";
import useQuranScript, { verseHasIndopak } from "../hooks/useQuranScript";
import GoToVerse from "../components/GoToVerse";
import VerseActions from "../components/VerseActions";
import VerseToolbar from "../components/VerseToolbar";
import { scrollToVerse } from "../lib/scrollToVerse";
import "./SurahView.css";

// /surah/:id accepts any spelling of a Surah (old links and Google results
// use /surah/Ar-Rahman, /surah/Ya-Sin, /surah/55 …) and sends it to the
// canonical URL (/surah/Ar-Rahmaan), keeping the #verse hash. A name that
// matches no Surah gets the 404 page instead of a failed API call.
export default function SurahView() {
  const { id } = useParams();
  const location = useLocation();
  const slug = resolveSurahSlug(id);
  if (!slug) return <NotFound />;
  if (slug !== id) {
    return <Navigate replace to={{ pathname: `/surah/${slug}`, search: location.search, hash: location.hash }} />;
  }
  return <SurahReader />;
}

function SurahReader() {
  useReadingTimer(); // counts active time on this page toward the daily reading streak
  const { id } = useParams();
  const location = useLocation();
  const [surah, setSurah] = useState(() => {
    const activeReciter = (typeof localStorage !== "undefined" && localStorage.getItem('selectedReciter')) || 'alafasy';
    const checkMatch = (data) => {
      const isIdMatch = String(data.surahNumber) === id || data.surahName.toLowerCase() === id.toLowerCase();
      const isReciterMatch = (data.preloadedReciter || 'alafasy') === activeReciter;
      return isIdMatch && isReciterMatch;
    };
    if (typeof window !== "undefined" && window.__PRELOADED_SURAH_DATA__) {
      const data = window.__PRELOADED_SURAH_DATA__;
      if (checkMatch(data)) return data;
    }
    if (typeof document !== "undefined") {
      const scriptEl = document.getElementById("preloaded-surah-data");
      if (scriptEl) {
        try {
          const data = JSON.parse(scriptEl.textContent);
          if (checkMatch(data)) return data;
        } catch (e) {
          console.error("Error parsing preloaded surah data", e);
        }
      }
    }
    return null;
  });
  const [loading, setLoading] = useState(!surah);
  const [error, setError] = useState(null);
  // Bumped by the "Try again" button to rerun the fetch effect.
  const [retryCount, setRetryCount] = useState(0);

  // We'll use the ID from the URL for the API call,
  // and use surah.surahNumber for numeric logic once loaded.
  const surahNum = surah?.surahNumber || parseInt(id) || null;

  // Powers the homepage "Continue Reading" card — tracks which ayah the
  // user is currently viewing and saves it as their last reading position.
  const readingProgressItems = useMemo(() => {
    if (!surah?.verses?.length || !surahNum) return [];
    return surah.verses.map((v) => ({
      elementId: `verse-${v.number}`,
      surahNumber: surahNum,
      surahName: surah.surahName,
      ayahNumber: v.number,
      url: `/surah/${surahNum}#verse-${v.number}`,
    }));
  }, [surah, surahNum]);
  useReadingProgress(readingProgressItems);

  const [fontSize, setArabicFontSize] = useArabicFontSize();
  const [quranScript] = useQuranScript();

  const [translationFontSize, setTranslationFontSize] = useTranslationFontSize();

  // Index (in the playlist) of the verse whose "Ayah options" sheet is open
  const [activeMenu, setActiveMenu] = useState(null);
  // Per-verse translation reveal (used when global showTranslation is off)
  const [revealedVerses, setRevealedVerses] = useState(new Set());
  // Track which word is currently being played for visual highlight
  const [activeWordId, setActiveWordId] = useState(null);

  const toggleVerseTranslation = (e, verseNumber) => {
    e.stopPropagation();
    setRevealedVerses((prev) => {
      const next = new Set(prev);
      if (next.has(verseNumber)) next.delete(verseNumber);
      else next.add(verseNumber);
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
    setShowUr,
    setPreferredLanguage
  } = useAudio();
  // Latest playing verse, readable inside async fetch callbacks
  const currentVerseRef = useRef(currentVerse);
  currentVerseRef.current = currentVerse;
  const { reciter } = useQari();

  const { addBookmark, removeBookmark, isBookmarked, bookmarks } =
    useBookmarks();
  const topRef = useRef(null);

  // Ref to track the previous ID to differentiate between ID change vs Reciter change
  const prevIdRef = useRef(id);

  // Track currently playing word audio to prevent overlaps
  const wordAudioRef = useRef(null);

  const isInitialMount = useRef(true);

  useEffect(() => {
    const isIdChange = prevIdRef.current !== id;
    prevIdRef.current = id;

    const activeReciter = reciter || 'alafasy';
    const isPreloadedMatch = surah && 
      (String(surah.surahNumber) === id || surah.surahName.toLowerCase() === id.toLowerCase()) &&
      (surah.preloadedReciter || 'alafasy') === activeReciter;

    if (isInitialMount.current) {
      isInitialMount.current = false;
      if (isPreloadedMatch) {
        // If we currently have matching preloaded data on initial mount, skip the API call.
        return;
      }
    }

    // A new Surah shows the loader and stops recitation. A reciter change on
    // the same Surah refetches quietly in the background instead: the page
    // stays as it is and the current ayah keeps playing.
    // After a failed load (or a reciter change while a new Surah was still
    // loading) the previous Surah may still be in state: only a loaded copy
    // of *this* Surah allows the quiet background refetch.
    const showsThisSurah = !!surah && !error &&
      (String(surah.surahNumber) === id || surah.surahName.toLowerCase() === id.toLowerCase());
    const isReload = isIdChange || !showsThisSurah;
    if (isReload) {
      setLoading(true);
      setError(null);
      stop();
    }
    if (isIdChange) {
      topRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    if (wordAudioRef.current && isIdChange) {
      wordAudioRef.current.pause();
      wordAudioRef.current = null;
    }

    // lib/api.js already times out and retries network failures. Leaving the
    // page or switching Surah/reciter cancels this request, so a slow answer
    // for an earlier Surah can never replace the one now open.
    const controller = new AbortController();
    api.get(`/api/surah/${id}?reciter=${reciter}`, { signal: controller.signal })
      .then(({ data }) => {
        setSurah(data);
        setError(null);
        setLoading(false);
        if (isIdChange && !location.hash) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        // New reciter's audio for the rest of the playlist, if this Surah is playing
        if (!isIdChange) syncPlaylist(data, audioLanguage);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error("Failed to load Surah:", err);
        // A failed background refresh keeps the page that is already shown.
        if (isReload) setError("Couldn't load this Surah. Please check your connection and try again.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [id, reciter, retryCount]);

  // Recitation language: every verse already carries its Arabic, English and
  // Urdu audio, so nothing is refetched — only the playing playlist is
  // pointed at the new language (AudioContext switches the current ayah).
  const prevLangRef = useRef(audioLanguage);
  useEffect(() => {
    if (prevLangRef.current === audioLanguage) return;
    prevLangRef.current = audioLanguage;
    if (surah) syncPlaylist(surah, audioLanguage);
  }, [audioLanguage]);

  // Refresh the queued ayahs only while this Surah is the one playing.
  function syncPlaylist(data, lang) {
    if (!updatePlaylist || currentVerseRef.current?.surahNumber !== data.surahNumber) return;
    updatePlaylist(data.verses.map((v) => ({
      ...v,
      surahNumber: data.surahNumber,
      surahName: data.surahName,
      audio: lang === 'en' ? v.englishAudioUrl : lang === 'ur' ? v.urduAudioUrl : v.audioUrl,
    })));
  }

  // Auto-scroll on initial load if hash is present
  useEffect(() => {
    if (!loading && surah && location.hash) {
      const id = location.hash.replace("#", "");
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          scrollToVerse(el);
          // Add a temporary highlight effect
          el.classList.add("menu-open");
          setTimeout(() => el.classList.remove("menu-open"), 1500);
        }
      }, 150);
    }
  }, [loading, surah, location.hash]);

  // As soon as the Surah loads, quietly start downloading the first few
  // ayahs in the background — so by the time the user taps Play (either the
  // per-ayah button or the header "Play Surah" button), audio is already
  // cached and starts instantly instead of paying the CDN round-trip.
  useEffect(() => {
    if (!surah?.verses?.length) return;
    const lookahead = surah.verses.slice(0, 4).map((v) => {
      if (audioLanguage === "en") return v.englishAudioUrl || v.audioUrl;
      if (audioLanguage === "ur") return v.urduAudioUrl || v.audioUrl;
      return v.audioUrl;
    });
    queuePrefetch(lookahead);
  }, [surah, audioLanguage]);

  // Auto-scroll when currentVerse changes
  useEffect(() => {
    if (currentVerse && surah) {
      // Check if the playing verse belongs to this surah
      const isThisSurah = currentVerse.surahNumber === surahNum;
      if (isThisSurah) {
        const verseId = `verse-${currentVerse.number}`;
        const el = document.getElementById(verseId);
        if (el) {
          scrollToVerse(el);
        }
      }
    }
  }, [currentVerse, surah, surahNum]);

  function handleFontChange(delta) {
    setArabicFontSize(fontSize + delta);
  }

  function handleTranslationFontChange(delta) {
    setTranslationFontSize(translationFontSize + delta);
  }

  function handlePlayAllToggle() {
    if (!surah || !surah.verses.length) return;

    // Check if we are already playing this surah's playlist
    const isCurrentSurahPlaying =
      currentVerse?.surahNumber === surahNum && !currentVerse.isHQ;

    if (isCurrentSurahPlaying) {
      togglePlay();
    } else {
      // Reuse the same playlist array already built for the per-ayah buttons
      // (mappedPlaylist below) instead of rebuilding it — keeps this button
      // exactly as cheap to click as an individual ayah's play button.
      playPlaylist(mappedPlaylist, 0);
    }
  }

  async function handleBookmark(verse) {
    const alreadyBookmarked = isBookmarked(surahNum, verse.number);
    if (alreadyBookmarked) {
      // Find the bookmark id and remove it
      const bm = bookmarks.find(
        (b) => b.surahNumber === surahNum && b.verseNumber === verse.number,
      );
      if (bm) {
        await removeBookmark(bm._id);
      }
    } else {
      await addBookmark({
        surahNumber: surahNum,
        surahName: surah.surahName,
        verseNumber: verse.number,
        arabicText: verse.arabic,
        translation: verse.translation,
        urduTranslation: verse.urduTranslation,
      });
    }
  }

  // Turning a translation ON is also a statement of preference, so it's
  // recorded as one — that keeps this page and the navbar switcher in sync.
  // Turning one OFF just hides the text; the stored preference stays put.
  const toggleEn = () => {
    if (showEn) {
      setShowEn(false);
      return;
    }
    setPreferredLanguage("english", { applyAudio: false });
  };

  const toggleUr = () => {
    if (showUr) {
      setShowUr(false);
      return;
    }
    setPreferredLanguage("urdu", { applyAudio: false });
  };

  if (loading)
    return (
      <div className="loading-center">
        <Helmet encodeSpecialCharacters={false}>
          <title>{`Surah ${id} – Al-Quran Hub`}</title>
          <meta name="description" content={`Read and listen to Surah ${id} of the Holy Quran online with Arabic text, English translation, and audio recitation on Al-Quran Hub.`} />
          <link rel="canonical" href={`https://alquranhub.org/surah/${id}`} />
        </Helmet>
        <div className="spinner" />
        <p>Loading Surah…</p>
      </div>
    );
  if (error)
    return (
      <div className="loading-center">
        <Helmet encodeSpecialCharacters={false}>
          <title>{`Surah ${id} – Al-Quran Hub`}</title>
          <meta name="description" content={`Read and listen to Surah ${id} of the Holy Quran online on Al-Quran Hub.`} />
          <link rel="canonical" href={`https://alquranhub.org/surah/${id}`} />
        </Helmet>
        <p style={{ color: "var(--error)" }}>{error}</p>
        <button type="button" className="btn btn-primary" onClick={() => setRetryCount((n) => n + 1)}>
          Try again
        </button>
      </div>
    );

  const verses = surah.verses;

  // Pre-calculate mapped playlist for AudioPlayer
  const mappedPlaylist = verses.map(v => ({
    ...v,
    surahNumber: surahNum,
    surahName: surah.surahName,
    audio: audioLanguage === 'en' ? v.englishAudioUrl : audioLanguage === 'ur' ? v.urduAudioUrl : v.audioUrl
  }));
  const faqItems = getSurahFaqs(surahNum);

  const surahSeoData = surah ? getSurahSeo(surahNum, surah) : null;
  const pageTitle = surahSeoData ? surahSeoData.title : "Al-Quran Hub";
  const pageDescription = surahSeoData
    ? surahSeoData.description
    : "Read and listen to the Holy Quran online.";

  const surahContentData = getSurahContent(surah.surahName);

  // One URL per Surah: /surah/105, /surah/al-fil and /surah/Al-Fil all render
  // this page (shared and "Continue Reading" links use the number), so every
  // URL signal points at the slug the prerendered page lives at.
  const canonicalPath = `/surah/${surah.surahName}`;
  const canonicalUrl = `https://alquranhub.org${canonicalPath}`;

  // Juz this Surah falls in (Al-Baqara spans 1–3), linked under the title.
  const surahJuz = [...new Set(verses.map((v) => v.juz).filter(Boolean))];

  // Both FAQ sections that render on this page (SurahIntro's + SurahFaqSection's)
  // go into ONE FAQPage node — Google expects at most one FAQPage per page.
  const schemaFaqs = [
    ...faqItems,
    ...(surahContentData?.faqs || []).map((item) => ({
      question: stripLinks(item.question),
      answer: stripLinks(item.answer),
    })),
  ];

  return (
    <div
      className="surah-view page-enter"
      ref={topRef}
      style={{ "--arabic-font-size": `${fontSize}rem`, "--translation-font-size": `${translationFontSize}rem` }}
    >
      {surah && (() => {
        const cleanTitle = pageTitle.replace(/&amp;/g, '&');
        const cleanDescription = pageDescription.replace(/&amp;/g, '&');

        return (
        <>
        <Helmet encodeSpecialCharacters={false}>
          <title>{cleanTitle}</title>
          <meta name="description" content={cleanDescription} />
          <link rel="canonical" href={canonicalUrl} />
          <meta property="og:title" content={cleanTitle} />
          <meta property="og:description" content={cleanDescription} />
          <meta property="og:url" content={canonicalUrl} />
          <meta property="og:type" content="website" />
        </Helmet>
        <SurahSchema
          surah={{
            number: surahNum,
            slug: surah.surahName,
            englishName: surah.surahName,
            englishTranslation: surah.nameTranslation,
            arabicName: surah.arabicName,
            verseCount: surah.versesCount,
            revelationType: surah.revelation,
            revelationOrder: getRevelationOrder(surahNum),
            juzStart: verses[0]?.juz,
            juzEnd: verses[verses.length - 1]?.juz,
          }}
          faqs={schemaFaqs}
          pageTitle={cleanTitle}
          pageDescription={cleanDescription}
        />
        </>
        );
      })()}
      <div className="container">
        {/* ── Breadcrumb Navigation ───────────────────────── */}
        <Breadcrumb schema={false} crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Surahs', href: '/surah' },
          { label: surah.surahName, href: canonicalPath },
        ]} />

        {/* ── Surah Header ────────────────────────────────── */}
        <div className="sv-header">
          <div className="sv-header-info">
            <h1 className="sv-title-row">
              <span className="sv-title-en">{surah.surahName}</span>{" "}
              <span className="sv-arabic-name arabic" lang="ar" dir="rtl">{surah.arabicName}</span>
            </h1>
            <p className="sv-subtitle text-muted">
              {surah.nameTranslation} · {surah.revelation} · {surah.versesCount}{" "}
              verses
              {surahJuz.length > 0 && (
                <>
                  {" · "}
                  {surahJuz.map((j, i) => (
                    <Fragment key={j}>
                      {i > 0 && ", "}
                      <Link to={`/juz/${j}`} className="sv-juz-link">Juz {j}</Link>
                    </Fragment>
                  ))}
                </>
              )}
            </p>
          </div>
          <div className="sv-header-actions">
            <button
              className={`btn sv-play-btn ${isPlaying && currentVerse?.surahNumber === surahNum && !currentVerse.isHQ ? "btn-secondary" : "btn-primary"}`}
              onClick={handlePlayAllToggle}
            >
              {isPlaying &&
              currentVerse?.surahNumber === surahNum &&
              !currentVerse.isHQ
                ? "⏸ Pause"
                : "▶ Play"}
            </button>
          </div>
        </div>

        {/* ── Bismillah (except surah 1 & 9) ────────────── */}
        {surahNum !== 1 && surahNum !== 9 && (
          <div className="bismillah arabic" lang="ar" dir="rtl">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </div>
        )}

        {/* ── Reading controls ───────────────────────── */}
        <ReadingToolbar
          arabicSize={fontSize}
          onArabicSizeChange={handleFontChange}
          translationSize={translationFontSize}
          onTranslationSizeChange={handleTranslationFontChange}
          showEn={showEn}
          showUr={showUr}
          onToggleEn={toggleEn}
          onToggleUr={toggleUr}
        >
          {verses.length > 1 && (
            <GoToVerse total={verses.length} surahName={surah.surahName} />
          )}
        </ReadingToolbar>

        {/* ── Intro (above) + FAQ (below) around the verse list ── */}
        <SurahIntro
          intro={surahContentData?.intro}
          faqs={surahContentData?.faqs}
          related={surahContentData?.related}
          surahName={surah.surahName}
          pageUrl={canonicalUrl}
          schema={false}
        >
        {/* ── Verse list ──────────────────────────────────── */}
        <div className="verse-list">
          {verses.map((verse, index) => {
            const bookmarked = isBookmarked(surahNum, verse.number);
            // Matched by Surah + ayah, not audio URL, so it survives a language switch
            const isPlayingVerse = currentVerse?.surahNumber === surahNum && currentVerse?.number === verse.number;
            // IndoPak only when the whole verse has it; otherwise Uthmani.
            const showIndopak = quranScript === "indopak" && verseHasIndopak(verse);

            return (
              <div
                key={verse.number}
                className={`verse-card ${isPlayingVerse ? "active-playing" : ""}`}
                id={`verse-${verse.number}`}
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
                      shown: revealedVerses.has(verse.number),
                      onToggle: (e) => toggleVerseTranslation(e, verse.number),
                    } : null}
                  />
                  {/* Arabic text with Word-by-Word Audio */}
                  <div
                    className={`arabic verse-arabic${showIndopak ? " arabic--indopak" : ""}`}
                    lang="ar"
                    dir="rtl"
                    data-script={showIndopak ? "indopak" : quranScript === "indopak" ? "fallback" : "uthmani"}
                  >
                    {verse.words && verse.words.length > 0
                      ? verse.words.map((word) => {
                          // Play individual audio for this word
                          const playWordAudio = (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (word.audioUrl) {
                              // Stop any currently playing word audio
                              if (wordAudioRef.current) {
                                wordAudioRef.current.pause();
                                wordAudioRef.current.currentTime = 0;
                              }
                              setActiveWordId(word.id);
                              const audio = new Audio(word.audioUrl);
                              wordAudioRef.current = audio;
                              audio
                                .play()
                                .catch((err) =>
                                  console.error("Word audio failed:", err),
                                );
                              audio.onended = () => setActiveWordId(null);
                            }
                          };

                          // The space keeps words separate in the text itself (search
                          // engines, copy-paste, screen readers); visually the flex
                          // gap does the spacing and this whitespace is not rendered.
                          return (
                            <Fragment key={word.id || word.position}>
                              <span
                                className={`quran-word${activeWordId === word.id ? " quran-word--active" : ""}`}
                                onClick={playWordAudio}
                                title={word.translation?.text || ""}
                                style={{
                                  cursor: word.audioUrl ? "pointer" : "text",
                                }}
                              >
                                {showIndopak ? word.text_indopak : (word.text_uthmani || word.text)}
                              </span>{" "}
                            </Fragment>
                          );
                        })
                      : // Fallback if words aren't loaded or available
                        verse.arabic}
                    {/* IndoPak ayah-end marker: the font draws the ayah number
                        with its Ruku/Sajda signs. Shown exactly as received. */}
                    {showIndopak && (
                      <span className="quran-ayah-end">{verse.indopakEnd}</span>
                    )}
                  </div>

                  {/* Translations — shown if global toggle is on, OR this verse is individually revealed */}
                  {(showEn || showUr || revealedVerses.has(verse.number)) && (
                    <div className="translations-container" style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                      {(showEn || revealedVerses.has(verse.number)) && verse.translation && (
                        <p className="translation verse-translation" lang="en" style={{ margin: 0, color: 'var(--accent-gold)', fontSize: 'var(--translation-font-size, 1rem)', lineHeight: '1.8' }}>
                          {verse.translation}
                        </p>
                      )}
                      {(showUr || revealedVerses.has(verse.number)) && verse.urduTranslation && (
                        <p className="translation verse-translation-ur" lang="ur" dir="rtl" style={{ margin: 0, fontFamily: 'var(--font-urdu)', fontStyle: 'normal', textAlign: 'right', fontSize: 'calc(1rem * var(--urdu-scale, 1.6))', lineHeight: 'var(--urdu-line-height, 2.8)', color: 'var(--accent-gold)' }}>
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
        </SurahIntro>

        {/* "Ayah options" — one sheet for the whole page */}
        <VerseActions
          verse={activeMenu != null ? mappedPlaylist[activeMenu] : null}
          playlist={mappedPlaylist}
          index={activeMenu ?? -1}
          bookmarked={activeMenu != null && isBookmarked(surahNum, mappedPlaylist[activeMenu]?.number)}
          onBookmark={handleBookmark}
          onClose={() => setActiveMenu(null)}
        />

        {/* ── Links to the single ayah pages, for Surahs that have them ── */}
        {AYAH_PAGES[surahNum] && (
          <section className="sv-ayahs" aria-labelledby="sv-ayahs-title">
            <h2 id="sv-ayahs-title">{AYAH_PAGES[surahNum].commonName} Ayat by Ayat</h2>
            <p>Open an ayat to read its word by word meaning and explanation.</p>
            <ul>
              {AYAH_PAGES[surahNum].ayahs.map((a) => (
                <li key={a.number}>
                  <Link to={ayahPath(surahNum, a.number)}>Ayat {a.number}: {a.name}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── Prev / Next navigation ──────────────────────── */}
        {faqItems.length > 0 && (
          <SurahFaqSection
            title="Frequently Asked Questions"
            surahName={surah.surahName}
            items={faqItems}
          />
        )}
        {/* Real links (not onClick buttons) so crawlers can follow Surah to Surah */}
        <div className="sv-nav">
          {surah.surahNumber > 1 && surah.prevSurahSlug ? (
            <Link to={`/surah/${surah.prevSurahSlug}`} className="btn btn-secondary">
              ← Previous Surah
            </Link>
          ) : (
            <button className="btn btn-secondary" disabled>← Previous Surah</button>
          )}
          <Link to="/surah" className="btn btn-ghost">
            All Surahs
          </Link>
          {surah.surahNumber < 114 && surah.nextSurahSlug ? (
            <Link to={`/surah/${surah.nextSurahSlug}`} className="btn btn-secondary">
              Next Surah →
            </Link>
          ) : (
            <button className="btn btn-secondary" disabled>Next Surah →</button>
          )}
        </div>
      </div>
    </div>
  );
}
