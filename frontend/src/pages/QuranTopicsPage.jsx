/**
 * pages/QuranTopicsPage.jsx — /quran-verses: hub of the "Quran Verses by
 * Topic" pages. Static content, prerendered as a full snapshot.
 */

import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { IconBook2 } from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import TopicTile, { TOPIC_COUNTS } from '../components/TopicTile';
import { VOTD_LIST } from '../data/verseOfDay';
import {
  QURAN_TOPICS, TOPICS_HUB_SEO, buildTopicsHubSchema,
} from '../data/quranTopics';
import './QuranTopics.css';

const PAGE_URL = `https://alquranhub.org${TOPICS_HUB_SEO.path}`;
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
        <script type="application/ld+json">{JSON.stringify(buildTopicsHubSchema(TOPIC_COUNTS))}</script>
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

        <ul className="qt-hub-grid list-cards">
          {QURAN_TOPICS.map((t) => (
            <li key={t.slug}><TopicTile topic={t} title={t.h1} headingTag="h2" /></li>
          ))}
        </ul>

        <section className="star-card star-cta" aria-labelledby="qt-cta-title">
          <div className="star-row star-cta__main">
            <span className="star star--icon" aria-hidden="true"><IconBook2 stroke={1.7} /></span>
            <div>
              <h2 id="qt-cta-title" className="star-card__title">Verse of the Day</h2>
              <p className="star-card__sub">One of these passages is chosen for every day of the year. Read today&apos;s ayah, listen to it and share it.</p>
            </div>
          </div>
          <Link to="/verse-of-the-day" className="btn btn-primary">See today&apos;s verse</Link>
        </section>
      </div>
    </div>
  );
}
