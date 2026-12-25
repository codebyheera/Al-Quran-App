import { useEffect, useRef } from 'react';
import { prefetchQuran, savesData } from '../lib/quranData';

/**
 * Downloads the next Surah or Juz when the reader gets close to the end of
 * this one, so "Next" opens it at once.
 *
 * @param {'surah'|'juz'} kind
 * @param {number|undefined} next  undefined on the last one
 * @param {boolean} ready          this page's own verses are here (they go first)
 * @returns ref for the Previous/Next row
 */
export default function usePrefetchNext(kind, next, ready) {
  const ref = useRef(null);
  useEffect(() => {
    if (!next || !ready || !ref.current || savesData()) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      prefetchQuran(kind, next);
    }, { rootMargin: '1000px 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [kind, next, ready]);
  return ref;
}
