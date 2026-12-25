/**
 * pages/BlogArchive.jsx — /blog route
 * 3-column card grid with pagination, skeletons, and empty state.
 *
 * Shows cards without waiting on the API (which took 2–5 s), then refreshes
 * them from the API in the background so posts newer than the build appear:
 *  - opened directly: page 1 is prerendered (scripts/prerender.js) with the
 *    cards in the HTML and the list embedded as #preloaded-blog-list;
 *  - reached inside the app: the list already loaded this visit, else the
 *    build's static copy from the CDN (lib/blogData.js).
 */

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { IconBook2 } from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import { BlogCard, SkeletonCard } from '../components/BlogCard';
import { pageSeo } from '../data/pageSeo';
import { BLOG_PAGE_SIZE as LIMIT, readPreloaded } from '../lib/blogShared';
import { cachedList, rememberList, fetchListStatic, fetchListFresh } from '../lib/blogData';
import './BlogArchive.css';

/** What can be shown right now, with no network wait (or null). */
function instantList(page) {
  const cached = cachedList(page);
  if (cached) return cached;
  if (page !== 1) return null;
  const embedded = readPreloaded('__PRELOADED_BLOG_LIST__', 'preloaded-blog-list', (d) => Array.isArray(d.blogs));
  rememberList(page, embedded);
  return embedded;
}

/* ── Main Page ────────────────────────────────────────────── */
export default function BlogArchive() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'));

  const [data, setData]       = useState(() => instantList(page)); // { blogs, total, totalPages }
  const [loading, setLoading] = useState(data === null);
  const [error, setError]     = useState(null);
  const [attempt, setAttempt] = useState(0); // bumped by Retry

  useEffect(() => {
    let cancelled = false;
    let shown = instantList(page);
    setData(shown);
    setLoading(!shown);
    setError(null);

    const show = (list) => {
      if (cancelled) return;
      shown = list;
      setData(list);
      setLoading(false);
    };

    // Nothing to show yet: the build's static copy first (CDN, fast). Then
    // always the API — after the static copy, so it can't be overwritten by it.
    const first = shown ? Promise.resolve() : fetchListStatic(page).then(show, () => {});
    first
      .then(() => fetchListFresh(page))
      .then(show, () => {
        // A failed refresh keeps whatever is already on screen.
        if (cancelled || shown) return;
        setError('Failed to load blog posts. Please try again.');
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [page, attempt]);

  function goTo(newPage) {
    setSearchParams({ page: newPage });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const totalPages = data?.totalPages || 1;

  return (
    <div className="blog-archive page-enter">
      <Helmet>
        <title>{pageSeo.blogArchive.title}</title>
        <meta name="description" content={pageSeo.blogArchive.description} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.blogArchive.path}`} />
      </Helmet>

      {/* ── Hero Banner ───────────────────────────────────── */}
      <div className="blog-hero">
        <div className="container">
          <Breadcrumb crumbs={[
            { label: 'Home', href: '/' },
            { label: 'Blog', href: '/blog' },
          ]} />
          <h1 className="blog-hero-title">Islamic Knowledge <span>Blog</span></h1>
          <p className="blog-hero-sub">
            Easy to read articles on the Quran, Surah benefits, Hadith and everyday
            Islamic knowledge, to help you understand the words of Allah and live by them.
          </p>
        </div>
      </div>

      {/* ── Grid Section ──────────────────────────────────── */}
      <div className="container blog-body">

        {/* Error */}
        {error && (
          <div className="blog-error">
            <p>{error}</p>
            <button className="btn btn-secondary" onClick={() => setAttempt((n) => n + 1)}>Retry</button>
          </div>
        )}

        {/* Loading skeletons */}
        {loading && !error && (
          <div className="blog-grid">
            {Array.from({ length: LIMIT }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && data?.blogs.length === 0 && (
          <div className="blog-empty">
            <span className="star star--icon" aria-hidden="true"><IconBook2 stroke={1.7} /></span>
            <h2>No articles yet</h2>
            <p>New articles are on their way, in shaa Allah.</p>
            <Link to="/" className="btn btn-primary">Back to Home</Link>
          </div>
        )}

        {/* Cards */}
        {!loading && !error && data?.blogs.length > 0 && (
          <>
            <div className="blog-grid list-cards">
              {data.blogs.map((blog, i) => (
                <BlogCard key={blog.id} blog={blog} priority={i < 3} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="blog-pagination">
                <button
                  id="blog-prev-page"
                  className="btn btn-secondary pagination-btn"
                  disabled={page <= 1}
                  onClick={() => goTo(page - 1)}
                >
                  ← Previous
                </button>
                <span className="pagination-info">
                  Page {page} of {totalPages}
                </span>
                <button
                  id="blog-next-page"
                  className="btn btn-secondary pagination-btn"
                  disabled={page >= totalPages}
                  onClick={() => goTo(page + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}
