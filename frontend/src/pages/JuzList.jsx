/**
 * pages/JuzList.jsx — Grid of all 30 Juz
 *
 * Built from static data (data/juzSeo.js), not the API: where each Juz starts
 * never changes, so the page renders complete at once — and in the
 * prerendered HTML (scripts/prerender.js), so crawlers see all 30 Juz.
 */

import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Breadcrumb from '../components/Breadcrumb';
import ListSearch from '../components/ListSearch';
import { pageSeo } from '../data/pageSeo';
import { buildJuzListSchema } from '../data/juzListSchema';
import { getJuzStart, getParaName } from '../data/juzSeo';
import { matchJuz } from '../lib/searchEngine';
import './JuzList.css';

const JUZ_LIST = Array.from({ length: 30 }, (_, i) => ({
  juzNumber: i + 1,
  paraName: getParaName(i + 1),
  start: getJuzStart(i + 1),
}));

export default function JuzList() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const q = query.trim();

  // A number ("30", "para 30"), a Para name in any spelling ("amma",
  // "tabarak") or a Surah in it ("kahf"). Best match first.
  const matches = useMemo(() => matchJuz(q), [q]);
  const shown = matches === null ? JUZ_LIST : matches.map((m) => JUZ_LIST[m.juz - 1]);

  // "2 Juz with Al-Kahf" when every result came from the same Surah.
  const viaSurah = matches?.length && matches.every((m) => m.surah === matches[0].surah) ? matches[0].surah : null;
  const count = matches === null
    ? `${JUZ_LIST.length} Juz`
    : viaSurah ? `${matches.length} Juz with ${viaSurah}` : `${matches.length} of ${JUZ_LIST.length} Juz`;

  const openTop = () => { if (shown.length && matches !== null) navigate(`/juz/${shown[0].juzNumber}`); };

  return (
    <div className="juz-list page-enter">
      <Helmet encodeSpecialCharacters={false}>
        <title>{pageSeo.juzList.title}</title>
        <meta name="description" content={pageSeo.juzList.description} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.juzList.path}`} />
        <script type="application/ld+json">{JSON.stringify(buildJuzListSchema())}</script>
      </Helmet>

      <div className="container jl-inner">
        {/* BreadcrumbList is part of buildJuzListSchema's @graph above */}
        <Breadcrumb schema={false} crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Juz', href: '/juz' },
        ]} />

        <header className="jl-header">
          <h1>Juz of the <span className="text-gold">Holy Quran</span></h1>
          <p className="jl-intro text-muted">
            The Holy Quran is divided into 30 parts of about equal length, called Juz in Arabic and
            Para or Sipara in Urdu, so it can be read in full over a month. Each Para is known by its
            opening words, such as Alif Lam Meem or Amma. Find one by its number, its name or a Surah in it.
          </p>
        </header>

        <div className="list-toolbar">
          <ListSearch
            value={query}
            onChange={setQuery}
            onEnter={openTop}
            label="Search Juz"
            placeholder="Search Juz: 30, Amma, Kahf"
          />
          <div className="list-toolbar-end">
            <p className="list-count" aria-live="polite">{count}</p>
          </div>
        </div>

        {shown.length === 0 && (
          <div className="list-empty">
            <p>No Juz matches <strong>“{q}”</strong>.</p>
            <div className="list-empty-actions">
              <button type="button" className="list-empty-btn" onClick={() => setQuery('')}>
                Show all Juz
              </button>
              <Link to={`/search?q=${encodeURIComponent(q)}`} className="list-empty-btn">
                Search the whole Quran
              </Link>
            </div>
          </div>
        )}

        {/* "juz-card" is counted by scripts/prerender.js (all 30) */}
        <div className="juz-grid" hidden={shown.length === 0}>
          {shown.map(({ juzNumber, paraName, start }) => (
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
