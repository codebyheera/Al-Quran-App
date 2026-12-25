/**
 * pages/QuranTopicPage.jsx — /quran-verses/:topic, e.g. "Quran Verses About
 * Patience". Lists every curated passage on the topic in Arabic (Uthmani),
 * English and Urdu, with recitation.
 *
 * Prerendered as a full snapshot (scripts/prerender.js), so all the verses are
 * in the static HTML. Recitation plays in the site's bottom player (the same
 * one as the Surah pages). The data comes from window.__PRELOADED_QURAN_TOPIC__
 * during the build render, the #preloaded-quran-topic script in the browser,
 * or /votd/themes/<theme>.json when navigating here inside the app.
 */

import { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router-dom';
import {
  IconArrowRight, IconBook2, IconCopy, IconPlayerPauseFilled, IconPlayerPlayFilled,
} from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import SelectMenu from '../components/SelectMenu';
import NotFound from './NotFound';
import { useAudio } from '../context/AudioContext';
import { useQari } from '../context/QariContext';
import { ayahAudioUrl } from '../lib/reciterAudio';
import { copyText } from '../lib/verseShare';
import TopicTile from '../components/TopicTile';
import { VOTD_THEMES } from '../data/verseOfDay';
import {
  QURAN_TOPICS, TOPICS_PATH, getTopicBySlug, topicPath, buildTopicSchema,
} from '../data/quranTopics';
import './QuranTopics.css';

const SITE = 'https://alquranhub.org';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[d]);
const anchorId = (ref) => `ayah-${ref.replace(/:/g, '-')}`;
const LANG_KEY = 'topicLang';
const LANG_MODES = [
  { id: 'both', label: 'English + Urdu' },
  { id: 'en', label: 'English' },
  { id: 'ur', label: 'Urdu' },
];

function getPreloaded(theme) {
  const fromWindow = typeof window !== 'undefined' ? window.__PRELOADED_QURAN_TOPIC__ : null;
  if (fromWindow?.theme === theme) return fromWindow;
  if (typeof document !== 'undefined') {
    const el = document.getElementById('preloaded-quran-topic');
    if (el) {
      try {
        const data = JSON.parse(el.textContent);
        if (data?.theme === theme) return data;
      } catch { /* fetch instead */ }
    }
  }
  return null;
}

// English only unless the reader picked something else
function readLangMode() {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return LANG_MODES.some((m) => m.id === v) ? v : 'en';
  } catch {
    return 'en';
  }
}

export default function QuranTopicPage() {
  const { topic: slug } = useParams();
  const topic = getTopicBySlug(slug);
  if (!topic) return <NotFound />;
  return <TopicView key={topic.slug} topic={topic} />;
}

function TopicView({ topic }) {
  const [data, setData] = useState(() => getPreloaded(topic.theme));
  const [error, setError] = useState(false);
  const [mode, setMode] = useState(readLangMode);
  const [toast, setToast] = useState('');
  const { currentVerse, isPlaying, playPlaylist, togglePlay, updatePlaylist } = useAudio();
  // The reciter picked in the player (Mishary Al-Afasy unless changed)
  const { reciter } = useQari();

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }

  useEffect(() => {
    if (data) return undefined;
    let cancelled = false;
    fetch(`/votd/themes/${topic.theme}.json`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((json) => { if (!cancelled) setData(json); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [data, topic.theme]);

  const changeMode = (id) => {
    setMode(id);
    try { localStorage.setItem(LANG_KEY, id); } catch { /* private mode */ }
  };

  const url = `${SITE}${topicPath(topic)}`;
  const entries = data?.entries || [];
  const theme = VOTD_THEMES[topic.theme];
  const showEn = mode !== 'ur';
  const showUr = mode !== 'en';
  const related = QURAN_TOPICS.filter((t) => t.slug !== topic.slug);

  // Every ayah on the page, in order, as the bottom player's playlist: Listen
  // starts at that passage and Next/Previous move through the whole topic.
  // Audio follows the chosen reciter.
  const playlist = useMemo(() => entries.flatMap((e) => e.verses.map((v) => {
    const audio = ayahAudioUrl(reciter, e.surah, v.n, v.audio);
    return {
      number: v.n,
      surahNumber: e.surah,
      surahName: e.surahName,
      audio,
      audioUrl: audio,
      arabic: v.arabic,
      translation: v.en,
      urduTranslation: v.ur,
      passage: e.ref,
      topic: topic.slug,
    };
  })), [entries, reciter, topic.slug]);

  // Reciter changed while this topic is playing: the rest of the playlist
  // uses the new reciter (same as the Surah pages; the current ayah finishes).
  const playingThisTopic = currentVerse?.topic === topic.slug;
  useEffect(() => {
    if (playingThisTopic && updatePlaylist) updatePlaylist(playlist);
  }, [reciter]); // eslint-disable-line react-hooks/exhaustive-deps

  const isCurrentPassage = (e) => currentVerse?.surahNumber === e.surah
    && currentVerse.number >= e.from && currentVerse.number <= e.to;

  const listen = (e) => {
    if (isCurrentPassage(e)) { togglePlay(); return; }
    const start = playlist.findIndex((v) => v.passage === e.ref);
    if (start >= 0) playPlaylist(playlist, start);
  };

  const copyEntry = async (e) => {
    const arabic = e.verses.map((v) => `${v.arabic} ﴿${toArabicDigits(v.n)}﴾`).join(' ');
    const tr = e.verses.map((v) => (showEn ? v.en : v.ur)).join(' ');
    const link = `${SITE}/surah/${e.surahName}#verse-${e.from}`;
    const ok = await copyText(`${arabic}\n\n${tr}\n\n— Surah ${e.surahName} ${e.ref}\n${link}`);
    flash(ok ? 'Ayah copied!' : 'Could not copy');
  };

  return (
    <div className="qt-page">
      <Helmet>
        <title>{topic.title}</title>
        <meta name="description" content={topic.description} />
        <meta name="keywords" content={topic.keywords} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={topic.title} />
        <meta property="og:description" content={topic.description} />
        <meta property="og:url" content={url} />
        <script type="application/ld+json">
          {JSON.stringify(buildTopicSchema(topic, entries.map(({ ref, surahName }) => ({ ref, surahName }))))}
        </script>
      </Helmet>

      {/* Same width and side padding as the Surah and Juz pages (.container) */}
      <div className="container qt-inner">
        <Breadcrumb schema={false} crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Quran Verses by Topic', href: TOPICS_PATH },
          { label: theme?.en || topic.h1, href: topicPath(topic) },
        ]} />

        <header className="qt-header">
          <h1>{topic.h1}</h1>
          <p className="qt-intro">{topic.intro}</p>
        </header>

        {/* Passage count + translation dropdown on one row */}
        <div className="qt-bar">
          {entries.length > 0 ? (
            <p className="qt-meta">
              {entries.length} passages · Arabic with English &amp; Urdu translation · Recitation by Mishary Al-Afasy
            </p>
          ) : <span />}
          <SelectMenu
            id="topic-lang"
            label="Translation"
            options={LANG_MODES}
            value={mode}
            onChange={changeMode}
          />
        </div>

        {error && !data && (
          <p className="qt-error">Could not load the verses. Please check your connection and refresh.</p>
        )}
        {!data && !error && <div className="qt-loading"><div className="spinner" /></div>}

        <ol className="qt-list">
          {entries.map((e) => {
            const playingHere = isCurrentPassage(e) && isPlaying;
            return (
              <li key={e.ref}>
                {/* className stays exactly this: scripts/prerender.js counts it */}
                <article className="star-card qt-card" id={anchorId(e.ref)}>
                  <h2 className="qt-ref">
                    <Link to={`/surah/${e.surahName}#verse-${e.from}`} className="star-row">
                      <span className="star" aria-hidden="true"><span>{e.from}</span></span>
                      <span className="star-card__title">Surah {e.surahName} {e.ref}</span>
                    </Link>
                  </h2>
                  <p className="qt-arabic" lang="ar" dir="rtl">
                    {e.verses.map((v) => {
                      const cut = v.arabic.lastIndexOf(' ');
                      return (
                        <span key={v.n}>
                          {cut > 0 ? `${v.arabic.slice(0, cut)} ` : ''}
                          <span className="qt-nowrap">
                            {cut > 0 ? v.arabic.slice(cut + 1) : v.arabic}{' '}
                            {/* The Quran font joins ﴿n﴾ into the ayah-end medallion */}
                            <span className="qt-ayah-num">{`﴿${toArabicDigits(v.n)}﴾`}</span>
                          </span>{' '}
                        </span>
                      );
                    })}
                  </p>
                  {/* English and Urdu side by side on wide screens */}
                  <div className={`qt-tr${showEn && showUr ? ' qt-tr--both' : ''}`}>
                    {/* Both stay in the page (hidden when off), so the static
                        HTML keeps the Urdu text for search engines */}
                    <p className="qt-en" lang="en" hidden={!showEn}>
                      {e.verses.map((v) => (
                        <span key={v.n}>{e.verses.length > 1 && <sup>{v.n}</sup>}{v.en} </span>
                      ))}
                    </p>
                    <p className="qt-ur" lang="ur" dir="rtl" hidden={!showUr}>
                      {e.verses.map((v) => (
                        <span key={v.n}>{e.verses.length > 1 && <sup>{toArabicDigits(v.n)}</sup>}{v.ur} </span>
                      ))}
                    </p>
                  </div>
                  <div className="qt-actions">
                    <button
                      type="button"
                      className={`qt-btn qt-btn--play ${playingHere ? 'qt-btn--active' : ''}`}
                      onClick={() => listen(e)}
                      aria-pressed={playingHere}
                    >
                      {playingHere
                        ? <IconPlayerPauseFilled size={14} aria-hidden="true" />
                        : <IconPlayerPlayFilled size={14} aria-hidden="true" />}
                      {playingHere ? 'Pause' : 'Listen'}
                    </button>
                    <button type="button" className="qt-btn" onClick={() => copyEntry(e)}>
                      <IconCopy size={16} stroke={1.8} aria-hidden="true" />
                      Copy
                    </button>
                    <Link className="qt-btn qt-btn--link" to={`/surah/${e.surahName}#verse-${e.from}`}>
                      Read in Surah
                      <IconArrowRight size={16} stroke={2} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>

        <section className="star-card star-cta" aria-labelledby="qt-cta-title">
          <div className="star-row star-cta__main">
            <span className="star star--icon" aria-hidden="true"><IconBook2 stroke={1.7} /></span>
            <div>
              <h2 id="qt-cta-title" className="star-card__title">A new ayah every day</h2>
              <p className="star-card__sub">Read one ayah each day with its translation and recitation, and share it with your family.</p>
            </div>
          </div>
          <Link to="/verse-of-the-day" className="btn btn-primary">See today&apos;s verse</Link>
        </section>

        <section className="qt-related" aria-labelledby="qt-related-title">
          <h2 id="qt-related-title">More Quran verses by topic</h2>
          <ul className="qt-topic-grid list-cards">
            {related.map((t) => (
              <li key={t.slug}><TopicTile topic={t} title={VOTD_THEMES[t.theme]?.en} /></li>
            ))}
          </ul>
        </section>
      </div>

      {toast && <div className="qt-toast" role="status">{toast}</div>}
    </div>
  );
}
