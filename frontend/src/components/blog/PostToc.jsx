/**
 * components/blog/PostToc.jsx — a post's table of contents (its h2 sections):
 *  - PostTocSidebar: sticky beside the article on wide screens, highlighting
 *    the section being read;
 *  - PostTocMobile: a collapsed "In this article" box above the article on
 *    narrow screens, so the article itself starts right away.
 * Both are in the prerendered HTML; the page's CSS shows one or the other.
 */

import { useEffect, useMemo, useRef, useState } from 'react';

// A heading counts as "being read" once it's this far from the top (px) —
// below the sticky navbar.
const READ_LINE = 140;

/** id of the last section whose heading has scrolled past READ_LINE. */
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0] || null);

  useEffect(() => {
    if (!ids.length) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= READ_LINE) current = id;
        else if (el) break;
      }
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids]);

  return active;
}

export function PostTocSidebar({ toc }) {
  const key = toc.map((t) => t.id).join('|');
  // Same array while the headings are the same, so the scroll listener isn't re-attached.
  const ids = useMemo(() => (key ? key.split('|') : []), [key]);
  const active = useActiveSection(ids);

  if (!toc.length) return null;
  return (
    <nav className="post-toc-sidebar" aria-label="Table of contents">
      <p className="post-toc-heading">In this article</p>
      <ol className="post-toc-list">
        {toc.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className={item.id === active ? 'is-active' : undefined}
              aria-current={item.id === active ? 'true' : undefined}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PostTocMobile({ toc }) {
  const details = useRef(null);
  if (!toc.length) return null;
  return (
    <details className="post-toc-mobile" ref={details}>
      <summary>
        <span>In this article</span>
        <span className="post-toc-count">{toc.length} sections</span>
      </summary>
      <ol className="post-toc-list">
        {toc.map((item) => (
          <li key={item.id}>
            {/* Close the box after jumping, so it isn't left open above */}
            <a href={`#${item.id}`} onClick={() => { if (details.current) details.current.open = false; }}>
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}
