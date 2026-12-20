/**
 * pages/QuranTopicsPage.jsx — /quran-verses: hub of the "Quran Verses by
 * Topic" pages. Static content, prerendered as a full snapshot.
 */

import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import { VOTD_LIST, VOTD_THEMES } from '../data/verseOfDay';
import {
  QURAN_TOPICS, TOPICS_HUB_SEO, topicPath, buildTopicsHubSchema,
} from '../data/quranTopics';
import './QuranTopics.css';

const PAGE_URL = `https://alquranhub.org${TOPICS_HUB_SEO.path}`;
const COUNTS = VOTD_LIST.reduce((acc, e) => ({ ...acc, [e.theme]: (acc[e.theme] || 0) + 1 }), {});
const TOTAL = VOTD_LIST.length;

export default function QuranTopicsPage() {
  return (
    <div className="qt-page">
      <Helmet>
        <title>{TOPICS_HUB_SEO.title}</title>
        <meta name="description" content={TOPICS_HUB_SEO.description} />
        <meta name="keywords" content={TOPICS_HUB_SEO.keywords} />
        <link rel="canonical" href={PAGE_URL} />
        <meta property="og:title" content={TOPICS_HUB_SEO.title} />
        <meta property="og:description" content={TOPICS_HUB_SEO.description} />
        <meta property="og:url" content={PAGE_URL} />
        <script type="application/ld+json">{JSON.stringify(buildTopicsHubSchema(COUNTS))}</script>
      </Helmet>

      {/* Same width and side padding as the Surah and Juz pages (.container) */}
      <div className="container qt-inner">
        <Breadcrumb schema={false} crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Quran Verses by Topic', href: TOPICS_HUB_SEO.path },
        ]} />

        <header className="qt-header">
          <h1>Quran Verses by <span className="text-gold">Topic</span></h1>
          <p className="qt-intro">
            {TOTAL} hand-picked passages from the Holy Quran, grouped by what they speak about: patience,
            Allah&apos;s mercy, duas, gratitude, prayer, rizq, parents and more. Every ayah is shown in Arabic with
            English and Urdu translation, and you can listen to its recitation.
          </p>
        </header>

        <ul className="qt-hub-grid">
          {QURAN_TOPICS.map((t) => (
            <li key={t.slug}>
              {/* className stays exactly "qt-hub-card": scripts/prerender.js counts it */}
              <Link to={topicPath(t)} className="qt-hub-card">
                <div className="qt-hub-text">
                  <h2 className="qt-hub-title">{t.h1}</h2>
                  <span className="qt-hub-count">{COUNTS[t.theme] || 0} passages →</span>
                </div>
                <span className="qt-hub-ur" lang="ur" dir="rtl">{VOTD_THEMES[t.theme]?.ur}</span>
              </Link>
            </li>
          ))}
        </ul>

        <section className="qt-cta" aria-labelledby="qt-cta-title">
          <h2 id="qt-cta-title">Verse of the Day</h2>
          <p>One of these passages is chosen for every day of the year. Read today&apos;s ayah, listen to it and share it.</p>
          <Link to="/verse-of-the-day" className="btn btn-primary">See today&apos;s Verse of the Day →</Link>
        </section>
      </div>
    </div>
  );
}
