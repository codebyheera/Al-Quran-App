/**
 * pages/JuzView.jsx — Full Juz reader
 * Same reader as SurahView (hooks/useQuranReader.js), with the verses grouped
 * by Surah.
 */

import { useParams, Link, useLocation, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { IconPlayerPauseFilled, IconPlayerPlayFilled } from '@tabler/icons-react';
import NotFound from './NotFound';
import ReadingToolbar from '../components/ReadingToolbar';
import { useAudio } from '../context/AudioContext';
import Breadcrumb from '../components/Breadcrumb';
import SurahIntro from '../components/SurahIntro';
import { getJuzContent } from '../data/juz-content';
import { getJuzSeo, getJuzStart, getJuzSurahRange, getJuzVerseCount, getParaName } from '../data/juzSeo';
import { SURAHS } from '../data/surahIndex';
import { useReadingTimer } from '../hooks/useReadingTimer';
import useArabicFontSize from '../hooks/useArabicFontSize';
import useTranslationFontSize from '../hooks/useTranslationFontSize';
import useQuranScript from '../hooks/useQuranScript';
import useQuranReader from '../hooks/useQuranReader';
import usePrefetchNext from '../hooks/usePrefetchNext';
import VerseActions from '../components/VerseActions';
import VerseCard, { VerseGhost, VersesError } from '../components/VerseCard';
import './JuzView.css';

const GHOSTS = 5;
const verseId = (v) => `verse-${v.surahNumber}:${v.number}`;

// /juz/:id is /juz/1 … /juz/30. Other forms that carry the number
// (/juz/01, /juz/para-5, /juz/juz-30) go to that URL, keeping the #verse
// hash; anything else gets the 404 page instead of a failed load.
export default function JuzView() {
  const { id } = useParams();
  const location = useLocation();
  const digits = String(id).match(/\d+/);
  const juzNum = digits ? Number(digits[0]) : NaN;
  if (!(juzNum >= 1 && juzNum <= 30)) return <NotFound />;
  if (String(juzNum) !== id) {
    return <Navigate replace to={{ pathname: `/juz/${juzNum}`, search: location.search, hash: location.hash }} />;
  }
  return <JuzReader key={juzNum} juzNum={juzNum} />;
}

// The verses on the page, grouped by Surah; each keeps its index in the Juz.
function groupBySurah(verses) {
  const groups = [];
  verses.forEach((verse, index) => {
    let group = groups[groups.length - 1];
    if (group?.surah.number !== verse.surahNumber) {
      group = { surah: SURAHS[verse.surahNumber - 1], items: [] };
      groups.push(group);
    }
    group.items.push({ verse, index });
  });
  return groups;
}

function JuzReader({ juzNum }) {
  useReadingTimer(); // counts active time on this page toward the daily reading streak
  const [fontSize, setArabicFontSize] = useArabicFontSize();
  const [translationFontSize, setTranslationFontSize] = useTranslationFontSize();
  const [quranScript] = useQuranScript();
  const { showEn, setShowEn, showUr, setShowUr } = useAudio();
  const reader = useQuranReader('juz', juzNum, verseId);
  const { loaded, playingNow } = reader;
  const navRef = usePrefetchNext('juz', juzNum < 30 ? juzNum + 1 : undefined, loaded);

  const start = getJuzStart(juzNum);
  // Until the verses are here, the Surah the Juz starts in with their places
  const groups = loaded ? groupBySurah(reader.shown) : [{ surah: start.surah, items: [] }];
  const { first, last } = getJuzSurahRange(juzNum);
  const surahs = SURAHS.slice(first.number - 1, last.number);

  const { title: jvTitle, description: jvDescription } = getJuzSeo(juzNum);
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
    "itemListElement": surahs.map((surah, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "url": `https://alquranhub.org/surah/${surah.englishName}`,
      "name": `Surah ${surah.englishName}`
    }))
  };

  return (
    <div
      className="juz-view page-enter"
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
              {getParaName(juzNum) ? `Para ${juzNum} (${getParaName(juzNum)}) · ` : ''}{getJuzVerseCount(juzNum)} verses
            </p>
          </div>
          <button
            type="button"
            className={`btn jv-play-btn ${playingNow ? 'btn-secondary' : 'btn-primary'}`}
            onClick={reader.playAll}
          >
            {playingNow ? <IconPlayerPauseFilled size={16} /> : <IconPlayerPlayFilled size={16} />}
            {playingNow ? 'Pause' : 'Play'}
          </button>
        </div>

        {/* Reading controls */}
        <ReadingToolbar
          arabicSize={fontSize}
          onArabicSizeChange={(delta) => setArabicFontSize(fontSize + delta)}
          translationSize={translationFontSize}
          onTranslationSizeChange={(delta) => setTranslationFontSize(translationFontSize + delta)}
          showEn={showEn}
          showUr={showUr}
          onToggleEn={() => setShowEn((on) => !on)}
          onToggleUr={() => setShowUr((on) => !on)}
        />

        {/* ── Intro (above verses, unique editorial content for SEO) ── */}
        <SurahIntro
          intro={getJuzContent(juzNum)?.intro}
          faqs={getJuzContent(juzNum)?.faqs}
          surahName={`Juz ${juzNum}`}
          pageUrl={jvUrl}
        >

        {/* Surah groups */}
        <div className={reader.late && loaded ? 'verses-arrived' : undefined} aria-busy={!loaded && !reader.error}>
          {groups.map(({ surah, items }) => (
            <div key={surah.number} className="juz-surah-group">
              <Link to={`/surah/${surah.englishName}`} className="star-card star-row juz-surah-header">
                <span className="star"><span>{surah.number}</span></span>
                <span className="star-card__title">{surah.englishName}</span>
                <span className="juz-surah-arabic" lang="ar" dir="rtl">{surah.name}</span>
              </Link>

              {items.map(({ verse, index }) => (
                <VerseCard
                  key={verse.number}
                  {...reader.cardProps(verse, index)}
                  script={quranScript}
                  showEn={showEn}
                  showUr={showUr}
                />
              ))}
              {!loaded && !reader.error && Array.from(
                { length: Math.min(GHOSTS, surah.versesCount - start.verse + 1) },
                (_, i) => (
                  <VerseGhost key={i} surahName={surah.englishName} surahNumber={surah.number} number={start.verse + i} />
                ),
              )}
            </div>
          ))}
          {reader.error && <VersesError what="Juz" onRetry={reader.retry} />}
        </div>

        </SurahIntro>

        {/* "Ayah options" — one sheet for the whole page */}
        <VerseActions {...reader.menuProps} />

        {/* Prev/Next — real links (not onClick buttons) so crawlers can follow them */}
        <div className="sv-nav" ref={navRef}>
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
