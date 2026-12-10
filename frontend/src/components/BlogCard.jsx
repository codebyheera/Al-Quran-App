import { Link } from 'react-router-dom';
import { coverSources } from '../lib/blogShared';
import { prefetchPost } from '../lib/blogData';
import './BlogCard.css';

export function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

/* Cover images are 3:2. Cloudinary crops to exactly that ratio around the
   subject (g_auto) and serves WebP/AVIF at the width the browser asks for. */
const COVER = { widths: [400, 600, 900], fallbackWidth: 600, crop: true };
const COVER_SIZES = '(max-width: 640px) calc(100vw - 2rem), (max-width: 1024px) 50vw, 380px';

export function SkeletonCard() {
  return (
    <div className="blog-card skeleton-card" aria-hidden="true">
      <div className="blog-card-media skeleton-block" />
      <div className="blog-card-body">
        <div className="skeleton-block sk-meta" />
        <div className="skeleton-block sk-title" />
        <div className="skeleton-block sk-title short" />
        <div className="skeleton-block sk-excerpt" />
        <div className="skeleton-block sk-excerpt" />
        <div className="skeleton-block sk-excerpt short" />
        <div className="blog-card-footer">
          <div className="skeleton-block sk-button" />
        </div>
      </div>
    </div>
  );
}

/**
 * priority   — load the cover eagerly (first cards above the fold)
 * headingTag — 'h2' on /blog, 'h3' where the section already has an h2
 */
export function BlogCard({ blog, priority = false, headingTag: Heading = 'h2' }) {
  const cover = coverSources(blog.cover_image, COVER);
  const excerpt = blog.excerpt?.trim();
  const category = blog.category?.trim();
  const slug = blog.slug.trim();
  // Start loading the post as soon as a click looks likely, so it opens at once.
  const prefetch = () => prefetchPost(slug);

  return (
    <Link
      to={`/blog/${slug}`}
      className="blog-card"
      onMouseEnter={prefetch}
      onFocus={prefetch}
      onTouchStart={prefetch}
    >
      <div className="blog-card-media">
        {cover ? (
          <img
            src={cover.src}
            srcSet={cover.srcSet}
            sizes={cover.srcSet ? COVER_SIZES : undefined}
            width="1200"
            height="800"
            alt=""
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            {...(priority ? { fetchpriority: 'high' } : {})}
          />
        ) : (
          <div className="blog-card-fallback" />
        )}
        {category && <span className="blog-card-category">{category}</span>}
      </div>

      <div className="blog-card-body">
        <p className="blog-card-meta">
          <time dateTime={blog.created_at}>{formatDate(blog.created_at)}</time>
          {blog.reading_time && <span>{blog.reading_time} min read</span>}
        </p>
        <Heading className="blog-card-title">{blog.title.trim()}</Heading>
        {excerpt && <p className="blog-card-excerpt">{excerpt}</p>}

        <div className="blog-card-footer">
          <span className="blog-card-button" aria-hidden="true">
            Read Article <span className="blog-card-arrow">→</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
