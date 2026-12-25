/**
 * hooks/useQuranReader.js — What the Surah and Juz readers have in common:
 * loading the verses, drawing them in steps, recitation, word audio, bookmarks,
 * copy/share, and scrolling to an ayah.
 *
 * The page must be keyed by its Surah or Juz, so opening another one starts fresh.
 */

import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useAudio } from '../context/AudioContext';
import { useBookmarks } from '../context/BookmarkContext';
import { useQari } from '../context/QariContext';
import { getJuzOf } from '../data/juzSeo';
import { useQuran } from '../lib/quranData';
import { alafasyAudioUrl, wordAudioUrl } from '../lib/quranFormat';
import { ayahAudioUrl } from '../lib/reciterAudio';
import { markVerse, openAtVerse, scrollToVerse } from '../lib/scrollToVerse';
import { copyVerse, shareVerse } from '../lib/verseShare';
import { useReadingProgress } from './useReadingProgress';

const NONE = [];

// Al-Baqara is 286 ayahs and over 6000 words. The first ayahs are drawn at once
// and the rest follow in steps, so the page answers taps and scrolls meanwhile.
const FIRST = 6;
const STEP = 30;

const refOf = (surahNumber, ayah) => `${surahNumber}:${ayah}`;

/** A verse with the audio links for the chosen reciter and recitation language. */
function withAudio(verse, reciter, language) {
  const { surahNumber, number, englishAudioUrl, urduAudioUrl } = verse;
  const audioUrl = ayahAudioUrl(reciter, surahNumber, number, alafasyAudioUrl(surahNumber, number));
  return {
    ...verse,
    audioUrl,
    audio: language === 'en' ? englishAudioUrl : language === 'ur' ? urduAudioUrl : audioUrl,
  };
}

/**
 * @param {'surah'|'juz'} kind
 * @param {number} number            Surah or Juz number
 * @param {(verse) => string} verseId  id of a verse's card on this page
 */
export default function useQuranReader(kind, number, verseId) {
  const { data, error, retry } = useQuran(kind, number);
  const verses = data ? data.verses : NONE;
  const [late] = useState(() => !data); // the page was open before its verses came
  const { hash } = useLocation();
  const {
    currentVerse, isPlaying, playlist: playingList, playPlaylist, updatePlaylist, togglePlay, stop,
    audioLanguage, showEn, showUr,
  } = useAudio();
  const { reciter } = useQari();
  const { addBookmark, removeBookmark, bookmarks, showToast } = useBookmarks();

  const playingHere = !!currentVerse && (kind === 'surah'
    ? currentVerse.surahNumber === number
    : getJuzOf(currentVerse.surahNumber, currentVerse.number) === number);

  /* ── Drawing in steps ─────────────────────────────────────────── */

  // All at once when the page opens somewhere down its list, and for a
  // prerendered page, whose ayahs are on screen before the app starts.
  const [drawAll, setDrawAll] = useState(() => !!hash || playingHere || !!data?.fromPage);
  const [drawn, setDrawn] = useState(FIRST);
  const shown = drawAll ? verses : verses.slice(0, drawn);
  const complete = verses.length > 0 && shown.length === verses.length;

  useEffect(() => {
    if (!verses.length || complete) return undefined;
    const next = () => startTransition(() => setDrawn((n) => n + STEP));
    if (!window.requestIdleCallback) {
      const timer = setTimeout(next, 30);
      return () => clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(next, { timeout: 250 });
    return () => window.cancelIdleCallback(idle);
  }, [verses, complete, drawn]);

  /** Draws whatever is still missing, now (before jumping to an ayah). */
  const showAll = useCallback(() => flushSync(() => setDrawAll(true)), []);

  /* ── Recitation ───────────────────────────────────────────────── */

  const playlist = useMemo(
    () => verses.map((v) => withAudio(v, reciter, audioLanguage)),
    [verses, reciter, audioLanguage],
  );

  // Opening another Surah or Juz ends the recitation; coming back to the one
  // that is playing doesn't.
  useEffect(() => {
    if (currentVerse && !playingHere) stop();
  }, []);

  // Another reciter or recitation language: the ayahs that are still to come
  // use it, and the page itself stays as it is.
  const audioChoice = `${reciter} ${audioLanguage}`;
  const prevChoiceRef = useRef(audioChoice);
  useEffect(() => {
    if (prevChoiceRef.current === audioChoice) return;
    prevChoiceRef.current = audioChoice;
    if (playingHere && playingList.length) {
      updatePlaylist(playingList.map((v) => withAudio(v, reciter, audioLanguage)));
    }
  }, [audioChoice]);

  // Play tapped before the verses are here: starts as soon as they are.
  const [waitingToPlay, setWaitingToPlay] = useState(false);
  useEffect(() => {
    if (!waitingToPlay || !playlist.length) return;
    setWaitingToPlay(false);
    playPlaylist(playlist, 0);
  }, [waitingToPlay, playlist]);

  const playingNow = waitingToPlay || (playingHere && isPlaying);
  function playAll() {
    if (playingHere) togglePlay();
    else if (playlist.length) playPlaylist(playlist, 0);
    else setWaitingToPlay((w) => !w);
  }

  /* ── One word's audio ─────────────────────────────────────────── */

  const [activeWord, setActiveWord] = useState(null); // { ref, position }
  const wordAudioRef = useRef(null);
  function playWord(verse, position) {
    wordAudioRef.current?.pause();
    const audio = new Audio(wordAudioUrl(verse.surahNumber, verse.number, position));
    wordAudioRef.current = audio;
    setActiveWord({ ref: refOf(verse.surahNumber, verse.number), position });
    audio.onended = () => setActiveWord(null);
    audio.play().catch((err) => console.error('Word audio failed:', err));
  }
  useEffect(() => () => wordAudioRef.current?.pause(), []);

  /* ── Bookmarks, translation of one ayah, options sheet ────────── */

  const bookmarked = useMemo(
    () => new Set(bookmarks.map((b) => refOf(b.surahNumber, b.verseNumber))),
    [bookmarks],
  );
  async function toggleBookmark(verse) {
    const saved = bookmarks.find((b) => b.surahNumber === verse.surahNumber && b.verseNumber === verse.number);
    if (saved) {
      await removeBookmark(saved._id);
      return;
    }
    await addBookmark({
      surahNumber: verse.surahNumber,
      surahName: verse.surahName,
      verseNumber: verse.number,
      arabicText: verse.arabic,
      translation: verse.translation,
      urduTranslation: verse.urduTranslation,
    });
  }

  // Ayahs whose translation was opened one by one (when both are off)
  const [revealed, setRevealed] = useState(() => new Set());
  // Index of the ayah whose options sheet is open
  const [menuIndex, setMenuIndex] = useState(null);

  /* ── What a card can do ───────────────────────────────────────── */

  // The same object on every render, so a card only redraws when its own ayah
  // changes; the ref always points to the latest functions.
  const latest = useRef(null);
  latest.current = {
    play(index) {
      const v = playlist[index];
      if (currentVerse?.surahNumber === v.surahNumber && currentVerse.number === v.number) togglePlay();
      else playPlaylist(playlist, index);
    },
    playWord,
    toggleBookmark,
    openMenu: setMenuIndex,
    reveal(verse) {
      const ref = refOf(verse.surahNumber, verse.number);
      setRevealed((prev) => {
        const next = new Set(prev);
        if (!next.delete(ref)) next.add(ref);
        return next;
      });
    },
    async copy(verse) {
      const ok = await copyVerse(verse, { showEn, showUr });
      showToast(ok ? 'Ayah copied' : 'Could not copy');
    },
    async share(verse) {
      const result = await shareVerse(verse);
      if (result === 'copied') showToast('Link copied');
      else if (result === 'failed') showToast('Could not share');
    },
  };
  const actions = useMemo(() => Object.fromEntries(
    Object.keys(latest.current).map((name) => [name, (...args) => latest.current[name](...args)]),
  ), []);

  /** Props of one <VerseCard>. */
  function cardProps(verse, index) {
    const ref = refOf(verse.surahNumber, verse.number);
    const current = playingHere && currentVerse.surahNumber === verse.surahNumber && currentVerse.number === verse.number;
    return {
      id: verseId(verse),
      verse,
      index,
      actions,
      current,
      playing: current && isPlaying,
      bookmarked: bookmarked.has(ref),
      revealed: revealed.has(ref),
      activeWord: activeWord?.ref === ref ? activeWord.position : 0,
    };
  }

  const menuVerse = menuIndex == null ? null : playlist[menuIndex];
  const menuProps = {
    verse: menuVerse,
    playlist,
    index: menuIndex ?? -1,
    bookmarked: !!menuVerse && bookmarked.has(refOf(menuVerse.surahNumber, menuVerse.number)),
    onBookmark: toggleBookmark,
    onClose: () => setMenuIndex(null),
  };

  /* ── Scrolling to an ayah ─────────────────────────────────────── */

  // A link to one ayah (#verse-5): straight there when the page opens, with a
  // short highlight. A new hash on an open page scrolls to it.
  const openedRef = useRef(false);
  useEffect(() => {
    if (!hash || !verses.length) return undefined;
    if (!complete) { setDrawAll(true); return undefined; }
    const go = openedRef.current ? scrollToVerse : openAtVerse;
    openedRef.current = true;
    // After ScrollToTop has moved the new page to its top
    const timer = setTimeout(() => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      go(el);
      markVerse(el);
    }, 0);
    return () => clearTimeout(timer);
  }, [hash, verses, complete]);

  // Follow the recitation. Coming back to a page that is playing opens it at
  // the playing ayah, unless the link asked for another one.
  const currentId = playingHere ? verseId(currentVerse) : null;
  const followedRef = useRef(false);
  useEffect(() => {
    if (!verses.length) return undefined;
    const first = !followedRef.current;
    followedRef.current = true;
    if (!currentId || (first && hash)) return undefined;
    const go = first ? openAtVerse : scrollToVerse;
    const timer = setTimeout(() => go(document.getElementById(currentId)), 0);
    return () => clearTimeout(timer);
  }, [currentId, verses]);

  /* ── "Continue reading" on the homepage ───────────────────────── */

  const progressItems = useMemo(() => (complete ? verses.map((v) => ({
    elementId: verseId(v),
    surahNumber: v.surahNumber,
    surahName: v.surahName,
    ayahNumber: v.number,
    url: `/surah/${v.surahNumber}#verse-${v.number}`,
  })) : NONE), [verses, complete]);
  useReadingProgress(progressItems);

  return {
    loaded: !!data, late, error, retry, shown, complete, showAll, playlist, playingNow, playAll, cardProps, menuProps,
  };
}
