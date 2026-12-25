/**
 * pages/AyahPage.jsx — /surah/:id/:ayah, one ayah on its own page: Arabic
 * (Uthmani), Urdu and English translation, audio, word by word, explanation
 * and FAQs. Only ayahs listed in data/ayahIndex.js have a page.
 *
 * Prerendered as a full snapshot (scripts/prerender.js). The data comes from
 * window.__PRELOADED_AYAH__ during the build render, the #preloaded-ayah
 * script in the browser, or /ayah-data/ when navigating here inside the app.
 *
 * Uthmani text only: the IndoPak font may be used on Surah and Juz pages only.
 */

import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  IconBookmark, IconBookmarkFilled, IconChevronLeft, IconChevronRight, IconCopy,
  IconPlayerPauseFilled, IconPlayerPlayFilled, IconPlayerStopFilled, IconShare, IconVolume,
} from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import SurahFaqSection from '../components/SurahFaqSection';
import { renderWithLinks, stripLinks } from '../components/SurahIntro';
import NotFound from './NotFound';
import { useAudio } from '../context/AudioContext';
import { useBookmarks } from '../context/BookmarkContext';
import { useQari } from '../context/QariContext';
import { AYAH_PAGES, ayahDataPath, ayahPath, ayahTitle, getAyahPage } from '../data/ayahIndex';
import { getAudioUrlWithFallback } from '../lib/audioSource';
import { ayahAudioUrl } from '../lib/reciterAudio';
import { resolveSurahNumber } from '../lib/surahSlug';
import { copyText } from '../lib/verseShare';
import '../components/VerseToolbar.css'; // the vt- buttons, same as the Surah page
import './AyahPage.css';

const SITE = 'https://alquranhub.org';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[d]);

function getPreloaded(surahNumber, number) {
  const matches = (d) => d?.surahNumber === surahNumber && d?.number === number;
  const fromWindow = typeof window !== 'undefined' ? window.__PRELOADED_AYAH__ : null;
  if (matches(fromWindow)) return fromWindow;
  const el = typeof document !== 'undefined' ? document.getElementById('preloaded-ayah') : null;
  if (el) {
    try {
      const data = JSON.parse(el.textContent);
      if (matches(data)) return data;
    } catch { /* fetch instead */ }
  }
  return null;
}

function buildSchema(data, url, title) {
  const surahUrl = `${SITE}/surah/${data.surahName}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'Al-Quran Hub', url: `${SITE}/` },
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: title,
        description: data.description,
        inLanguage: 'en',
        isPartOf: { '@id': `${surahUrl}#webpage` },
        publisher: { '@id': `${SITE}/#organization` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Surahs', item: `${SITE}/surah` },
          { '@type': 'ListItem', position: 3, name: data.commonName, item: surahUrl },
          { '@type': 'ListItem', position: 4, name: `Ayat ${data.number}`, item: url },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        isPartOf: { '@id': `${url}#webpage` },
        inLanguage: 'en',
        mainEntity: data.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: stripLinks(f.answer) },
        })),
      },
    ],
  };
}

export default function AyahPage() {
  const { id, ayah } = useParams();
  const surahNumber = resolveSurahNumber(id);
  const page = getAyahPage(surahNumber, ayah);
  if (!page) return <NotFound />;
  // /surah/1/5 and other spellings go to the one canonical URL
  const path = ayahPath(surahNumber, page.number);
  if (path !== `/surah/${id}/${ayah}`) return <Navigate to={path} replace />;
  return <AyahView key={path} surahNumber={surahNumber} page={page} path={path} />;
}

function AyahView({ surahNumber, page, path }) {
  const [data, setData] = useState(() => getPreloaded(surahNumber, page.number));
  const [error, setError] = useState(false);
  const { currentVerse, isPlaying, playPlaylist, togglePlay } = useAudio();
  const { bookmarks, isBookmarked, addBookmark, removeBookmark, showToast } = useBookmarks();
  const { reciter } = useQari();
  const [contextLang, setContextLang] = useState('ur');

  // Translation and single word audio: short clips, played here instead of in
  // the bottom player so they don't change the reader's recitation language.
  const clipRef = useRef(null);
  const [clipId, setClipId] = useState(null);

  function stopClip() {
    if (clipRef.current) {
      clipRef.current.onended = null;
      clipRef.current.onerror = null;
      clipRef.current.pause();
      clipRef.current = null;
    }
    setClipId(null);
  }

  useEffect(() => () => {
    if (clipRef.current) {
      clipRef.current.onended = null;
      clipRef.current.onerror = null;
      clipRef.current.pause();
    }
  }, []);

  // The recitation was started from the bottom player: don't play over it
  useEffect(() => { if (isPlaying) stopClip(); }, [isPlaying]);

  useEffect(() => {
    if (data) return undefined;
    let cancelled = false;
    fetch(ayahDataPath(surahNumber, page.number))
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((json) => { if (!cancelled) setData(json); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [data, surahNumber, page.number]);

  const url = `${SITE}${path}`;
  const title = ayahTitle(page);
  const heading = `${page.commonName} Ayat ${page.number}`;
  const siblings = AYAH_PAGES[surahNumber].ayahs;
  const position = siblings.findIndex((a) => a.number === page.number);
  const prev = siblings[position - 1];
  const next = siblings[position + 1];

  const isCurrent = currentVerse?.surahNumber === surahNumber && currentVerse?.number === page.number;
  const isReciting = isCurrent && isPlaying;

  function playRecitation() {
    stopClip();
    if (isCurrent) { togglePlay(); return; }
    const audio = ayahAudioUrl(reciter, surahNumber, page.number, data.audioUrl);
    playPlaylist([{
      number: page.number,
      surahNumber,
      surahName: data.surahName,
      audio,
      audioUrl: audio,
      englishAudioUrl: data.englishAudioUrl,
      urduAudioUrl: data.urduAudioUrl,
      arabic: data.arabic,
      translation: data.translation,
      urduTranslation: data.urduTranslation,
    }], 0);
  }

  // `fallback` is tried once if `src` does not load (Urdu has two sources)
  function playClip(clip, src, fallback) {
    const wasPlaying = clipId === clip;
    stopClip();
    if (wasPlaying || !src) return;
    if (isPlaying) togglePlay();
    const audio = new Audio(src);
    clipRef.current = audio;
    setClipId(clip);
    audio.onended = stopClip;
    audio.onerror = () => {
      if (fallback) { playClipFallback(audio, fallback); return; }
      stopClip();
      showToast('Could not play the audio');
    };
    audio.play().catch(() => { /* load errors are handled by onerror */ });
  }

  function playClipFallback(audio, src) {
    audio.onerror = () => { stopClip(); showToast('Could not play the audio'); };
    audio.src = src;
    audio.play().catch(() => {});
  }

  function playUrdu() {
    const { primary, fallback } = getAudioUrlWithFallback(data);
    playClip('ur', primary, fallback);
  }

  const bookmarked = isBookmarked(surahNumber, page.number);

  async function toggleBookmark() {
    if (!bookmarked) {
      await addBookmark({
        surahNumber,
        surahName: data.surahName,
        verseNumber: page.number,
        arabicText: data.arabic,
        translation: data.translation,
        urduTranslation: data.urduTranslation,
      });
      return;
    }
    const saved = bookmarks.find((b) => b.surahNumber === surahNumber && b.verseNumber === page.number);
    if (saved) await removeBookmark(saved._id);
  }

  async function copyAyah() {
    const ok = await copyText([data.arabic, data.urduTranslation, data.translation, `${heading}\n${url}`].join('\n\n'));
    showToast(ok ? 'Ayah copied' : 'Could not copy');
  }

  async function shareAyah() {
    if (navigator.share) {
      try { await navigator.share({ title: heading, text: data.translation, url }); } catch { /* cancelled */ }
      return;
    }
    showToast(await copyText(url) ? 'Link copied' : 'Could not share');
  }

  const surahPath = `/surah/${path.split('/')[2]}`;

  const clipButton = (clip, label, onClick) => (
    <button type="button" className={`ay-audio${clipId === clip ? ' is-on' : ''}`} onClick={onClick} aria-pressed={clipId === clip} aria-label={label}>
      {clipId === clip
        ? <IconPlayerStopFilled size={14} aria-hidden="true" />
        : <IconVolume size={16} stroke={1.8} aria-hidden="true" />}
      {clipId === clip ? 'Stop' : 'Listen'}
    </button>
  );

  // Arrows in the header; the edge ones are shown disabled so they don't jump
  const step = (target, label, Icon) => (target ? (
    <Link className="ay-step" to={ayahPath(surahNumber, target.number)} aria-label={`${label}: ayat ${target.number}`}>
      <Icon size={18} stroke={2} aria-hidden="true" />
    </Link>
  ) : (
    <span className="ay-step is-off" aria-hidden="true"><Icon size={18} stroke={2} /></span>
  ));

  return (
    <div className="ay-page">
      <Helmet encodeSpecialCharacters={false}>
        <title>{title}</title>
        {data && <meta name="description" content={data.description} />}
        <link rel="canonical" href={url} />
        <meta property="og:title" content={title} />
        {data && <meta property="og:description" content={data.description} />}
        <meta property="og:url" content={url} />
        <meta name="twitter:title" content={title} />
        {data && <meta name="twitter:description" content={data.description} />}
        {data && (
          <script type="application/ld+json">
            {JSON.stringify(buildSchema(data, url, title)).replace(/</g, '\\u003c')}
          </script>
        )}
      </Helmet>

      <div className="container ay-inner">
        <Breadcrumb schema={false} crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Surahs', href: '/surah' },
          { label: page.commonName, href: surahPath },
          { label: `Ayat ${page.number}` },
        ]} />

        <header className="ay-header">
          <div>
            <h1 className="ay-title">
              <span>{heading}</span>{' '}
              {data && <span className="ay-title-ar" lang="ar" dir="rtl">{data.arabicSurahName}</span>}
            </h1>
            <p className="ay-meta">
              {page.name}
              {data && <> · <Link to={`/juz/${data.juz}`}>Juz {data.juz}</Link> · Page {data.page} · {data.revelation}</>}
            </p>
          </div>
          <div className="ay-steps">
            {step(prev, 'Previous', IconChevronLeft)}
            <span className="ay-ref">{surahNumber}:{page.number}</span>
            {step(next, 'Next', IconChevronRight)}
          </div>
        </header>

        {error && <p className="ay-error">Could not load this ayah. Please check your connection and refresh.</p>}
        {!data && !error && <div className="ay-loading"><div className="spinner" /></div>}

        {data && (
          <div className="ay-grid">
            <section className="panel-card ay-card ay-verse" id={`verse-${page.number}`} aria-label="Arabic text and translation">
              <div className="ay-bar">
                <button type="button" className={`vt-play${isReciting ? ' is-playing' : ''}`} onClick={playRecitation} aria-pressed={isReciting}>
                  {isReciting
                    ? <IconPlayerPauseFilled size={14} aria-hidden="true" />
                    : <IconPlayerPlayFilled size={14} aria-hidden="true" />}
                  {isReciting ? 'Pause' : 'Play'}
                </button>
                <div className="ay-tools">
                  <button type="button" className={`vt-icon${bookmarked ? ' is-on' : ''}`} onClick={toggleBookmark} aria-pressed={bookmarked} aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this ayah'} data-tip={bookmarked ? 'Remove bookmark' : 'Bookmark'}>
                    {bookmarked ? <IconBookmarkFilled size={18} /> : <IconBookmark size={18} stroke={1.8} />}
                  </button>
                  <button type="button" className="vt-icon" onClick={copyAyah} aria-label="Copy ayah" data-tip="Copy">
                    <IconCopy size={18} stroke={1.8} />
                  </button>
                  <button type="button" className="vt-icon" onClick={shareAyah} aria-label="Share ayah" data-tip="Share">
                    <IconShare size={18} stroke={1.8} />
                  </button>
                </div>
              </div>

              <p className="ay-arabic" lang="ar" dir="rtl">
                {data.arabic} <span className="ay-num">{`﴿${toArabicDigits(page.number)}﴾`}</span>
              </p>

              <div className="ay-tr">
                <div className="ay-tr-head">
                  <h2>Urdu Translation</h2>
                  {clipButton('ur', 'Listen to the Urdu translation', playUrdu)}
                </div>
                <p className="ay-ur" lang="ur" dir="rtl">{data.urduTranslation}</p>
                <p className="ay-source">Fateh Muhammad Jalandhry</p>
              </div>

              <div className="ay-tr">
                <div className="ay-tr-head">
                  <h2>English Translation</h2>
                  {clipButton('en', 'Listen to the English translation', () => playClip('en', data.englishAudioUrl))}
                </div>
                <p className="ay-en">{data.translation}</p>
                <p className="ay-source">Saheeh International</p>
              </div>
            </section>

            <aside className="panel-card ay-card ay-context" aria-labelledby="ay-context-title">
              <div className="ay-context-head">
                <h2 id="ay-context-title">Read in Context</h2>
                <div className="ay-lang" role="group" aria-label="Language">
                  {[['ur', 'Urdu'], ['en', 'English']].map(([lang, label]) => (
                    <button key={lang} type="button" className={contextLang === lang ? 'is-on' : ''} aria-pressed={contextLang === lang} onClick={() => setContextLang(lang)}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <ol className={`ay-context-list ay-context-list--${contextLang}`} dir={contextLang === 'ur' ? 'rtl' : 'ltr'}>
                {data.context.map((v) => {
                  const here = v.number === page.number;
                  const row = (
                    <>
                      <span className="ay-context-num">{v.number}</span>
                      <span lang={contextLang}>{v[contextLang]}</span>
                    </>
                  );
                  return (
                    <li key={v.number}>
                      {here ? <span className="ay-context-row is-here" aria-current="true">{row}</span> : (
                        <Link
                          className="ay-context-row"
                          to={getAyahPage(surahNumber, v.number) ? ayahPath(surahNumber, v.number) : `${surahPath}#verse-${v.number}`}
                        >
                          {row}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
              <Link className="ay-more" to={surahPath}>
                Read full {page.commonName} <IconChevronRight size={16} stroke={2} aria-hidden="true" />
              </Link>
            </aside>

            <div className="ay-rest">
              <section className="panel-card ay-card" aria-labelledby="ay-words-title">
                <h2 id="ay-words-title">Word by Word Meaning</h2>
                <p className="ay-hint">Tap a word to hear it.</p>
                <ul className="ay-words" dir="rtl">
                  {data.words.map((w, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        className={`ay-word${clipId === `w${i}` ? ' is-on' : ''}`}
                        onClick={() => playClip(`w${i}`, w.audioUrl)}
                      >
                        <span className="ay-word-ar" lang="ar">{w.arabic}</span>{' '}
                        <span className="ay-word-tl" dir="ltr">{w.transliteration}</span>{' '}
                        <span className="ay-word-en" dir="ltr">{w.translation}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="panel-card ay-card ay-text" aria-labelledby="ay-explain-title">
                <h2 id="ay-explain-title">Explanation of Ayat {page.number}</h2>
                {data.explanation.map((p, i) => <p key={i}>{renderWithLinks(p)}</p>)}
              </section>

              <SurahFaqSection
                surahName={heading}
                items={data.faqs.map((f) => ({ question: f.question, answer: renderWithLinks(f.answer) }))}
              />

              <nav className="ay-nav" aria-label="Previous and next ayat">
                {prev && (
                  <Link className="star-card star-row ay-nav-link" to={ayahPath(surahNumber, prev.number)}>
                    <span className="star" aria-hidden="true"><span>{prev.number}</span></span>
                    <span>
                      <span className="star-card__title">Ayat {prev.number}: {prev.name}</span>
                      <span className="star-card__sub">Previous</span>
                    </span>
                  </Link>
                )}
                {next && (
                  <Link className="star-card star-row ay-nav-link ay-nav-link--next" to={ayahPath(surahNumber, next.number)}>
                    <span className="star" aria-hidden="true"><span>{next.number}</span></span>
                    <span>
                      <span className="star-card__title">Ayat {next.number}: {next.name}</span>
                      <span className="star-card__sub">Next</span>
                    </span>
                  </Link>
                )}
              </nav>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
