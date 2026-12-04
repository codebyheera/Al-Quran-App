/**
 * components/VerseOfDay.jsx — Verse of the Day card (homepage, Prayer Times,
 * and the /verse-of-the-day page).
 *
 * • The verse comes from a curated list (data/verseOfDay.js) by the visitor's
 *   *local* date, so it changes at their midnight and everyone sees the same
 *   verse on the same date. Data is a small static file (public/votd/<i>.json)
 *   built by scripts/build-verse-of-day.js: no API call, served from the CDN.
 * • Arabic is always Uthmani (MeQuran font). The IndoPak font's permission
 *   covers the Surah and Juz pages only, so it is never used here, whatever
 *   the visitor's script setting.
 * • Translation language follows the visitor's site preference (Urdu if they
 *   chose Urdu), and their choice here is remembered.
 * • Play (recitation), share as text / link / image, copy, a daily streak,
 *   and "more verses" to explore beyond today's.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import useHijriDate from '../hooks/useHijriDate';
import { loadPlayableSrc } from '../lib/audioCache';
import { copyText } from '../lib/verseShare';
import { getSurah } from '../data/surahIndex';
import {
  VOTD_LIST, VOTD_THEMES, votdIndexForDate, localDateKey,
} from '../data/verseOfDay';
import { getTopicByTheme, topicPath, TOPICS_PATH } from '../data/quranTopics';
import styles from './VerseOfDay.module.css';

const SITE = 'https://alquranhub.org';

/* ── Icons ─────────────────────────────────────────────────── */
const svg = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

const MoonIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" {...svg} aria-hidden="true">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);
const BookIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...svg} aria-hidden="true">
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  </svg>
);
const ShareIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" {...svg} aria-hidden="true">
    <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </svg>
);
const CopyIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" {...svg} aria-hidden="true">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);
const ShuffleIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" {...svg} aria-hidden="true">
    <polyline points="16 3 21 3 21 8" /><line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" /><line x1="15" y1="15" x2="21" y2="21" /><line x1="4" y1="4" x2="9" y2="9" />
  </svg>
);
const PlayIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>
);
const StopIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
);
const ImageIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" {...svg} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
  </svg>
);
const LinkIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" {...svg} aria-hidden="true">
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
);
const WhatsAppIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
  </svg>
);
const XIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  </svg>
);
const FacebookIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07" />
  </svg>
);

/* ── Constants & helpers ─────────────────────────────────────── */
const LANG_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'ur', label: 'اردو' },
  { value: 'id', label: 'Indonesia' },
  { value: 'fr', label: 'Français' },
];
const LANG_KEY = 'votdLang';
const STREAK_KEY = 'votdStreak';

/** themeId → list indexes, and the themes in order of how many verses they have. */
const THEME_INDEXES = VOTD_LIST.reduce((acc, e, i) => {
  (acc[e.theme] ||= []).push(i);
  return acc;
}, {});
const THEME_ORDER = Object.keys(VOTD_THEMES)
  .filter((id) => THEME_INDEXES[id]?.length >= 2)
  .sort((a, b) => THEME_INDEXES[b].length - THEME_INDEXES[a].length);

function lsGet(key) { try { return localStorage.getItem(key); } catch { return null; } }
function lsSet(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } }

function initialLang() {
  const saved = lsGet(LANG_KEY);
  if (LANG_OPTIONS.some((o) => o.value === saved)) return saved;
  return lsGet('preferredLanguage') === 'urdu' || lsGet('showUr') === 'true' ? 'ur' : 'en';
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[d]);

/** Records today's visit; returns { count, best }. A missed day resets to 1. */
function recordStreak(todayKey, yesterdayKey) {
  let s = { last: '', count: 0, best: 0 };
  try { s = { ...s, ...JSON.parse(lsGet(STREAK_KEY) || '{}') }; } catch { /* corrupt → reset */ }
  if (s.last !== todayKey) {
    s.count = s.last === yesterdayKey ? s.count + 1 : 1;
    s.last = todayKey;
    s.best = Math.max(s.best || 0, s.count);
    lsSet(STREAK_KEY, JSON.stringify(s));
  }
  return { count: s.count, best: s.best };
}

/**
 * Verse data baked in at build time (scripts/prerender.js) for the
 * /verse-of-the-day snapshot: window.__PRELOADED_VOTD__ during the build
 * render, the #preloaded-votd script in the browser. Used only when it is the
 * visitor's own today's verse; otherwise the card fetches its file.
 */
function getPreloadedVotd(index) {
  const fromWindow = typeof window !== 'undefined' ? window.__PRELOADED_VOTD__ : null;
  if (fromWindow?.index === index) return fromWindow;
  if (typeof document !== 'undefined') {
    const el = document.getElementById('preloaded-votd');
    if (el) {
      try {
        const json = JSON.parse(el.textContent);
        if (json?.index === index) return json;
      } catch { /* fetch instead */ }
    }
  }
  return null;
}

const topicFor = (themeId) => getTopicByTheme(themeId);

const surahLink = (data) => `/surah/${data.surahName}#verse-${data.from}`;
const refLabel = (data) => `${data.surahName} ${data.ref}`;

/* ── Component ──────────────────────────────────────────────── */
/**
 * @param {'home'|'page'} variant  'page' shows the recent-verses archive and
 *                                 no "past verses" link.
 * @param {string} hijriDate       Optional pre-computed Hijri date.
 */
const VerseOfDay = ({ hijriDate, variant = 'home' }) => {
  const isPage = variant === 'page';
  const today = useMemo(() => new Date(), []);
  const todayIndex = useMemo(() => votdIndexForDate(today), [today]);

  const [index, setIndex] = useState(todayIndex);
  const [lang, setLangState] = useState(initialLang);
  const preloaded = useRef(undefined);
  if (preloaded.current === undefined) preloaded.current = getPreloadedVotd(todayIndex);
  const [data, setData] = useState(() => preloaded.current);
  const [loading, setLoading] = useState(() => !preloaded.current);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [showTranslit, setShowTranslit] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [playingVerse, setPlayingVerse] = useState(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [streak, setStreak] = useState(null);
  const [exploreTheme, setExploreTheme] = useState(null);
  const [toast, setToast] = useState({ msg: '', key: 0 });

  const { hijri: computedHijri, gregorianShort: gregorianDate } = useHijriDate();

  const cardRef = useRef(null);
  const shareRef = useRef(null);
  const langRef = useRef(null);
  const toastTimer = useRef(null);
  const audioRef = useRef(null);
  const playToken = useRef(0);

  const isToday = index === todayIndex;

  const setLang = (value) => { setLangState(value); lsSet(LANG_KEY, value); };

  const showToast = useCallback((msg) => {
    setToast((t) => ({ msg, key: t.key + 1 }));
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, msg: '' })), 3000);
  }, []);

  /* ── Audio ── */
  const stopAudio = useCallback(() => {
    playToken.current += 1;
    const a = audioRef.current;
    if (a) {
      a.onended = null;
      a.onerror = null;
      a.pause();
      if (a.src.startsWith('blob:')) URL.revokeObjectURL(a.src);
    }
    audioRef.current = null;
    setPlayingVerse(null);
  }, []);

  const playFrom = useCallback(async (verses, i, token) => {
    if (token !== playToken.current) return;
    const v = verses[i];
    if (!v) { stopAudio(); return; }
    setPlayingVerse(v.n);
    const { src } = await loadPlayableSrc(v.audio);
    if (token !== playToken.current) {
      if (src.startsWith('blob:')) URL.revokeObjectURL(src);
      return;
    }
    const a = new Audio(src);
    audioRef.current = a;
    const fail = () => {
      if (token !== playToken.current) return;
      stopAudio();
      showToast('Could not play the recitation');
    };
    a.onended = () => {
      if (src.startsWith('blob:')) URL.revokeObjectURL(src);
      playFrom(verses, i + 1, token);
    };
    a.onerror = fail;
    try { await a.play(); } catch (err) { if (err?.name !== 'AbortError') fail(); }
  }, [showToast, stopAudio]);

  const togglePlay = () => {
    if (!data) return;
    if (playingVerse !== null) { stopAudio(); return; }
    stopAudio();
    playFrom(data.verses, 0, playToken.current);
  };

  useEffect(() => () => { stopAudio(); clearTimeout(toastTimer.current); }, [stopAudio]);

  /* ── Load the verse file ── */
  useEffect(() => {
    // Today's verse came with the page: nothing to fetch (only the first time).
    if (preloaded.current && preloaded.current.index === index && retry === 0) {
      preloaded.current = null;
      return undefined;
    }
    let cancelled = false;
    stopAudio();
    setLoading(true);
    setError(false);
    fetch(`/votd/${index}.json`)
      .then((res) => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); })
      .then((json) => { if (!cancelled) setData(json); })
      .catch(() => { if (!cancelled) setError(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [index, retry, stopAudio]);

  /* ── Streak: counted once today's verse has been shown ── */
  useEffect(() => {
    if (!data || data.index !== todayIndex || streak) return;
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    setStreak(recordStreak(localDateKey(today), localDateKey(y)));
  }, [data, todayIndex, today, streak]);

  /* ── Close popovers on outside click / Escape ── */
  useEffect(() => {
    const onDown = (e) => {
      if (shareRef.current && !shareRef.current.contains(e.target)) setShareOpen(false);
      if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') { setShareOpen(false); setLangOpen(false); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  /* ── Derived text ── */
  const isRtl = lang === 'ur';
  const multi = data ? data.verses.length > 1 : false;
  const translation = data ? data.verses.map((v) => v[lang]).join(' ') : '';
  const arabicPlain = data
    ? data.verses.map((v) => `${v.arabic} ﴿${toArabicDigits(v.n)}﴾`).join(' ')
    : '';
  const theme = data ? VOTD_THEMES[data.theme] : null;
  const fullLink = data ? `${SITE}${surahLink(data)}` : SITE;

  const shareText = () => `${arabicPlain}\n\n${translation}\n\n— ${refLabel(data)}\n${fullLink}`;

  /* ── Actions ── */
  const handleCopy = async () => {
    if (!data) return;
    showToast((await copyText(shareText())) ? 'Ayah copied!' : 'Could not copy');
  };

  const handleCopyLink = async () => {
    setShareOpen(false);
    showToast((await copyText(fullLink)) ? 'Link copied!' : 'Could not copy');
  };

  const openWindow = (url) => { window.open(url, '_blank', 'noopener,noreferrer'); setShareOpen(false); };

  const handleWhatsApp = () => openWindow(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText())}`);

  const handleX = () => {
    const max = 200;
    const t = translation.length > max ? `${translation.slice(0, max).replace(/\s+\S*$/, '')}…` : translation;
    openWindow(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${t}\n— ${refLabel(data)}`)}&url=${encodeURIComponent(fullLink)}`);
  };

  const handleFacebook = () => openWindow(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fullLink)}`);

  const handleNativeShare = async () => {
    setShareOpen(false);
    try {
      await navigator.share({ title: `${refLabel(data)} — Al-Quran Hub`, text: `${translation}\n— ${refLabel(data)}`, url: fullLink });
    } catch { /* cancelled */ }
  };

  const handleImage = async () => {
    if (!data || imageBusy) return;
    setShareOpen(false);
    setImageBusy(true);
    try {
      const { renderVerseImage, shareOrDownloadImage } = await import('../lib/verseImage');
      const blob = await renderVerseImage({
        arabic: arabicPlain,
        translation,
        rtl: isRtl,
        reference: `Surah ${refLabel(data)}`,
        label: isToday ? 'VERSE OF THE DAY' : 'AL-QURAN HUB',
      });
      const result = await shareOrDownloadImage(blob, `quran-${data.ref.replace(/[:]/g, '-')}.png`, {
        title: refLabel(data),
        text: fullLink,
      });
      if (result === 'downloaded') showToast('Image saved!');
    } catch {
      showToast('Could not create the image');
    } finally {
      setImageBusy(false);
    }
  };

  const scrollToCard = () => {
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleMore = () => {
    if (VOTD_LIST.length < 2) return;
    let next = index;
    while (next === index || next === todayIndex) next = Math.floor(Math.random() * VOTD_LIST.length);
    setExploreTheme(null);
    setIndex(next);
  };

  /** Random verse on a theme (never the one showing, nor today's). */
  const handleTheme = (themeId) => {
    const pool = THEME_INDEXES[themeId]?.filter((i) => i !== index && i !== todayIndex) || [];
    if (!pool.length) return;
    setExploreTheme(themeId);
    setIndex(pool[Math.floor(Math.random() * pool.length)]);
    scrollToCard();
  };

  const backToToday = () => { setExploreTheme(null); setIndex(todayIndex); };

  /* ── Archive (page variant): the 7 days before today ── */
  const archive = useMemo(() => {
    if (!isPage) return [];
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (i + 1));
      const idx = votdIndexForDate(d);
      return { key: localDateKey(d), date: d, idx, entry: VOTD_LIST[idx] };
    });
  }, [isPage, today]);

  const canNativeShare = typeof navigator !== 'undefined' && !!navigator.share;

  // On its own page the H1 already says "Verse of the Day", so the card's
  // heading names what it shows instead of repeating it.
  const cardTitle = !isPage ? 'Verse of the Day' : isToday ? "Today's Ayah" : 'Selected Ayah';
  const exploreLabel = exploreTheme
    ? `Theme: ${isRtl ? VOTD_THEMES[exploreTheme].ur : VOTD_THEMES[exploreTheme].en}`
    : 'Exploring another verse';

  return (
    <>
    <div className={styles.container} ref={cardRef}>
      {/* ── Header ── */}
      <div className={styles.headerRow}>
        <div className={styles.headerLeft}>
          <h2 className={styles.title}>{cardTitle}</h2>
          {streak && streak.count >= 2 && (
            <span className={styles.streakChip} title={`Best: ${streak.best} days`}>
              🔥 {isRtl ? `مسلسل ${streak.count} دن` : `${streak.count}-day streak`}
            </span>
          )}
        </div>
        <span className={styles.dateChip}><MoonIcon /> {hijriDate || computedHijri} · {gregorianDate}</span>
      </div>

      {/* ── Controls ── */}
      <div className={styles.controlRow}>
        <div className={styles.langSelectWrap} ref={langRef}>
          <button
            type="button"
            className={`${styles.langTrigger} ${langOpen ? styles.langTriggerOpen : ''}`}
            onClick={() => setLangOpen((o) => !o)}
            aria-haspopup="listbox"
            aria-expanded={langOpen}
            aria-label="Translation language"
          >
            <span>{LANG_OPTIONS.find((o) => o.value === lang)?.label}</span>
            <svg className={`${styles.langChevron} ${langOpen ? styles.langChevronOpen : ''}`} viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          {langOpen && (
            <div className={styles.langPanel} role="listbox">
              {LANG_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={o.value === lang}
                  className={`${styles.langOption} ${o.value === lang ? styles.langOptionSelected : ''}`}
                  onClick={() => { setLang(o.value); setLangOpen(false); }}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <button className={styles.translitToggle} onClick={() => setShowTranslit((v) => !v)} aria-pressed={showTranslit}>
          {showTranslit ? 'Hide' : 'Show'} transliteration
        </button>
      </div>

      {/* ── Not today's verse: way back ── */}
      {!isToday && !loading && (
        <div className={styles.exploreBar}>
          <span>{exploreLabel}</span>
          <span className={styles.exploreActions}>
            {exploreTheme && (
              <button type="button" className={styles.linkBtn} onClick={() => handleTheme(exploreTheme)}>
                Another one →
              </button>
            )}
            {exploreTheme && topicFor(exploreTheme) && (
              <Link to={topicPath(topicFor(exploreTheme))} className={styles.linkBtn}>
                See all {THEME_INDEXES[exploreTheme].length} →
              </Link>
            )}
            <button type="button" className={styles.linkBtn} onClick={backToToday}>
              ← Back to today&apos;s verse
            </button>
          </span>
        </div>
      )}

      {/* ── Verse card ── */}
      {loading ? (
        <div className={styles.loadingWrap}><div className="spinner" /></div>
      ) : error || !data ? (
        <div className={styles.error}>
          <p>Could not load the verse. Please check your connection.</p>
          <button type="button" className={styles.actionBtn} onClick={() => setRetry((r) => r + 1)}>Try again</button>
        </div>
      ) : (
        <>
          <article className={styles.card} aria-label={`Surah ${refLabel(data)}`}>
            <div className={styles.cardTop}>
              <Link to={surahLink(data)} className={styles.cardBadge} title={`Read Surah ${data.surahName} from ayah ${data.from}`}>
                <BookIcon />
                <span>{refLabel(data)}</span>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.6 }} aria-hidden="true">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
              {theme && (topicFor(data.theme) ? (
                <Link
                  to={topicPath(topicFor(data.theme))}
                  className={styles.themeChip}
                  lang={isRtl ? 'ur' : 'en'}
                  title={`More Quran verses about ${theme.en.toLowerCase()}`}
                >
                  {isRtl ? theme.ur : theme.en}
                </Link>
              ) : (
                <span className={styles.themeChip} lang={isRtl ? 'ur' : 'en'}>
                  {isRtl ? theme.ur : theme.en}
                </span>
              ))}
            </div>

            <p
              className={styles.arabicText}
              lang="ar"
              dir="rtl"
              data-script="uthmani"
            >
              {data.verses.map((v) => (
                <span key={v.n} className={playingVerse === v.n ? styles.versePlaying : undefined}>
                  {/* The last word and the ayah-end marker never wrap apart. */}
                  {(() => {
                    const text = v.arabic;
                    const cut = text.lastIndexOf(' ');
                    return (
                      <>
                        {cut > 0 ? `${text.slice(0, cut)} ` : ''}
                        <span className={styles.nowrap}>
                          {cut > 0 ? text.slice(cut + 1) : text}{' '}
                          <span className={styles.ayahNum}>{toArabicDigits(v.n)}</span>
                        </span>{' '}
                      </>
                    );
                  })()}
                </span>
              ))}
            </p>

            {showTranslit && (
              <p className={styles.transliteration}>
                {data.verses.map((v) => v.translit).join(' ')}
              </p>
            )}

            <div className={`${styles.translationBox} ${isRtl ? styles.rtl : styles.ltr}`}>
              <p className={styles.translationText} lang={lang} dir={isRtl ? 'rtl' : 'ltr'}>
                {data.verses.map((v) => (
                  <span key={v.n}>
                    {multi && <sup className={styles.verseSup}>{v.n}</sup>}
                    {v[lang]}{' '}
                  </span>
                ))}
              </p>
            </div>
          </article>

          {/* ── Actions ── */}
          <div className={styles.actionRow}>
            <button
              type="button"
              className={`${styles.actionBtn} ${styles.playBtn} ${playingVerse !== null ? styles.playBtnActive : ''}`}
              onClick={togglePlay}
              aria-pressed={playingVerse !== null}
            >
              {playingVerse !== null ? <><StopIcon /> Stop</> : <><PlayIcon /> Listen</>}
            </button>

            <div className={styles.shareWrap} ref={shareRef}>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => setShareOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={shareOpen}
              >
                <ShareIcon /> Share
              </button>
              {shareOpen && (
                <div className={styles.sharePopover} role="menu">
                  <button type="button" role="menuitem" className={styles.shareOption} onClick={handleImage}>
                    <ImageIcon /> Share as image
                  </button>
                  <button type="button" role="menuitem" className={styles.shareOption} onClick={handleWhatsApp}>
                    <span className={styles.waColor}><WhatsAppIcon /></span> WhatsApp
                  </button>
                  <button type="button" role="menuitem" className={styles.shareOption} onClick={handleFacebook}>
                    <span className={styles.fbColor}><FacebookIcon /></span> Facebook
                  </button>
                  <button type="button" role="menuitem" className={styles.shareOption} onClick={handleX}>
                    <XIcon /> X / Twitter
                  </button>
                  <button type="button" role="menuitem" className={styles.shareOption} onClick={handleCopyLink}>
                    <LinkIcon /> Copy link
                  </button>
                  {canNativeShare && (
                    <button type="button" role="menuitem" className={styles.shareOption} onClick={handleNativeShare}>
                      <ShareIcon /> More…
                    </button>
                  )}
                </div>
              )}
            </div>

            <button type="button" className={styles.actionBtn} onClick={handleCopy}>
              <CopyIcon /> Copy
            </button>

            <button type="button" className={styles.actionBtn} onClick={handleMore}>
              <ShuffleIcon /> More verses
            </button>

            {imageBusy && <span className={styles.busy} role="status">Creating image…</span>}
          </div>

          {!isPage && (
            <Link to="/verse-of-the-day" className={styles.pastLink}>
              Past verses of the day →
            </Link>
          )}
        </>
      )}

      {toast.msg && <div key={toast.key} className={styles.toast} role="status">{toast.msg}</div>}
    </div>

    {/* ── Explore by theme (page variant) ── */}
    {isPage && (
      <section className={styles.pageSection} aria-labelledby="votd-themes-title">
        <h2 id="votd-themes-title" className={styles.sectionTitle}>Explore Verses by Theme</h2>
        <p className={styles.sectionLead}>Pick what your heart needs today, and read an ayah about it.</p>
        <div className={styles.themeGrid}>
          {THEME_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className={`${styles.themeBtn} ${exploreTheme === id ? styles.themeBtnActive : ''}`}
              onClick={() => handleTheme(id)}
              aria-pressed={exploreTheme === id}
            >
              <span>{VOTD_THEMES[id].en}</span>
              <span className={styles.themeBtnUr} lang="ur" dir="rtl">{VOTD_THEMES[id].ur}</span>
            </button>
          ))}
        </div>
        <Link to={TOPICS_PATH} className={styles.pastLink}>
          Browse all Quran verses by topic →
        </Link>
      </section>
    )}

    {/* ── Archive (page variant) ── */}
    {isPage && archive.length > 0 && (
      <section className={styles.pageSection} aria-labelledby="votd-archive-title">
        <h2 id="votd-archive-title" className={styles.sectionTitle}>Recent Verses of the Day</h2>
        <ul className={styles.archiveList}>
          {archive.map(({ key, date, idx, entry }) => {
            const t = VOTD_THEMES[entry.theme];
            const name = `${getSurah(entry.surah)?.englishName || 'Surah'} ${entry.ref}`;
            return (
              <li key={key} className={styles.archiveItem}>
                <button
                  type="button"
                  className={`${styles.archiveBtn} ${index === idx ? styles.archiveBtnActive : ''}`}
                  onClick={() => { setExploreTheme(null); setIndex(idx); scrollToCard(); }}
                  aria-label={`Show the verse of ${date.toDateString()}: ${name}`}
                >
                  <span className={styles.archiveDate}>
                    {date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                  </span>
                  <span className={styles.archiveRef}>{name}</span>
                  {t && <span className={styles.archiveTheme} lang={isRtl ? 'ur' : 'en'}>{isRtl ? t.ur : t.en}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    )}
    </>
  );
};

export default VerseOfDay;
