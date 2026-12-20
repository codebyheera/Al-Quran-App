/**
 * pages/SurahList.jsx — Grid of all 114 Surahs
 * Fetches from /api/surah. The search uses lib/searchEngine (the homepage's
 * engine), so any spelling, typo, Arabic or Urdu name or number finds a Surah.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { matchSurahs, searchQuran } from '../lib/searchEngine';
import api from '../lib/api';
import Breadcrumb from '../components/Breadcrumb';
import { pageSeo } from '../data/pageSeo';
import { buildSurahListSchema } from '../data/surahListSchema';
import './SurahList.css';
import SurahCard from '../components/SurahCard';
import SelectMenu from '../components/SelectMenu';
import { IconArrowRight } from '@tabler/icons-react';
import ListSearch from '../components/ListSearch';

// The prerendered /surah page (scripts/prerender.js) embeds the Surah list, so
// the page renders complete on first paint without waiting for the API:
// window.__PRELOADED_SURAH_LIST__ during the build-time render, and the
// #preloaded-surah-list script tag in the browser.
function getPreloadedSurahList() {
  if (typeof window !== 'undefined' && window.__PRELOADED_SURAH_LIST__) {
    return window.__PRELOADED_SURAH_LIST__;
  }
  if (typeof document !== 'undefined') {
    const scriptEl = document.getElementById('preloaded-surah-list');
    if (scriptEl) {
      try { return JSON.parse(scriptEl.textContent); } catch { /* fall back to the API */ }
    }
  }
  return null;
}

const TYPE_OPTIONS = [
  { id: 'all', label: 'All Surahs' },
  { id: 'Meccan', label: 'Meccan', hint: 'Revealed in Makkah' },
  { id: 'Medinan', label: 'Medinan', hint: 'Revealed in Madinah' },
];

// An Ayah or Juz the query names ("2:255", "ayatul kursi", "para 30"), shown
// as a link above the list: the list itself only holds Surahs.
function jumpLabel(item) {
  if (item.type === 'juz') return `Juz ${item.juz}`;
  return `${item.label || item.surah.englishName}, Ayah ${item.ayah}`;
}

export default function SurahList() {
  const navigate = useNavigate();
  const [preloaded] = useState(getPreloadedSurahList);
  const [surahs, setSurahs] = useState(preloaded || []);
  const [loading, setLoading] = useState(!preloaded);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (preloaded) return;
    api.get('/api/surah')
      .then(({ data }) => { setSurahs(data); setLoading(false); })
      .catch(() => { setError('Failed to load Surahs'); setLoading(false); });
  }, [preloaded]);

  const [type, setType] = useState('all');

  const q = query.trim();

  // Same search engine as the homepage: any spelling, typos, "surah …",
  // Arabic and Urdu names, numbers. Results come best match first.
  const matches = useMemo(() => matchSurahs(q), [q]);
  const smart = useMemo(() => searchQuran(q, { limit: 6 }), [q]);
  const jumps = smart.items.filter((it) => it.type !== 'surah' && it.score >= 90).slice(0, 2);

  const filtered = useMemo(() => {
    const byNumber = new Map(surahs.map((s) => [s.number, s]));
    const list = matches === null ? surahs : matches.map((m) => byNumber.get(m.number)).filter(Boolean);
    return type === 'all' ? list : list.filter((s) => s.revelation === type);
  }, [surahs, matches, type]);
  const searching = matches !== null || type !== 'all';

  // Enter opens the sure match (a Surah, Ayah or Juz), else the top result.
  function openTop() {
    if (smart.best) navigate(smart.best.url);
    else if (matches !== null && filtered.length) navigate(`/surah/${filtered[0].englishName}`);
    else if (jumps.length) navigate(jumps[0].url);
  }

  if (loading) return (
    <div className="loading-center">
      <Helmet encodeSpecialCharacters={false}>
        <title>{pageSeo.surahList.title}</title>
        <meta name="description" content={pageSeo.surahList.description} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.surahList.path}`} />
      </Helmet>
      <div className="spinner" />
      <p>Loading Surahs…</p>
    </div>
  );
  if (error) return (
    <div className="loading-center">
      <Helmet encodeSpecialCharacters={false}>
        <title>{pageSeo.surahList.title}</title>
        <meta name="description" content={pageSeo.surahList.description} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.surahList.path}`} />
      </Helmet>
      <p style={{ color: 'var(--error)' }}>{error}</p>
    </div>
  );

  return (
    <div className="surah-list page-enter">
      <Helmet encodeSpecialCharacters={false}>
        <title>{pageSeo.surahList.title}</title>
        <meta name="description" content={pageSeo.surahList.description} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.surahList.path}`} />
        <script type="application/ld+json">{JSON.stringify(buildSurahListSchema(surahs))}</script>
      </Helmet>


      <div className="container sl-inner">
        {/* BreadcrumbList is part of buildSurahListSchema's @graph above */}
        <Breadcrumb schema={false} crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Surahs', href: '/surah' },
        ]} />

        <header className="sl-header">
          <h1>Surahs of the <span className="text-gold">Holy Quran</span></h1>
          {/* "sl-intro" is checked by scripts/prerender.js */}
          <p className="sl-intro text-muted">
            The Holy Quran is divided into 114 Surahs (chapters), revealed over 23 years to Prophet Muhammad ﷺ.
            Of these, 86 are Meccan (revealed in Makkah) and 28 are Medinan (revealed in Madinah). The shortest
            Surah is Al-Kawthar (3 verses) and the longest is Al-Baqarah (286 verses). Browse the complete list
            below to read, listen, and reflect.
          </p>
        </header>

        <div className="list-toolbar">
          <ListSearch
            value={query}
            onChange={setQuery}
            onEnter={openTop}
            label="Search Surahs"
            placeholder="Search Surah: Yaseen, Mulk, 36"
          />

          <div className="list-toolbar-end">
            <p className="list-count" aria-live="polite">
              {searching ? `${filtered.length} of ${surahs.length} Surahs` : `${surahs.length} Surahs`}
            </p>
            <SelectMenu id="sl-type" label="Show" options={TYPE_OPTIONS} value={type} onChange={setType} />
          </div>
        </div>

        {jumps.length > 0 && (
          <div className="list-jumps">
            {jumps.map((it) => (
              <Link key={it.key} to={it.url} className="list-jump">
                <span className="list-jump-label">{it.type === 'juz' ? 'Open' : 'Go to'}</span>
                <span className="list-jump-name">{jumpLabel(it)}</span>
                <IconArrowRight size={16} stroke={2} aria-hidden="true" />
              </Link>
            ))}
          </div>
        )}

        {filtered.length > 0 ? (
          <div className="surah-grid">
            {filtered.map((s) => (
              <SurahCard key={s.number} surah={s} />
            ))}
          </div>
        ) : jumps.length === 0 && (
          <div className="list-empty">
            <p>
              No Surah matches {q ? <strong>“{q}”</strong> : 'this filter'}
              {q && type !== 'all' ? ` in ${type} Surahs` : ''}.
            </p>
            <div className="list-empty-actions">
              <button type="button" className="list-empty-btn" onClick={() => { setQuery(''); setType('all'); }}>
                Show all Surahs
              </button>
              {q && (
                <Link to={`/search?q=${encodeURIComponent(q)}`} className="list-empty-btn">
                  Search the whole Quran
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
