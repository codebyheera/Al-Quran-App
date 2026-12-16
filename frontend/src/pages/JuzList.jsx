/**
 * pages/JuzList.jsx — Grid of all 30 Juz
 *
 * Built from static data (data/juzSeo.js), not the API: where each Juz starts
 * never changes, so the page renders complete at once — and in the
 * prerendered HTML (scripts/prerender.js), so crawlers see all 30 Juz.
 */

import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Breadcrumb from '../components/Breadcrumb';
import { pageSeo } from '../data/pageSeo';
import { buildJuzListSchema } from '../data/juzListSchema';
import { getJuzStart, getParaName } from '../data/juzSeo';
import './JuzList.css';

const JUZ_LIST = Array.from({ length: 30 }, (_, i) => ({
  juzNumber: i + 1,
  paraName: getParaName(i + 1),
  start: getJuzStart(i + 1),
}));

export default function JuzList() {
  return (
    <div className="juz-list page-enter">
      <Helmet encodeSpecialCharacters={false}>
        <title>{pageSeo.juzList.title}</title>
        <meta name="description" content={pageSeo.juzList.description} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.juzList.path}`} />
        <script type="application/ld+json">{JSON.stringify(buildJuzListSchema())}</script>
      </Helmet>

      <div className="container">
        {/* ── Breadcrumb Navigation ───────────────────────── */}
        {/* BreadcrumbList is part of buildJuzListSchema's @graph above */}
        <Breadcrumb schema={false} crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Juz', href: '/juz' },
        ]} />

        <div className="jl-header">
          <h1>Juz</h1>
          <p className="text-muted">All 30 parts (Para) of the Holy Quran</p>
        </div>

        <div className="juz-grid">
          {JUZ_LIST.map(({ juzNumber, paraName, start }) => (
            <Link key={juzNumber} to={`/juz/${juzNumber}`} className="juz-card card">
              <div className="juz-card-content">
                <div className="juz-info">
                  <span className="juz-label">JUZ</span>
                  <span className="juz-number">{juzNumber}</span>
                  {paraName && <span className="juz-para-name">{paraName}</span>}
                </div>
                <div className="juz-divider"></div>
                <div className="juz-start">
                  <span className="juz-start-label text-muted">Starts at</span>
                  <span className="juz-start-value">
                    {start.surah.englishName} {start.surah.number}:{start.verse}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
