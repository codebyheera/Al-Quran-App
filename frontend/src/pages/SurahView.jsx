/**
 * pages/SurahView.jsx — Full Surah reader
 * Displays Arabic text, translations, verse numbers, audio per verse and
 * bookmark per verse, with Previous/Next navigation.
 *
 * Everything but the ayahs themselves is in the site's own code, so the page
 * opens at once; the ayahs come from lib/quranData.js.
 */

import { Fragment, useEffect } from "react";
import { useParams, Link, useLocation, Navigate } from "react-router-dom";
import { resolveSurahSlug } from "../lib/surahSlug";
import NotFound from "./NotFound";
import ReadingToolbar from "../components/ReadingToolbar";
import { useAudio } from "../context/AudioContext";
import { queuePrefetch } from "../lib/audioCache";
import { Helmet } from "react-helmet-async";
import { IconPlayerPauseFilled, IconPlayerPlayFilled } from "@tabler/icons-react";
import Breadcrumb from "../components/Breadcrumb";
import SurahFaqSection from "../components/SurahFaqSection";
import { getSurahFaqs } from "../data/surahFaqs";
import { getSurahSeo } from "../data/surahSeo";
import SurahIntro, { stripLinks } from "../components/SurahIntro";
import SurahSchema from "../components/seo/SurahSchema";
import { getSurahContent } from "../data/surah-content";
import { AYAH_PAGES, ayahPath } from "../data/ayahIndex";
import { getSurahJuz } from "../data/juzSeo";
import { SURAHS } from "../data/surahIndex";
import { getRevelationOrder } from "../data/surahRevelationOrder";
import { useReadingTimer } from "../hooks/useReadingTimer";
import useArabicFontSize from "../hooks/useArabicFontSize";
import useTranslationFontSize from "../hooks/useTranslationFontSize";
import useQuranScript from "../hooks/useQuranScript";
import useQuranReader from "../hooks/useQuranReader";
import usePrefetchNext from "../hooks/usePrefetchNext";
import GoToVerse from "../components/GoToVerse";
import VerseActions from "../components/VerseActions";
import VerseCard, { VerseGhost, VersesError } from "../components/VerseCard";
import "./SurahView.css";

const GHOSTS = 5;
const verseId = (v) => `verse-${v.number}`;

// /surah/:id accepts any spelling of a Surah (old links and Google results
// use /surah/Ar-Rahman, /surah/Ya-Sin, /surah/55 …) and sends it to the
// canonical URL (/surah/Ar-Rahmaan), keeping the #verse hash. A name that
// matches no Surah gets the 404 page instead of a failed load.
export default function SurahView() {
  const { id } = useParams();
  const location = useLocation();
  const slug = resolveSurahSlug(id);
  if (!slug) return <NotFound />;
  if (slug !== id) {
    return <Navigate replace to={{ pathname: `/surah/${slug}`, search: location.search, hash: location.hash }} />;
  }
  return <SurahReader key={slug} info={SURAHS.find((s) => s.englishName === slug)} />;
}

function SurahReader({ info }) {
  useReadingTimer(); // counts active time on this page toward the daily reading streak
  const surahNum = info.number;
  // Same names the Surah data uses, for the SEO helpers
  const surah = {
    surahName: info.englishName,
    arabicName: info.name,
    nameTranslation: info.nameTranslation,
    revelation: info.revelation,
    versesCount: info.versesCount,
  };

  const [fontSize, setArabicFontSize] = useArabicFontSize();
  const [translationFontSize, setTranslationFontSize] = useTranslationFontSize();
  const [quranScript] = useQuranScript();
  const { showEn, setShowEn, showUr, setShowUr, setPreferredLanguage } = useAudio();
  const reader = useQuranReader("surah", surahNum, verseId);
  const { loaded, shown, playlist, playingNow } = reader;

  // Once the Surah is here, quietly download its first few ayahs' audio, so
  // Play starts at once instead of waiting for the audio server.
  useEffect(() => {
    if (playlist.length) queuePrefetch(playlist.slice(0, 4).map((v) => v.audio || v.audioUrl));
  }, [playlist]);

  const previous = SURAHS[surahNum - 2];
  const next = SURAHS[surahNum];
  const navRef = usePrefetchNext("surah", next?.number, loaded);

  // Turning a translation ON is also a statement of preference, so it's
  // recorded as one — that keeps this page and the navbar switcher in sync.
  // Turning one OFF just hides the text; the stored preference stays put.
  const toggleEn = () => {
    if (showEn) setShowEn(false);
    else setPreferredLanguage("english", { applyAudio: false });
  };
  const toggleUr = () => {
    if (showUr) setShowUr(false);
    else setPreferredLanguage("urdu", { applyAudio: false });
  };

  const faqItems = getSurahFaqs(surahNum);
  const surahContentData = getSurahContent(surah.surahName);
  const seo = getSurahSeo(surahNum, surah);
  const pageTitle = seo.title.replace(/&amp;/g, "&");
  const pageDescription = seo.description.replace(/&amp;/g, "&");

  // One URL per Surah: /surah/105, /surah/al-fil and /surah/Al-Fil all render
  // this page (shared and "Continue Reading" links use the number), so every
  // URL signal points at the slug the prerendered page lives at.
  const canonicalPath = `/surah/${surah.surahName}`;
  const canonicalUrl = `https://alquranhub.org${canonicalPath}`;

  // Juz this Surah falls in (Al-Baqara spans 1–3), linked under the title.
  const surahJuz = getSurahJuz(surahNum);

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
      style={{ "--arabic-font-size": `${fontSize}rem`, "--translation-font-size": `${translationFontSize}rem` }}
    >
      <Helmet encodeSpecialCharacters={false}>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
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
          juzStart: surahJuz[0],
          juzEnd: surahJuz[surahJuz.length - 1],
        }}
        faqs={schemaFaqs}
        pageTitle={pageTitle}
        pageDescription={pageDescription}
      />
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
              {" · "}
              {surahJuz.map((j, i) => (
                <Fragment key={j}>
                  {i > 0 && ", "}
                  <Link to={`/juz/${j}`} className="sv-juz-link">Juz {j}</Link>
                </Fragment>
              ))}
            </p>
          </div>
          <div className="sv-header-actions">
            <button
              type="button"
              className={`btn sv-play-btn ${playingNow ? "btn-secondary" : "btn-primary"}`}
              onClick={reader.playAll}
            >
              {playingNow ? <IconPlayerPauseFilled size={16} /> : <IconPlayerPlayFilled size={16} />}
              {playingNow ? "Pause" : "Play"}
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
          onArabicSizeChange={(delta) => setArabicFontSize(fontSize + delta)}
          translationSize={translationFontSize}
          onTranslationSizeChange={(delta) => setTranslationFontSize(translationFontSize + delta)}
          showEn={showEn}
          showUr={showUr}
          onToggleEn={toggleEn}
          onToggleUr={toggleUr}
        >
          <GoToVerse total={surah.versesCount} surahName={surah.surahName} showAll={reader.showAll} />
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
        {reader.error ? (
          <VersesError what="Surah" onRetry={reader.retry} />
        ) : !loaded ? (
          <div className="verse-list" aria-busy="true">
            {Array.from({ length: Math.min(GHOSTS, surah.versesCount) }, (_, i) => (
              <VerseGhost key={i} surahName={surah.surahName} surahNumber={surahNum} number={i + 1} />
            ))}
          </div>
        ) : (
          <div className={`verse-list${reader.late ? " verses-arrived" : ""}`}>
            {shown.map((verse, index) => (
              <VerseCard
                key={verse.number}
                {...reader.cardProps(verse, index)}
                script={quranScript}
                showEn={showEn}
                showUr={showUr}
              />
            ))}
          </div>
        )}
        </SurahIntro>

        {/* "Ayah options" — one sheet for the whole page */}
        <VerseActions {...reader.menuProps} />

        {/* ── Links to the single ayah pages, for Surahs that have them ── */}
        {AYAH_PAGES[surahNum] && (
          <section className="sv-ayahs" aria-labelledby="sv-ayahs-title">
            <h2 id="sv-ayahs-title">{AYAH_PAGES[surahNum].commonName} Ayat by Ayat</h2>
            <p>Open an ayat to read its word by word meaning and explanation.</p>
            <ul className="list-cards">
              {AYAH_PAGES[surahNum].ayahs.map((a) => (
                <li key={a.number}>
                  <Link className="star-card star-row" to={ayahPath(surahNum, a.number)}>
                    <span className="star" aria-hidden="true"><span>{a.number}</span></span>
                    <span className="star-card__title">Ayat {a.number}: {a.name}</span>
                  </Link>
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
        <div className="sv-nav" ref={navRef}>
          {previous ? (
            <Link to={`/surah/${previous.englishName}`} className="btn btn-secondary">
              ← Previous Surah
            </Link>
          ) : (
            <button className="btn btn-secondary" disabled>← Previous Surah</button>
          )}
          <Link to="/surah" className="btn btn-ghost">
            All Surahs
          </Link>
          {next ? (
            <Link to={`/surah/${next.englishName}`} className="btn btn-secondary">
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
