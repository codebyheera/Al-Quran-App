/**
 * pages/SearchPage.jsx — Quran search
 *
 * As you type: instant Surah / Ayah / Juz results (lib/searchEngine.js, no API) —
 * any spelling, typos, Arabic/Urdu names, "2:255", "para 30".
 * Enter: opens the result when the match is certain ("surah yaseen"), else
 * searches the verses' English translation (`?q=` → /api/search), with Load more.
 * Empty: popular Surahs and all 114 to browse.
 *
 * Every result is a card of the homepage's design (components/QuranTile.jsx,
 * .star-card in styles/global.css).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import api from '../lib/api';
import { pageSeo } from '../data/pageSeo';
import { SURAHS, getSurah } from '../data/surahIndex';
import { searchQuran } from '../lib/searchEngine';
import { moveActive } from '../components/SearchSuggestions';
import { AyahTile, JuzTile, SurahTile } from '../components/QuranTile';
import SelectMenu from '../components/SelectMenu';
import Breadcrumb from '../components/Breadcrumb';
import './SurahList.css';
import '../components/ListSearch.css';
import './SearchPage.css';

const PAGE_SIZE = 20;

// Yaseen, Ar-Rahmaan, Al-Mulk, Al-Kahf, Al-Waaqia; Juz 30 is the sixth card
const POPULAR = [36, 55, 67, 18, 56].map(getSurah);

// A Surah in another spelling, a known Ayah, a Juz and a word
const EXAMPLES = ['Rehman', 'Ayatul Kursi', 'Para 30', 'Mercy'];

const TYPE_OPTIONS = [
  { id: 'all', label: 'All Surahs' },
  { id: 'Meccan', label: 'Meccan', hint: 'Revealed in Makkah' },
  { id: 'Medinan', label: 'Medinan', hint: 'Revealed in Madinah' },
];

/** One instant result (an item of searchQuran). Focus stays in the search box. */
function ResultTile({ item, active }) {
  const props = { active, tabIndex: -1 };
  if (item.type === 'ayah') return <AyahTile surah={item.surah} ayah={item.ayah} label={item.label} {...props} />;
  if (item.type === 'juz') return <JuzTile juz={item.juz} numbered {...props} />;
  return <SurahTile surah={item.surah} {...props} />;
}

function track(event, params) {
  try { window.gtag?.('event', event, params); } catch { /* analytics is optional */ }
}

/** What Enter opens: "Surah Yaseen", "Al-Baqara 2:255", "Juz 30". */
function bestName(item) {
  if (item.type === 'juz') return `Juz ${item.juz}`;
  if (item.type === 'ayah') return item.label || `${item.surah.englishName} ${item.surah.number}:${item.ayah}`;
  return `Surah ${item.surah.englishName}`;
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const inputRef = useRef(null);

  // The URL param is the single source of truth for the verse search
  const urlQuery = (searchParams.get('q') || '').trim();

  const [input, setInput] = useState(urlQuery);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [verses, setVerses] = useState([]);
  const [terms, setTerms] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [revelation, setRevelation] = useState('all');

  const smart = useMemo(() => searchQuran(input), [input]);
  const typed = input.trim();
  const hasSuggestions = Boolean(typed) && smart.items.length > 0;

  // Verse search whenever the URL q param changes
  useEffect(() => {
    setInput(urlQuery); // keep the box in sync when landing from the homepage
    setActiveIndex(-1);
    setVerses([]);
    setTotal(0);
    setError(null);
    if (!urlQuery) return undefined;
    let cancelled = false;
    setLoading(true);
    api.get('/api/search', { params: { q: urlQuery, limit: PAGE_SIZE, offset: 0 } })
      .then(({ data }) => {
        if (cancelled) return;
        setVerses(data.matches || []);
        setTerms(data.terms || []);
        setTotal(data.total ?? (data.matches || []).length);
        setLoading(false);
        const surahHits = searchQuran(urlQuery).items.length;
        track('search', { search_term: urlQuery });
        if (!data.total && !surahHits) track('search_no_results', { search_term: urlQuery });
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.error || 'Search failed. Please try again.');
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [urlQuery]);

  // Esc leaves search (opened via the header button or Ctrl+K / "/"),
  // returning to the page the visitor came from.
  useEffect(() => {
    function handleEscape(e) {
      if (e.key !== 'Escape' || e.defaultPrevented) return; // prevented: it closed the Show menu
      if (location.key !== 'default') navigate(-1);
      else navigate('/');
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [location.key, navigate]);

  function loadMore() {
    setLoadingMore(true);
    api.get('/api/search', { params: { q: urlQuery, limit: PAGE_SIZE, offset: verses.length } })
      .then(({ data }) => {
        setVerses((prev) => [...prev, ...(data.matches || [])]);
        setLoadingMore(false);
      })
      .catch(() => setLoadingMore(false));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!typed) return;
    // A highlighted suggestion, or a certain match, opens directly.
    const picked = activeIndex >= 0 ? smart.items[activeIndex] : smart.best;
    if (picked) {
      navigate(picked.url);
      return;
    }
    setSearchParams({ q: typed });
  }

  // The examples fill the box, so the instant results show what each one does.
  // A plain word has none: it searches the verses.
  function tryQuery(q) {
    if (!searchQuran(q).items.length) {
      setSearchParams({ q });
      return;
    }
    setInput(q);
    setActiveIndex(-1);
    inputRef.current?.focus();
  }

  function handleKeyDown(e) {
    moveActive(e, smart.items.length, activeIndex, setActiveIndex);
  }

  const showVerses = urlQuery && urlQuery === typed;
  const browseList = revelation === 'all' ? SURAHS : SURAHS.filter((s) => s.revelation === revelation);

  return (
    <div className="search-page page-enter">
      <Helmet>
        <title>{pageSeo.search.title}</title>
        <meta name="description" content={pageSeo.search.description} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.search.path}`} />
      </Helmet>
      <div className="container">
        <Breadcrumb crumbs={[{ label: 'Home', href: '/' }, { label: 'Search', href: '/search' }]} />
        <h1 className="sp-title">Search the <span className="text-gold">Quran</span></h1>

        <form className="sp-form" onSubmit={handleSubmit} role="search">
          <input
            ref={inputRef}
            className="input sp-input"
            type="search"
            placeholder="Search by Surah name, ayah or word"
            aria-label="Search the Quran"
            value={input}
            onChange={(e) => { setInput(e.target.value); setActiveIndex(-1); }}
            onKeyDown={handleKeyDown}
            autoFocus
            autoComplete="off"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={hasSuggestions}
            aria-controls={hasSuggestions ? 'sp-suggestions' : undefined}
            aria-activedescendant={hasSuggestions && activeIndex >= 0 ? `sp-suggestions-${activeIndex}` : undefined}
          />
          <button type="submit" className="btn btn-primary">Search</button>
        </form>

        {!typed && (
          <div className="sp-examples" role="group" aria-label="Example searches">
            {EXAMPLES.map((q) => (
              <button key={q} type="button" className="sp-example" onClick={() => tryQuery(q)}>{q}</button>
            ))}
          </div>
        )}

        {/* Instant Surah / Ayah / Juz results */}
        {hasSuggestions && (
          <section className="sp-section">
            <h2 className="mb-2">Surahs and Ayahs</h2>
            {smart.didYouMean && (
              <p className="sp-dym">
                Did you mean <Link to={smart.didYouMean.url}>Surah {smart.didYouMean.surah.englishName}</Link>?
              </p>
            )}
            <ul id="sp-suggestions" role="listbox" aria-label="Surahs and Ayahs" className="surah-grid sp-instant">
              {smart.items.map((item, i) => (
                <li key={item.key} id={`sp-suggestions-${i}`} role="option" aria-selected={i === activeIndex}>
                  <ResultTile item={item} active={i === activeIndex} />
                </li>
              ))}
            </ul>
            {!showVerses && (
              <p className="sp-hint">
                Press <kbd>Enter</kbd> to {smart.best ? `open ${bestName(smart.best)}` : `search verses for “${typed}”`}.
              </p>
            )}
          </section>
        )}

        {typed && !smart.items.length && !showVerses && (
          <div className="list-empty sp-section">
            <p>No Surah matches <strong>“{typed}”</strong>.</p>
            <div className="list-empty-actions">
              <button type="button" className="list-empty-btn" onClick={() => setSearchParams({ q: typed })}>
                Search the verses
              </button>
            </div>
          </div>
        )}

        {/* Verse results */}
        {showVerses && (
          <section className="sp-section">
            <div className="list-toolbar sp-head">
              <h2>Verses</h2>
              {total > 0 && (
                <p className="list-count">{total} verse{total !== 1 ? 's' : ''} for “{urlQuery}”</p>
              )}
            </div>
            {loading && <div className="loading-center"><div className="spinner" /><p>Searching the verses</p></div>}
            {error && <p className="sp-error">{error}</p>}
            {!loading && !error && total === 0 && (
              <div className="list-empty">
                <p>No verses found for <strong>“{urlQuery}”</strong>.</p>
                <div className="list-empty-actions">
                  <button type="button" className="list-empty-btn" onClick={() => setSearchParams({})}>
                    Show all Surahs
                  </button>
                </div>
              </div>
            )}
            <div className="surah-grid list-cards">
              {verses.map((r) => (
                <Link
                  key={`${r.surahNumber}-${r.verseNumber}`}
                  to={`/surah/${r.surahName}#verse-${r.verseNumber}`}
                  className="star-card star-row sp-verse"
                >
                  <span className="star"><span>{r.verseNumber}</span></span>
                  <div>
                    <strong className="star-card__title">{r.surahName} {r.surahNumber}:{r.verseNumber}</strong>
                    <p className="sp-text">{highlightTerms(r.text, terms)}</p>
                  </div>
                </Link>
              ))}
            </div>
            {!loading && verses.length < total && (
              <div className="sp-more">
                <button type="button" className="btn btn-secondary" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? 'Loading' : `Load more (${total - verses.length} left)`}
                </button>
              </div>
            )}
          </section>
        )}

        {/* Nothing typed: popular + browse all Surahs */}
        {!typed && (
          <>
            <section className="sp-section">
              <h2 className="mb-2">Popular</h2>
              <div className="surah-grid list-cards">
                {POPULAR.map((s) => <SurahTile key={s.number} surah={s} />)}
                <JuzTile juz={30} numbered />
              </div>
            </section>

            <section className="sp-section">
              <div className="list-toolbar sp-head">
                <h2>All Surahs</h2>
                <div className="list-toolbar-end">
                  <p className="list-count" aria-live="polite">
                    {revelation === 'all' ? `${SURAHS.length} Surahs` : `${browseList.length} of ${SURAHS.length} Surahs`}
                  </p>
                  <SelectMenu id="sp-type" label="Show" options={TYPE_OPTIONS} value={revelation} onChange={setRevelation} />
                </div>
              </div>
              <div className="surah-grid list-cards">
                {browseList.map((s) => <SurahTile key={s.number} surah={s} />)}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Wrap matched words in <mark>, the same way the API matched them: a term of
 * 4+ letters marks every word starting with it ("forgiv" → "forgiveness"),
 * a shorter one only that whole word ("me" never marks "mercy").
 */
function highlightTerms(text, terms) {
  if (!terms.length) return text;
  const parts = terms.map((t) => (t.length < 4 ? `${escapeRegex(t)}\\b` : `${escapeRegex(t)}[\\w'-]*`));
  const re = new RegExp(`\\b(?:${parts.join('|')})`, 'gi');
  const out = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(<mark key={m.index} className="sp-highlight">{m[0]}</mark>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
