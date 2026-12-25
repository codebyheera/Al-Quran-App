import { useEffect } from 'react';
import { getSurahJuzLink } from '../lib/quranLinks';
import { prefetchQuran, savesData } from '../lib/quranData';

const HOVER_MS = 65; // resting on a link, not passing over it
const TOUCH_MS = 60; // a tap; a finger that starts scrolling cancels it

/**
 * Gets a page ready while the visitor is still pressing its link: its code, and
 * for a Surah or Juz its verses. By the time the click lands the page usually
 * has everything and simply appears. Works for every link on the site.
 *
 * @param {(pathname: string) => Function|undefined} getRoutePreload
 */
export default function useLinkPrefetch(getRoutePreload) {
  useEffect(() => {
    const done = new Set();
    let timer = null;
    let waiting = null;

    const cancel = () => { clearTimeout(timer); waiting = null; };

    function prepare(pathname) {
      waiting = null;
      if (done.has(pathname)) return;
      done.add(pathname);
      getRoutePreload(pathname)?.().catch(() => done.delete(pathname));
      const quran = getSurahJuzLink(pathname);
      if (quran) prefetchQuran(quran.kind, quran.number);
    }

    function start(e, delay) {
      const link = e.target.closest?.('a[href]');
      if (!link) { cancel(); return; }
      if (link === waiting || link.origin !== window.location.origin || link.target === '_blank') return;
      cancel();
      if (link.pathname === window.location.pathname) return;
      waiting = link;
      timer = setTimeout(() => prepare(link.pathname), delay);
    }

    const onOver = (e) => { if (e.pointerType === 'mouse' && !savesData()) start(e, HOVER_MS); };
    const onDown = (e) => start(e, e.pointerType === 'mouse' ? 0 : TOUCH_MS);
    const onFocus = (e) => { if (!savesData()) start(e, HOVER_MS); };

    const passive = { passive: true };
    document.addEventListener('pointerover', onOver, passive);
    document.addEventListener('pointerdown', onDown, passive);
    document.addEventListener('pointercancel', cancel, passive);
    document.addEventListener('focusin', onFocus);
    return () => {
      cancel();
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointercancel', cancel);
      document.removeEventListener('focusin', onFocus);
    };
  }, []);
}
