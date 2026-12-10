/**
 * components/blog/ReadingProgress.jsx — thin bar at the top of the window
 * showing how much of the article (#targetId) has been read. Updates the bar
 * directly (no React re-render per scroll event).
 */

import { useEffect, useRef } from 'react';

export default function ReadingProgress({ targetId }) {
  const bar = useRef(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const article = document.getElementById(targetId);
      if (!article || !bar.current) return;
      const { top, height } = article.getBoundingClientRect();
      const readable = height - window.innerHeight * 0.6;
      const progress = readable > 0 ? Math.min(1, Math.max(0, -top / readable)) : 1;
      bar.current.style.transform = `scaleX(${progress})`;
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
  }, [targetId]);

  return (
    <div className="reading-progress" aria-hidden="true">
      <div className="reading-progress-bar" ref={bar} />
    </div>
  );
}
