/**
 * pages/Home.jsx — Landing page
 * Shows hero, Surah/Juz cards, search bar, and recent bookmarks
 */

import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback, useMemo, startTransition } from 'react';
import { useBookmarks } from '../context/BookmarkContext';
import { Helmet } from 'react-helmet-async';
import { lazy, Suspense } from 'react';
import api from '../lib/api';
import { searchQuran } from '../lib/searchEngine';
import SearchSuggestions, { moveActive } from '../components/SearchSuggestions';
import { SURAHS, getSurah } from '../data/surahIndex';
import { BlogCard } from '../components/BlogCard';
import PrayerTimes from '../components/PrayerTimes';
import StreakWidget from '../components/StreakWidget';
import { pageSeo } from '../data/pageSeo';
import { buildFounderPerson } from '../data/aboutSchema';
import { getLastReading } from '../lib/readingProgress';
import './Home.css';
import './SurahList.css';
import { JuzTile, SurahTile } from '../components/QuranTile';
import AskNoorPromo from '../components/AskNoorPromo';

const VerseOfDay    = lazy(() => import('../components/VerseOfDay'));
const TasbihCounter = lazy(() => import('../components/TasbihCounter'));

const FEATURES = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3v5Z" />
        <path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3v5Z" />
      </svg>
    ),
    title: 'Top Reciters',
    desc: 'Listen to beautiful recitations by Mishary Al-Afasy, Abdul Rahman Al-Sudais, and more.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 6.5c-1.5-1-3.5-1.5-5.5-1.5C5.3 5 4.1 5.2 3 5.5v13c1.1-.3 2.3-.5 3.5-.5 2 0 4 .5 5.5 1.5 1.5-1 3.5-1.5 5.5-1.5 1.2 0 2.4.2 3.5.5v-13c-1.1-.3-2.3-.5-3.5-.5-2 0-4 .5-5.5 1.5Z" />
        <path d="M12 6.5v13" />
      </svg>
    ),
    title: 'Arabic with Translation',
    desc: 'Read every Surah with clear Arabic text, English translation, and word-by-word meaning.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 3h12v18l-6-4-6 4V3Z" />
      </svg>
    ),
    title: 'Bookmark Any Verse',
    desc: 'Save your favorite verses and pick up right where you left off, anytime.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5l-8-3Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
    title: '100% Ad-Free',
    desc: 'No ads, no banners, no tracking. Just you and the words of Allah.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="6" y="2" width="12" height="20" rx="2" />
        <path d="M11 18h2" />
      </svg>
    ),
    title: 'Mobile Friendly',
    desc: 'Works well on every device, so you can read and listen comfortably on your phone or tablet.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 1 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z" />
      </svg>
    ),
    title: 'Completely Free',
    desc: 'Al-Quran Hub is free and will always stay free. It is built as sadaqah jariyah for the Ummah.',
  },
];

// Popular Surahs — static quick-access shown on the home page
// (names, harakat Arabic names and verse counts from data/surahIndex.js)
const POPULAR = [1, 2, 18, 36, 55, 56, 67, 93, 94, 112, 113, 114].map(getSurah);

/** Start Reading card */
function ModeCard({ to, icon, title, sub, ariaLabel }) {
  return (
    <Link to={to} className="star-card star-row mode-card" aria-label={ariaLabel}>
      <span className="star star--icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {icon}
        </svg>
      </span>
      <div>
        <h3 className="star-card__title">{title}</h3>
        <p className="star-card__sub">{sub}</p>
      </div>
    </Link>
  );
}

export default function Home() {
  const [query, setQuery] = useState('');
  const [listsReady, setListsReady] = useState(false);
  const [recentBlogs, setRecentBlogs] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchWrapperRef = useRef(null);
  const navigate = useNavigate();
  const { bookmarks } = useBookmarks();
  const [lastReading, setLastReading] = useState(null);

  // Read on mount only (not during render) so this stays SSR/prerender-safe —
  // localStorage doesn't exist in the Node build that generates static HTML.
  useEffect(() => {
    setLastReading(getLastReading());
  }, []);

  // The 144 Surah and Juz cards are far below the first screen, so they stay out
  // of the first render, which would keep the page from responding for longer.
  // A transition builds them in small steps right after. Until then .home-cards
  // holds their space (Home.css), so nothing below moves.
  useEffect(() => { startTransition(() => setListsReady(true)); }, []);

  useEffect(() => {
    api.get('/api/blogs', { params: { page: 1, limit: 3 } })
      .then(({ data }) => setRecentBlogs(data.blogs || []))
      .catch((err) => console.error('Could not fetch recent blogs', err));
  }, []);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    function onClickOutside(e) {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') setDropdownOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const smart = useMemo(() => searchQuran(query, { limit: 6 }), [query]);
  const showDropdown = dropdownOpen && smart.items.length > 0;

  // Enter opens a highlighted or certain result ("surah yaseen", "2:255");
  // anything else goes to the full search page.
  function handleSearch(e) {
    e.preventDefault();
    setDropdownOpen(false);
    const picked = activeIndex >= 0 && showDropdown ? smart.items[activeIndex] : smart.best;
    if (picked) navigate(picked.url);
    else if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  function handleQueryChange(e) {
    setQuery(e.target.value);
    setActiveIndex(-1);
    setDropdownOpen(true);
  }

  function handleQueryKeyDown(e) {
    if (showDropdown) moveActive(e, smart.items.length, activeIndex, setActiveIndex);
  }

  const homeJsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://alquranhub.org/#website',
        url: 'https://alquranhub.org/',
        name: 'Al-Quran Hub',
        description: 'Al-Quran Hub is a free, ad-free platform to read, listen and reflect on the Holy Quran.',
        inLanguage: 'en',
        publisher: { '@id': 'https://alquranhub.org/#organization' },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: 'https://alquranhub.org/search?q={search_term_string}',
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': 'https://alquranhub.org/#organization',
        name: 'Al-Quran Hub',
        url: 'https://alquranhub.org/',
        logo: {
          '@type': 'ImageObject',
          url: 'https://alquranhub.org/android-chrome-512x512.png',
          width: 512,
          height: 512,
        },
        founder: { '@id': 'https://alquranhub.org/#founder' },
      },
      {
        '@type': 'WebPage',
        '@id': 'https://alquranhub.org/#webpage',
        url: 'https://alquranhub.org/',
        name: pageSeo.home.title,
        description: 'Explore all 114 Surahs and 30 Juz with Arabic text, English translation, audio recitation, prayer times, and daily Verse of the Day.',
        inLanguage: 'en',
        isPartOf: { '@id': 'https://alquranhub.org/#website' },
        about: { '@id': 'https://alquranhub.org/#organization' },
        publisher: { '@id': 'https://alquranhub.org/#organization' },
        primaryImageOfPage: { '@type': 'ImageObject', url: 'https://alquranhub.org/og-image.png' },
      },
      buildFounderPerson(),
    ],
  });

  return (
    <div className="home page-enter">
      <Helmet>
        <title>{pageSeo.home.title}</title>
        <meta name="description" content={pageSeo.home.description} />
        <meta name="keywords" content={pageSeo.home.keywords} />
        <meta property="og:title" content={pageSeo.home.title} />
        <meta property="og:description" content={pageSeo.home.description} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.home.path}`} />
        <script type="application/ld+json">{homeJsonLd}</script>
      </Helmet>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-content">
          <div className="hero-bismillah arabic">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
          <h1 className="hero-title">
            Read the <span className="text-gold">Holy Quran</span>
          </h1>
          <p className="hero-subtitle">
            Browse all 114 Surahs and 30 Juz with Arabic text, English translation, and audio recitation.
          </p>

          {/* Search */}
          <div className="hero-search-wrapper" ref={searchWrapperRef}>
            <form className="hero-search" onSubmit={handleSearch}>
              <input
                className="input"
                type="text"
                placeholder="Search by Surah name, ayah or word"
                aria-label="Search the Quran"
                value={query}
                onChange={handleQueryChange}
                onKeyDown={handleQueryKeyDown}
                onFocus={() => query.trim() && setDropdownOpen(true)}
                autoComplete="off"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showDropdown}
                aria-controls={showDropdown ? 'home-suggestions' : undefined}
                aria-activedescendant={showDropdown && activeIndex >= 0 ? `home-suggestions-${activeIndex}` : undefined}
              />
              <button type="submit" className="btn btn-primary">Search</button>
            </form>

            {showDropdown && (
              <div className="search-dropdown">
                <SearchSuggestions
                  id="home-suggestions"
                  items={smart.items}
                  didYouMean={smart.didYouMean}
                  activeIndex={activeIndex}
                  onPick={() => setDropdownOpen(false)}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="container">
        {/* ── Daily Reading Goal — its own section, first after the hero ── */}
        <StreakWidget />

        {/* ── Quick Access ──────────────────────────────────── */}
        <section className="home-section">
          <div className="flex-between mb-2">
            <h2>Start Reading</h2>
          </div>
          <div className="home-mode-cards home-cards">
            <ModeCard
              to="/surah"
              title="By Surah"
              sub="Browse all 114 chapters"
              icon={<>
                <path d="M12 6.5c-1.5-1-3.5-1.5-5.5-1.5C5.3 5 4.1 5.2 3 5.5v13c1.1-.3 2.3-.5 3.5-.5 2 0 4 .5 5.5 1.5 1.5-1 3.5-1.5 5.5-1.5 1.2 0 2.4.2 3.5.5v-13c-1.1-.3-2.3-.5-3.5-.5-2 0-4 .5-5.5 1.5Z" />
                <path d="M12 6.5v13" />
              </>}
            />
            <ModeCard
              to="/juz"
              title="By Juz"
              sub="Browse all 30 parts"
              icon={<>
                <path d="M12 3 2 8l10 5 10-5-10-5Z" />
                <path d="M2 12l10 5 10-5" />
                <path d="M2 16l10 5 10-5" />
              </>}
            />
            <ModeCard
              to={lastReading ? lastReading.url : '/surah'}
              title="Continue Reading"
              sub={lastReading
                ? `${lastReading.surahName} · Ayah ${lastReading.ayahNumber}`
                : 'Start your Quran reading journey'}
              ariaLabel={lastReading
                ? `Continue reading Surah ${lastReading.surahName}, Ayah ${lastReading.ayahNumber}`
                : 'Start your Quran reading journey'}
              icon={<>
                <path d="M3 11a9 9 0 1 0 2.6-6.3" />
                <path d="M3 4v5h5" />
                <path d="M12 8v4l3 2" />
              </>}
            />
            <ModeCard
              to="/bookmarks"
              title="Bookmarks"
              sub={`${bookmarks.length} saved verses`}
              icon={<path d="M6 3h12v18l-6-4-6 4V3Z" />}
            />
          </div>
        </section>

        {/* ── Popular Surahs ────────────────────────────────── */}
        <section className="home-section">
          <div className="flex-between mb-2">
            <h2>Popular Surahs</h2>
            <Link to="/surah" className="btn btn-ghost" style={{ fontSize: '0.85rem' }}>View All →</Link>
          </div>
          <div className="surah-grid home-cards">
            {POPULAR.map((s) => <SurahTile key={s.number} surah={s} />)}
          </div>
        </section>

        {/* ── Ask Noor (Islamic AI chatbot) ──────────────────── */}
        <section className="home-section">
          <AskNoorPromo />
        </section>

        {/* ── Prayer Times ──────────────────────────────────── */}
        <section className="home-section">
          <PrayerTimes />
        </section>

        {/* ── Why Al-Quran Hub ──────────────────────────────── */}
        <section className="home-section features-section">
          <h2>
            Everything You Need to <span className="text-gold">Read the Quran</span>
          </h2>
          <p className="features-subheading">
            Built for Muslims who want a clean, distraction-free experience. No ads, no subscriptions, just the Quran.
          </p>
          <div className="features-grid home-cards">
            {FEATURES.map((f) => (
              <div key={f.title} className="star-card star-row feature-card">
                <span className="star star--icon" aria-hidden="true">{f.icon}</span>
                <div>
                  <h3 className="star-card__title">{f.title}</h3>
                  <p className="feature-desc">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Tasbih Counter ────────────────────────────────── */}
        <section className="home-section">
          <Suspense fallback={<div style={{ minHeight: '80px' }} />}>
            <TasbihCounter />
          </Suspense>
        </section>

        {/* ── Random Verse Of The Day ──────────────────────── */}
        <section className="home-section votd-section">
          <Suspense fallback={<div style={{ minHeight: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>}>
            <VerseOfDay />
          </Suspense>
        </section>

        {/* ── Recent Blogs ────────────────────────────────── */}
        {recentBlogs.length > 0 && (
          <section className="home-section">
            <div className="flex-between mb-2">
              <h2>Latest Articles</h2>
              <Link to="/blog" className="btn btn-ghost" style={{ fontSize: '0.85rem' }}>View All →</Link>
            </div>
            <div className="blog-grid home-cards">
              {recentBlogs.map((blog) => <BlogCard key={blog.id} blog={blog} headingTag="h3" />)}
            </div>
          </section>
        )}

        {/* ── Recent Bookmarks ──────────────────────────────── */}
        {bookmarks.length > 0 && (
          <section className="home-section">
            <div className="flex-between mb-2">
              <h2>Recent Bookmarks</h2>
              <Link to="/bookmarks" className="btn btn-ghost" style={{ fontSize: '0.85rem' }}>View All →</Link>
            </div>
            <div className="surah-grid home-cards">
              {bookmarks.slice(0, 3).map((b) => (
                <Link key={b._id} to={`/surah/${encodeURIComponent(b.surahName)}#verse-${b.verseNumber}`} className="star-card star-row bookmark-preview">
                  <span className="star"><span>{b.surahNumber}</span></span>
                  <div>
                    <strong className="star-card__title">{b.surahName} {b.surahNumber}:{b.verseNumber}</strong>
                    <span className="star-card__sub">
                      {b.translation?.slice(0, 120)}{b.translation?.length > 120 ? '…' : ''}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ── All Surahs (Grid) ──────────────────────────────── */}
        {/* From static data, not the API: nothing arrives late and pushes the page */}
        <section className="home-section">
          <div className="flex-between mb-2">
            <h2>All Surahs</h2>
            <Link to="/surah" className="btn btn-ghost" style={{ fontSize: '0.85rem' }}>Filter Surahs →</Link>
          </div>
          <div className={`surah-grid home-cards home-cards--long${listsReady ? '' : ' is-pending'}`}>
            {listsReady && SURAHS.map((s) => <SurahTile key={s.number} surah={s} />)}
          </div>
        </section>

        {/* ── All Juz (Grid) ─────────────────────────────────── */}
        <section className="home-section">
          <div className="flex-between mb-2">
            <h2>All Juz</h2>
            <Link to="/juz" className="btn btn-ghost" style={{ fontSize: '0.85rem' }}>Search Juz →</Link>
          </div>
          <div className={`surah-grid home-cards home-cards--long home-cards--juz${listsReady ? '' : ' is-pending'}`}>
            {listsReady && Array.from({ length: 30 }, (_, i) => <JuzTile key={i + 1} juz={i + 1} />)}
          </div>
        </section>
      </div>
    </div>
  );
}
