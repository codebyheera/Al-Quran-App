/**
 * pages/BlogPost.jsx — /blog/:slug route
 *
 * Layout: header (category, title, subtitle, byline + share), wide cover,
 * then the article beside a sticky table of contents (a collapsed box above
 * the article on narrow screens), tags, share, author card, "Read next" and
 * the Quran CTA. A reading-progress bar runs along the top.
 * The article HTML is prepared by processArticle (lib/blogShared.js): heading
 * ids, Ayah / quote cards, FAQ accordions.
 *
 * Shows the article without waiting on the API (which took 2–5 s), then
 * refreshes it from the API in the background so edits newer than the build
 * appear:
 *  - opened directly: prerendered (scripts/prerender.js), the whole article in
 *    the HTML and the post embedded as #preloaded-blog-post;
 *  - reached inside the app: the post already loaded this visit (cards
 *    prefetch it on hover/touch), else the build's static copy from the CDN
 *    (lib/blogData.js).
 */

import { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Breadcrumb from '../components/Breadcrumb';
import { BlogCard } from '../components/BlogCard';
import PostShare from '../components/blog/PostShare';
import PostFeedback from '../components/blog/PostFeedback';
import { PostTocSidebar, PostTocMobile } from '../components/blog/PostToc';
import ReadingProgress from '../components/blog/ReadingProgress';
import { FOUNDER, FOUNDER_ID, PUBLISHER } from '../data/aboutSchema';
import { coverSources, processArticle, readPreloaded, pickRelated } from '../lib/blogShared';
import {
  cachedPost, rememberPost, fetchPostStatic, fetchPostFresh,
  cachedList, fetchListStatic, fetchListFresh,
} from '../lib/blogData';
import './BlogPost.css';

const SITE = 'https://alquranhub.org';
const FOUNDER_AVATAR = 'https://avatars.githubusercontent.com/codebyheera';

/** What can be shown right now, with no network wait (or null). */
function instantPost(slug) {
  const cached = cachedPost(slug);
  if (cached) return cached;
  const embedded = readPreloaded('__PRELOADED_BLOG_POST__', 'preloaded-blog-post', (d) => d.slug?.trim() === slug);
  rememberPost(embedded);
  return embedded;
}

// Cover: full width of the page frame (1040px), 16:9.
const POST_COVER = { widths: [640, 1040, 1600, 2080], fallbackWidth: 1040 };
const POST_COVER_SIZES = '(max-width: 1072px) calc(100vw - 2rem), 1040px';

/* ── Helpers ──────────────────────────────────────────────── */
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

/** Estimate reading time (words / 200 wpm) */
function readTime(htmlContent) {
  if (!htmlContent) return 1;
  const text  = htmlContent.replace(/<[^>]+>/g, ' ');
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

/* ── Skeleton ─────────────────────────────────────────────── */
function PostSkeleton() {
  return (
    <div className="blog-post page-enter" aria-hidden="true">
      <div className="post-shell post-hero">
        <div className="skeleton-block sk-breadcrumb" />
        <div className="skeleton-block sk-badge" />
        <div className="skeleton-block sk-h1" />
        <div className="skeleton-block sk-h1 short" />
        <div className="skeleton-block sk-dek" />
        <div className="skeleton-block sk-byline" />
      </div>
      <div className="post-shell">
        <div className="skeleton-block sk-cover" />
        <div className="sk-lines">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={`skeleton-block sk-line ${i % 4 === 3 ? 'short' : ''}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Hardcoded Author Card ────────────────────────────────── */
function AuthorCard() {
  return (
    <div className="author-card">
      <img
        className="author-avatar"
        src={FOUNDER_AVATAR}
        alt={FOUNDER.name}
        width={64}
        height={64}
        loading="lazy"
      />
      <div className="author-info">
        <span className="author-label">Written by</span>
        <Link to={FOUNDER.aboutPath} className="author-name" rel="author">{FOUNDER.name}</Link>
        <div className="author-role">{FOUNDER.jobTitle}</div>
        <p className="author-bio">{FOUNDER.bio}</p>
        <Link to={FOUNDER.aboutPath} className="author-about-link">
          Why I built Al-Quran Hub &rarr;
        </Link>
        <div className="author-socials">
          {/* GitHub */}
          <a href="https://github.com/codebyheera" target="_blank" rel="noopener noreferrer"
            className="author-social-btn" aria-label="GitHub">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M12 2C6.477 2 2 6.484 2 12.021c0 4.428 2.865 8.184 6.839 9.504.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.605-3.369-1.342-3.369-1.342-.454-1.155-1.11-1.463-1.11-1.463-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.026 2.747-1.026.546 1.378.202 2.397.1 2.65.64.7 1.028 1.595 1.028 2.688 0 3.848-2.338 4.695-4.566 4.943.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.138 20.2 22 16.447 22 12.021 22 6.484 17.523 2 12 2z"/>
            </svg>
            GitHub
          </a>
          {/* LinkedIn */}
          <a href="https://www.linkedin.com/in/codebysubhan/" target="_blank" rel="noopener noreferrer"
            className="author-social-btn" aria-label="LinkedIn">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79zM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68zm1.39 9.94v-8.37H5.5v8.37h2.77z"/>
            </svg>
            LinkedIn
          </a>
          {/* Medium */}
          <a href="https://medium.com/@muhammadsubhan189345" target="_blank" rel="noopener noreferrer"
            className="author-social-btn" aria-label="Medium">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M13.54 12a6.8 6.8 0 0 1-6.77 6.82A6.8 6.8 0 0 1 0 12a6.8 6.8 0 0 1 6.77-6.82A6.8 6.8 0 0 1 13.54 12zm7.42 0c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z"/>
            </svg>
            Medium
          </a>
          {/* About.me */}
          <a href="https://about.me/muhammadsubhannaeem" target="_blank" rel="noopener noreferrer"
            className="author-social-btn" aria-label="About.me">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
            </svg>
            About.me
          </a>
        </div>
      </div>
    </div>
  );
}

/* ── Main Component ───────────────────────────────────────── */
export default function BlogPost() {
  const { slug }            = useParams();
  const [blog, setBlog]     = useState(() => instantPost(slug));
  const [loading, setLoading] = useState(blog === null);
  const [notFound, setNotFound] = useState(false);
  const [related, setRelated] = useState(() => blog?.related || null);

  useEffect(() => {
    let cancelled = false;
    const shown = instantPost(slug);
    setNotFound(false);
    setBlog(shown);
    setLoading(!shown);

    const show = (post) => {
      if (cancelled) return;
      // The API copy has no "Read next" list; keep the one already shown.
      setBlog((prev) => (prev?.related && !post.related && prev.slug === post.slug ? { ...post, related: prev.related } : post));
      setLoading(false);
    };

    // Nothing to show yet: the build's static copy first (CDN, fast; missing
    // for posts newer than the build). Then always the API — after the static
    // copy, so it can't be overwritten by it.
    const first = shown ? Promise.resolve() : fetchPostStatic(slug).then(show, () => {});
    first
      .then(() => fetchPostFresh(slug))
      .then(show, (err) => {
        if (cancelled) return;
        // 404 = not published (or unpublished since the build); any other
        // failure keeps what's on screen, if anything.
        if (err.response?.status === 404) setNotFound(true);
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [slug]);

  // "Read next": built into the post at build time; otherwise picked from the
  // /blog list (already loaded this visit, or its static copy).
  const category = blog?.category;
  const builtRelated = blog?.related;
  useEffect(() => {
    if (builtRelated) { setRelated(builtRelated); return undefined; }
    let cancelled = false;
    const pick = (list) => { if (!cancelled) setRelated(pickRelated(list.blogs, { slug, category })); };
    const list = cachedList(1);
    if (list) pick(list);
    else fetchListStatic(1).catch(() => fetchListFresh(1)).then(pick, () => {});
    return () => { cancelled = true; };
  }, [slug, category, builtRelated]);

  const { html: parsedHtml, toc, faqs } = useMemo(() => processArticle(blog?.content), [blog?.content]);
  const sections = useMemo(() => toc.filter((t) => t.level === 2), [toc]);

  /* ── Loading ── */
  if (loading) return (
    <>
      <Helmet>
        <title>Blog Article | Al-Quran Hub</title>
        <meta name="description" content="Read Islamic articles, Quranic guidance, and Surah benefits on the Al-Quran Hub Blog." />
        <link rel="canonical" href={`${SITE}/blog/${slug}`} />
      </Helmet>
      <PostSkeleton />
    </>
  );

  /* ── 404 ── */
  if (notFound || !blog) {
    return (
      <div className="blog-post page-enter">
        <Helmet>
          <title>Article Not Found | Al-Quran Hub Blog</title>
          {/* Unknown slugs are served the app shell with a 200 (posts published
              after the last build must still open), so keep this out of the index. */}
          <meta name="robots" content="noindex, follow" />
        </Helmet>
        <div className="post-shell post-404">
          <div className="post-404-icon">📭</div>
          <h1>Article Not Found</h1>
          <p>This article doesn't exist or hasn't been published yet.</p>
          <Link to="/blog" className="btn btn-primary">← Back to Blog</Link>
        </div>
      </div>
    );
  }

  /* ── JSON-LD Article Schema ── */
  const postUrl = `${SITE}/blog/${blog.slug.trim()}`;
  const isFounderAuthor = !blog.author || blog.author.trim().toLowerCase() === FOUNDER.name.toLowerCase();
  const authorName = blog.author?.trim() || FOUNDER.name;
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type':    'Article',
    headline:   blog.meta_title   || blog.title,
    description: blog.meta_description || blog.excerpt,
    // Every post shows the founder's author card, so the author is the founder
    // unless the post names someone else. @id + url tie it to the Person on
    // /about and the homepage, so Google sees one author, not two.
    author: isFounderAuthor
      ? { '@type': 'Person', '@id': FOUNDER_ID, name: FOUNDER.name, url: `${SITE}${FOUNDER.aboutPath}` }
      : { '@type': 'Person', name: blog.author.trim() },
    publisher: PUBLISHER,
    datePublished: blog.created_at,
    dateModified:  blog.updated_at || blog.created_at,
    image:         blog.cover_image || `${SITE}/og-image.png`,
    url:           postUrl,
    mainEntityOfPage: { '@type': 'WebPage', '@id': postUrl },
    inLanguage:    'en',
  });

  /* ── FAQ JSON-LD Schema ── */
  let faqJsonLd = null;
  if (faqs && faqs.length > 0) {
    faqJsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer
        }
      }))
    });
  }

  const rt = readTime(blog.content);
  const cover = coverSources(blog.cover_image, POST_COVER);
  const title = blog.title.trim();
  const excerpt = blog.excerpt?.trim();

  return (
    <div className="blog-post page-enter">
      <ReadingProgress targetId="post-article" />
      <Helmet>
        <title>{`${blog.meta_title || blog.title} | Al-Quran Hub Blog`}</title>
        <meta name="description" content={blog.meta_description || blog.excerpt} />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={postUrl} />

        {/* Open Graph */}
        <meta property="og:type"        content="article" />
        <meta property="og:title"       content={blog.meta_title || blog.title} />
        <meta property="og:description" content={blog.meta_description || blog.excerpt} />
        <meta property="og:url"         content={postUrl} />
        {blog.cover_image && (
          <meta property="og:image" content={blog.cover_image} />
        )}
        <meta property="article:published_time" content={blog.created_at} />
        <meta property="article:author" content={authorName} />
        <meta property="article:modified_time" content={blog.updated_at || blog.created_at} />
        {(blog.tags || []).map((tag) => (
          <meta key={tag} property="article:tag" content={tag} />
        ))}

        {/* JSON-LD */}
        <script type="application/ld+json">{jsonLd}</script>
        {faqJsonLd && (
          <script type="application/ld+json">{faqJsonLd}</script>
        )}
      </Helmet>

      {/* ── Header ── */}
      <header className="post-shell post-hero">
        <Breadcrumb crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Blog', href: '/blog' },
          { label: title, href: `/blog/${blog.slug.trim()}` },
        ]} />

        {blog.category && <span className="post-category">{blog.category.trim()}</span>}
        <h1 className="post-title">{title}</h1>
        {excerpt && <p className="post-dek">{excerpt}</p>}

        <div className="post-byline">
          <div className="post-author">
            {isFounderAuthor && (
              <img className="post-author-avatar" src={FOUNDER_AVATAR} alt="" width={44} height={44} />
            )}
            <div className="post-author-text">
              {isFounderAuthor
                ? <Link to={FOUNDER.aboutPath} className="post-author-name" rel="author">{authorName}</Link>
                : <span className="post-author-name">{authorName}</span>}
              <span className="post-byline-meta">
                <time dateTime={blog.created_at}>{formatDate(blog.created_at)}</time>
                <span aria-hidden="true">·</span>
                <span>{rt} min read</span>
              </span>
            </div>
          </div>
          <PostShare url={postUrl} title={title} />
        </div>
      </header>

      {/* ── Cover Image ── */}
      {cover && (
        <figure className="post-shell post-cover">
          {/* Above the fold, so loaded first, never lazily */}
          <img
            src={cover.src}
            srcSet={cover.srcSet}
            sizes={cover.srcSet ? POST_COVER_SIZES : undefined}
            width="1600"
            height="900"
            alt={title}
            decoding="async"
            fetchpriority="high"
          />
        </figure>
      )}

      {/* ── Article + sticky contents ── */}
      <div className="post-shell post-layout">
        <div className="post-main">
          <PostTocMobile toc={sections} />

          {parsedHtml && (
            <article
              id="post-article"
              className="post-content"
              dangerouslySetInnerHTML={{ __html: parsedHtml }}
            />
          )}

          {blog.tags && blog.tags.length > 0 && (
            <div className="post-tags">
              {blog.tags.map((tag) => (
                <span key={tag} className="post-tag">#{tag}</span>
              ))}
            </div>
          )}

          <PostFeedback slug={blog.slug.trim()} />

          <div className="post-end-share">
            <p>Share this article with your family and friends so they can benefit too.</p>
            <PostShare url={postUrl} title={title} />
          </div>

          <AuthorCard />
        </div>

        <aside className="post-aside">
          <PostTocSidebar toc={sections} />
        </aside>
      </div>

      {/* ── Read next ── */}
      {related && related.length > 0 && (
        <section className="post-shell post-related" aria-labelledby="post-related-title">
          <h2 id="post-related-title" className="post-related-title">Read next</h2>
          <div className="blog-grid">
            {related.map((b) => <BlogCard key={b.id || b.slug} blog={b} headingTag="h3" />)}
          </div>
        </section>
      )}

      {/* ── CTA Banner ── */}
      <div className="post-shell">
        <div className="post-cta-banner">
          <div className="post-cta-banner-inner">
            <div className="post-cta-banner-left">
              <span className="post-cta-banner-label">Free · No ads</span>
              <h3 className="post-cta-banner-title">Read the Quran on Al-Quran Hub</h3>
              <p className="post-cta-banner-desc">
                All 114 Surahs in Uthmani or IndoPak script, with English and Urdu translation and
                five reciters. Log in to keep your bookmarks and reading progress on every device.
              </p>
            </div>
            <Link to="/surah" id="post-cta-btn" className="post-cta-banner-btn">
              Start Reading
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/>
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
