import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const RESTORE_MS = 1500; // how long a page may take to get back to its old height

/**
 * A page opened by a link starts at its top. Going Back (or Forward) returns to
 * where that page was left, e.g. to the same card in the list of Surahs.
 */
export default function ScrollToTop() {
  const { pathname, key } = useLocation();
  const type = useNavigationType();
  const positions = useRef(new Map()); // history entry → scroll position
  const keyRef = useRef(key);
  const restoringRef = useRef(false);

  useEffect(() => {
    const save = () => {
      if (!restoringRef.current) positions.current.set(keyRef.current, window.scrollY);
    };
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, []);

  useLayoutEffect(() => {
    const samePage = keyRef.current === key;
    const target = type === "POP" ? positions.current.get(key) : undefined;
    keyRef.current = key;
    if (samePage) return undefined; // the page the visit started on: the browser places it

    // "instant": the page's smooth scrolling is for jumps inside a page
    const go = (top) => window.scrollTo({ top, left: 0, behavior: "instant" });
    if (!target) {
      go(0);
      return undefined;
    }

    // Wait for the page to be tall enough, unless the visitor scrolls first.
    let frame = 0;
    const until = performance.now() + RESTORE_MS;
    const stop = () => {
      cancelAnimationFrame(frame);
      restoringRef.current = false;
      ["wheel", "touchstart", "keydown"].forEach((name) => window.removeEventListener(name, stop));
    };
    const step = () => {
      go(target);
      if (Math.abs(window.scrollY - target) < 2 || performance.now() > until) stop();
      else frame = requestAnimationFrame(step);
    };
    restoringRef.current = true;
    ["wheel", "touchstart", "keydown"].forEach((name) => window.addEventListener(name, stop, { passive: true }));
    step();
    return stop;
  }, [pathname]);

  return null;
}
