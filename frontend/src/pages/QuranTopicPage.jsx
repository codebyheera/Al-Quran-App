/**
 * pages/QuranTopicPage.jsx — /quran-verses/:topic, e.g. "Quran Verses About
 * Patience". Lists every curated passage on the topic in Arabic (Uthmani),
 * English and Urdu, with recitation.
 *
 * Prerendered as a full snapshot (scripts/prerender.js), so all the verses are
 * in the static HTML. The data comes from window.__PRELOADED_QURAN_TOPIC__
 * during the build render, the #preloaded-quran-topic script in the browser,
 * or /votd/themes/<theme>.json when navigating here inside the app.
 */

import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import NotFound from './NotFound';
import useAyahPlayer from '../hooks/useAyahPlayer';
import { copyText } from '../lib/verseShare';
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
  { id: 'both', label: 'English + اردو' },
  { id: 'en', label: 'English' },
  { id: 'ur', label: 'اردو' },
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

function readLangMode() {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return LANG_MODES.some((m) => m.id === v) ? v : 'both';
  } catch {
    return 'both';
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
  const { playingKey, playingVerse, play } = useAyahPlayer({ onError: () => flash('Could not play the recitation') });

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

      <div className="qt-inner">
        <Breadcrumb schema={false} crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Quran Verses by Topic', href: TOPICS_PATH },
          { label: theme?.en || topic.h1, href: topicPath(topic) },
        ]} />

        <header className="qt-header">
          <p className="qt-eyebrow" lang="ur" dir="rtl">{theme?.ur}</p>
          <h1>{topic.h1}</h1>
          <p className="qt-intro">{topic.intro}</p>
          {entries.length > 0 && (
            <p className="qt-meta">
              {entries.length} passages · Arabic with English &amp; Urdu translation · Recitation by Mishary Al-Afasy
            </p>
          )}
        </header>

        <div className="qt-toolbar" role="group" aria-label="Translation">
          {LANG_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`qt-mode ${mode === m.id ? 'qt-mode--active' : ''}`}
              onClick={() => changeMode(m.id)}
              aria-pressed={mode === m.id}
            >
              {m.label}
            </button>
          ))}
        </div>

        {error && !data && (
          <p className="qt-error">Could not load the verses. Please check your connection and refresh.</p>
        )}
        {!data && !error && <div className="qt-loading"><div className="spinner" /></div>}

        <ol className="qt-list">
          {entries.map((e) => {
            const key = e.ref;
            const isPlaying = playingKey === key;
            return (
              <li key={key}>
                <article className="qt-card" id={anchorId(e.ref)}>
                  <h2 className="qt-ref">
                    <Link to={`/surah/${e.surahName}#verse-${e.from}`}>Surah {e.surahName} {e.ref}</Link>
                  </h2>
                  <p className="qt-arabic" lang="ar" dir="rtl">
                    {e.verses.map((v) => {
                      const cut = v.arabic.lastIndexOf(' ');
                      return (
                        <span key={v.n} className={isPlaying && playingVerse === v.n ? 'qt-playing' : undefined}>
                          {cut > 0 ? `${v.arabic.slice(0, cut)} ` : ''}
                          <span className="qt-nowrap">
                            {cut > 0 ? v.arabic.slice(cut + 1) : v.arabic}{' '}
                            <span className="qt-ayah-num">{toArabicDigits(v.n)}</span>
                          </span>{' '}
                        </span>
                      );
                    })}
                  </p>
                  {showEn && (
                    <p className="qt-en" lang="en">
                      {e.verses.map((v) => (
                        <span key={v.n}>{e.verses.length > 1 && <sup>{v.n}</sup>}{v.en} </span>
                      ))}
                    </p>
                  )}
                  {showUr && (
                    <p className="qt-ur" lang="ur" dir="rtl">
                      {e.verses.map((v) => (
                        <span key={v.n}>{e.verses.length > 1 && <sup>{toArabicDigits(v.n)}</sup>}{v.ur} </span>
                      ))}
                    </p>
                  )}
                  <div className="qt-actions">
                    <button
                      type="button"
                      className={`qt-btn qt-btn--play ${isPlaying ? 'qt-btn--active' : ''}`}
                      onClick={() => play(key, e.verses)}
                      aria-pressed={isPlaying}
                    >
                      {isPlaying ? '■ Stop' : '▶ Listen'}
                    </button>
                    <button type="button" className="qt-btn" onClick={() => copyEntry(e)}>Copy</button>
                    <Link className="qt-btn qt-btn--link" to={`/surah/${e.surahName}#verse-${e.from}`}>
                      Read in Surah →
                    </Link>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>

        <section className="qt-cta" aria-labelledby="qt-cta-title">
          <h2 id="qt-cta-title">A new ayah every day</h2>
          <p>Read one ayah each day with its translation and recitation, and share it with your family.</p>
          <Link to="/verse-of-the-day" className="btn btn-primary">See today&apos;s Verse of the Day →</Link>
        </section>

        <section className="qt-related" aria-labelledby="qt-related-title">
          <h2 id="qt-related-title">More Quran verses by topic</h2>
          <ul className="qt-topic-grid">
            {related.map((t) => (
              <li key={t.slug}>
                <Link to={topicPath(t)} className="qt-topic">
                  <span>{VOTD_THEMES[t.theme]?.en}</span>
                  <span className="qt-topic-ur" lang="ur" dir="rtl">{VOTD_THEMES[t.theme]?.ur}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {toast && <div className="qt-toast" role="status">{toast}</div>}
    </div>
  );
}
