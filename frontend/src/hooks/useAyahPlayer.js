/**
 * hooks/useAyahPlayer.js — Plays a short run of ayahs one after another
 * (e.g. 94:5-6), one passage at a time across the page.
 *
 * play(key, verses) starts passage `key` (verses: [{ n, audio }]); calling it
 * again for the playing passage stops it. Audio goes through loadPlayableSrc,
 * so a verse downloaded before plays from the device cache.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { loadPlayableSrc } from '../lib/audioCache';

export default function useAyahPlayer({ onError } = {}) {
  const [playing, setPlaying] = useState({ key: null, n: null });
  const audioRef = useRef(null);
  const token = useRef(0);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const stop = useCallback(() => {
    token.current += 1;
    const a = audioRef.current;
    if (a) {
      a.onended = null;
      a.onerror = null;
      a.pause();
      if (a.src.startsWith('blob:')) URL.revokeObjectURL(a.src);
    }
    audioRef.current = null;
    setPlaying({ key: null, n: null });
  }, []);

  const playAt = useCallback(async (key, verses, i, t) => {
    if (t !== token.current) return;
    const v = verses[i];
    if (!v) { stop(); return; }
    setPlaying({ key, n: v.n });
    const { src } = await loadPlayableSrc(v.audio);
    if (t !== token.current) {
      if (src.startsWith('blob:')) URL.revokeObjectURL(src);
      return;
    }
    const a = new Audio(src);
    audioRef.current = a;
    const fail = () => {
      if (t !== token.current) return;
      stop();
      onErrorRef.current?.();
    };
    a.onended = () => {
      if (src.startsWith('blob:')) URL.revokeObjectURL(src);
      playAt(key, verses, i + 1, t);
    };
    a.onerror = fail;
    try { await a.play(); } catch (err) { if (err?.name !== 'AbortError') fail(); }
  }, [stop]);

  const play = useCallback((key, verses) => {
    const wasPlaying = playing.key === key;
    stop();
    if (!wasPlaying && verses?.length) playAt(key, verses, 0, token.current);
  }, [playing.key, playAt, stop]);

  useEffect(() => stop, [stop]);

  return { playingKey: playing.key, playingVerse: playing.n, play, stop };
}
