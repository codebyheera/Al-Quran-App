/**
 * NotFound.jsx — 404 Page Component
 *
 * Shown automatically by React Router when no route matches.
 * SEO: Sets document title + meta description dynamically.
 * Themeable: uses CSS custom properties from global.css.
 */

import { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { IconBook2, IconBookmark, IconSearch, IconStack2 } from '@tabler/icons-react';
import './NotFound.css';

const QUICK_LINKS = [
  { to: '/surah',     label: 'All Surahs', Icon: IconBook2 },
  { to: '/juz',       label: 'Juz / Para', Icon: IconStack2 },
  { to: '/search',    label: 'Search',     Icon: IconSearch },
  { to: '/bookmarks', label: 'Bookmarks',  Icon: IconBookmark },
];

/* ── Component ───────────────────────────────────────────────── */
export default function NotFound() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const badPath   = location.pathname;

  /* ── SEO: update document title & meta description ── */
  useEffect(() => {
    const prevTitle = document.title;
    document.title  = '404 — Page Not Found | Al-Quran Hub';

    // Update or inject meta description
    let metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') ?? '';
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'The page you are looking for could not be found on Al-Quran Hub. Return home to read the Quran online.'
      );
    }

    // Tell crawlers this page doesn't exist
    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', 'noindex, follow');

    return () => {
      document.title = prevTitle;
      if (metaDesc) metaDesc.setAttribute('content', prevDesc);
      if (robotsMeta) robotsMeta.setAttribute('content', 'index, follow');
    };
  }, []);

  return (
    /* role="main" + aria-label help screen readers identify this landmark */
    <section
      className="not-found-page page-enter"
      aria-label="404 — Page not found"
    >
      <div className="not-found-inner">
        <h1 className="not-found-code" aria-label="Error 404">404</h1>
        <h2 className="not-found-title">Page Not Found</h2>
        <p className="not-found-desc">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
          Return home and continue your journey through the Quran.
        </p>

        {/* The address that was not found. scripts/prerender.js removes this div by its class. */}
        {badPath && badPath !== '/' && (
          <div className="not-found-url-pill" title={badPath}>{badPath}</div>
        )}

        <nav className="not-found-actions" aria-label="Recovery navigation">
          <Link to="/" id="not-found-home-btn" className="btn btn-primary">Back to Home</Link>
          <button type="button" id="not-found-back-btn" className="btn btn-secondary" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </nav>

        <nav className="not-found-quick-links" aria-label="Quick site links">
          {QUICK_LINKS.map(({ to, label, Icon }) => (
            <Link key={to} to={to} className="star-card star-row">
              <span className="star star--icon" aria-hidden="true"><Icon stroke={1.7} /></span>
              <span className="star-card__title">{label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
