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

/**
 * For a list taller than the screen (it scrolls inside, with no scrollbar):
 * flags which edges have headings past them, for the CSS fades, and keeps
 * the active heading in view as the article is read.
 */
function useTocListScroll(listRef, active, headingsKey) {
  const [edges, setEdges] = useState({ above: false, below: false });

  useEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const update = () => {
      const above = list.scrollTop > 1;
      const below = list.scrollTop + list.clientHeight < list.scrollHeight - 1;
      setEdges((prev) => (prev.above === above && prev.below === below ? prev : { above, below }));
    };
    update();
    list.addEventListener('scroll', update, { passive: true });
    // The list's height follows the window's; its content's, the web font.
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    if (resize) {
      resize.observe(list);
      for (const li of list.children) resize.observe(li);
    } else {
      window.addEventListener('resize', update);
    }
    return () => {
      list.removeEventListener('scroll', update);
      if (resize) resize.disconnect();
      else window.removeEventListener('resize', update);
    };
  }, [listRef, headingsKey]);

  const firstFollow = useRef(true);
  useEffect(() => {
    const list = listRef.current;
    const link = list && active ? list.querySelector('a.is-active') : null;
    if (!link || list.scrollHeight <= list.clientHeight) return;
    // Scroll only the list, never the page (which scrollIntoView would do).
    // Re-centre only once the link nears the faded edges.
    const margin = 56;
    const top = link.offsetTop;
    const bottom = top + link.offsetHeight;
    if (top >= list.scrollTop + margin && bottom <= list.scrollTop + list.clientHeight - margin) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({
      top: top - (list.clientHeight - link.offsetHeight) / 2,
      behavior: firstFollow.current || reduceMotion ? 'auto' : 'smooth',
    });
    firstFollow.current = false;
  }, [listRef, active]);

  return [edges.above && 'has-more-above', edges.below && 'has-more-below'].filter(Boolean).join(' ');
}

export function PostTocSidebar({ toc }) {
  const key = toc.map((t) => t.id).join('|');
  // Same array while the headings are the same, so the scroll listener isn't re-attached.
  const ids = useMemo(() => (key ? key.split('|') : []), [key]);
  const active = useActiveSection(ids);
  const listRef = useRef(null);
  const edgeClasses = useTocListScroll(listRef, active, key);

  if (!toc.length) return null;
  return (
    <nav className="post-toc-sidebar" aria-label="Table of contents">
      <p className="post-toc-heading">In this article</p>
      <ol className={edgeClasses ? `post-toc-list ${edgeClasses}` : 'post-toc-list'} ref={listRef}>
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
