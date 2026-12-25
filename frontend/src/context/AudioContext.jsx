import React, { createContext, useContext, useState, useRef, useEffect, useSyncExternalStore } from 'react';
import { clearAudioCache, queuePrefetch, resetPrefetchQueue, loadPlayableSrc } from '../lib/audioCache';
import { getAudioUrlWithFallback } from '../lib/audioSource';

const AudioContext = createContext();

export const useAudio = () => useContext(AudioContext);

// The playing position changes on every frame. It is kept outside the context,
// so only the player's seek line and clock update that often, not every page
// that uses useAudio() (a Surah page has hundreds of ayahs).
let playTime = { progress: 0, duration: 0 };
const playTimeListeners = new Set();
function setPlayTime(progress, duration = playTime.duration) {
  if (progress === playTime.progress && duration === playTime.duration) return;
  playTime = { progress, duration };
  playTimeListeners.forEach((listener) => listener());
}
const subscribePlayTime = (listener) => {
  playTimeListeners.add(listener);
  return () => playTimeListeners.delete(listener);
};
const readPlayTime = () => playTime;

/** { progress, duration } of the playing ayah, in seconds. */
export const useAudioTime = () => useSyncExternalStore(subscribePlayTime, readPlayTime, readPlayTime);

export const AudioProvider = ({ children }) => {
  const [currentVerse, setCurrentVerse] = useState(null);
  const [playlist, setPlaylist] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  // The player bar is compact on every screen, so it starts expanded; the
  // listener can still shrink it to the floating pill.
  const [isMinimized, setIsMinimized] = useState(false);
  const [repeatMode, setRepeatMode] = useState(0); // 0=off, 1=once, 2=twice, 3=infinite
  const [repeatCount, setRepeatCount] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  // Persisted so a visitor who picked "Arabic + Urdu" once doesn't silently
  // drop back to Arabic-only on their next visit. New visitors who already
  // chose a translation language start on 'combine' (Arabic + that language).
  const [audioLanguage, setAudioLanguage] = useState(() => {
    const saved = localStorage.getItem('audioLanguage'); // 'ar', 'en', 'ur', 'combine'
    if (saved) return saved;
    return localStorage.getItem('preferredLanguage') ? 'combine' : 'ar';
  });
  const [combineStep, setCombineStep] = useState(0); // 0=ar, 1=en, 2=ur

  useEffect(() => {
    localStorage.setItem('audioLanguage', audioLanguage);
  }, [audioLanguage]);

  const [showEn, setShowEn] = useState(() => {
    const val = localStorage.getItem("showEn");
    if (val !== null) return val === "true";
    const legacyVal = localStorage.getItem("showTranslation");
    if (legacyVal !== null) return legacyVal === "true"; // fallback
    return true; // English translation on by default for new visitors
  });

  const [showUr, setShowUr] = useState(() => {
    return localStorage.getItem("showUr") === "true";
  });

  // Persist toggles to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("showEn", showEn);
  }, [showEn]);

  useEffect(() => {
    localStorage.setItem("showUr", showUr);
  }, [showUr]);

  // ── Translation language preference ────────────────────────────────────────
  // 'english' | 'urdu', or null when the visitor never picked one (English). This is
  // the single switch behind both the on-page translation (showEn/showUr) and
  // which combined recitation the Play button will use — it never starts
  // playback by itself.
  const [preferredLanguage, setPreferredLanguageState] = useState(
    () => localStorage.getItem("preferredLanguage")
  );

  // applyAudio: false records the preference and switches the on-page
  // translation without touching what the player is set to — used by the
  // Surah page's own English/Urdu text toggles, where silently rewriting the
  // audio language mid-session would be surprising.
  // Audio/translation choices changed in another tab, or pulled from the
  // cloud (lib/cloudSync.js) — mirror them without starting playback.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'audioLanguage' && e.newValue) setAudioLanguage(e.newValue);
      else if (e.key === 'showEn' && e.newValue !== null) setShowEn(e.newValue === 'true');
      else if (e.key === 'showUr' && e.newValue !== null) setShowUr(e.newValue === 'true');
      else if (e.key === 'preferredLanguage') setPreferredLanguageState(e.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setPreferredLanguage = (lang, { applyAudio = true } = {}) => {
    localStorage.setItem("preferredLanguage", lang);
    setPreferredLanguageState(lang);
    // showEn/showUr are mutually exclusive — the preference picks the winner.
    setShowEn(lang === "english");
    setShowUr(lang === "urdu");
    // Arabic + preferred language. The user can still override this from the
    // audio dropdown in the player at any time.
    if (applyAudio) setAudioLanguage("combine");
  };

  const audioRef = useRef(new Audio());
  const currentObjectUrlRef = useRef(null);
  // Tracks which logical URL we've already retried once after a load error,
  // so a genuinely broken track can't retry forever, but a transient network
  // hiccup (CDN rate-limit, brief connectivity blip) gets one automatic
  // second chance instead of the player just silently doing nothing.
  const errorRetryUrlRef = useRef(null);
  // The "real" (CDN) URL currently loaded, independent of what audioRef's
  // actual .src is — that can be a blob: object URL when playing from cache,
  // which must never be compared directly against a freshly-computed CDN URL
  // (they'd never match, causing a false "track changed" reload mid-playback).
  const currentLogicalUrlRef = useRef(null);
  // Bumped on every applyTrackSrc call so a slower, older call can detect it
  // was superseded by a newer one and avoid clobbering the newer track's
  // src/state once its own (now-stale) cache lookup finally resolves.
  const trackLoadTokenRef = useRef(0);
  const [isTrackDownloading, setIsTrackDownloading] = useState(false);
  const [isTrackOffline, setIsTrackOffline] = useState(false);
  // Urdu audio has two sources: Supabase Storage (primary) and the Al Quran
  // Cloud API (fallback). While an Urdu track is loaded, this holds
  // { fallbackUrl, triedFallback } so handleError knows to switch to the
  // fallback exactly once instead of retrying the same (broken) URL.
  // null whenever the currently-loaded track isn't Urdu-with-a-fallback.
  // TODO: Remove Al Quran Cloud fallback after 2026-10-05 once Supabase
  // Urdu audio is confirmed 100% complete and reliable — see lib/audioSource.js.
  const urduFallbackStateRef = useRef(null);
  const [audioError, setAudioError] = useState(false);

  // Hybrid cache-first / stream-first src resolution for the shared <audio> element.
  // Cache hit: play from an object URL (fully offline). Cache miss: stream the
  // original URL immediately, and cache it in the background for next time.
  const applyTrackSrc = async (url) => {
    const token = ++trackLoadTokenRef.current;
    currentLogicalUrlRef.current = url || null;
    setAudioError(false);

    if (currentObjectUrlRef.current) {
      URL.revokeObjectURL(currentObjectUrlRef.current);
      currentObjectUrlRef.current = null;
    }
    setIsTrackDownloading(false);
    setIsTrackOffline(false);

    if (!url) return;

    const { src, fromCache, backgroundPromise } = await loadPlayableSrc(url);
    if (trackLoadTokenRef.current !== token) return; // superseded by a newer call

    if (fromCache) {
      currentObjectUrlRef.current = src;
      audioRef.current.src = src;
      setIsTrackOffline(true);
      return;
    }

    audioRef.current.src = src;
    setIsTrackDownloading(true);
    backgroundPromise?.then((success) => {
      if (trackLoadTokenRef.current !== token) return;
      setIsTrackDownloading(false);
      if (success) setIsTrackOffline(true);
    });
  };

  // Revoke the last object URL when the player unmounts
  useEffect(() => {
    return () => {
      if (currentObjectUrlRef.current) {
        URL.revokeObjectURL(currentObjectUrlRef.current);
        currentObjectUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    let animationFrameId;

    const tick = () => {
      if (!audio.paused) {
        setPlayTime(audio.currentTime, audio.duration || 0);
        animationFrameId = requestAnimationFrame(tick);
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      errorRetryUrlRef.current = null; // this track is loading fine now
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(tick);
    };
    const handlePause = () => {
      setIsPlaying(false);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
    // The underlying resource failed to load (dropped connection, CDN
    // briefly rate-limiting, etc.) — give it exactly one automatic retry
    // before giving up on this track so a transient blip doesn't leave
    // the player just sitting there looking broken.
    const handleError = () => {
      const failedUrl = currentLogicalUrlRef.current;
      if (!failedUrl) return;

      // Urdu track: Supabase (primary) failed — silently switch to the Al
      // Quran Cloud fallback exactly once. No flicker, no user-facing error.
      // TODO: Remove Al Quran Cloud fallback after 2026-10-05 once Supabase
      // Urdu audio is confirmed 100% complete and reliable.
      const urduState = urduFallbackStateRef.current;
      if (urduState && !urduState.triedFallback) {
        urduState.triedFallback = true;
        if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
          console.log(`Supabase audio failed for ${currentVerse?.surahNumber}:${currentVerse?.number}, falling back to Al Quran Cloud API`);
        }
        applyTrackSrc(urduState.fallbackUrl).then(() => audio.play().catch(console.error));
        return;
      }
      if (urduState && urduState.triedFallback) {
        // Both Supabase and the Al Quran Cloud fallback failed for this ayah.
        urduFallbackStateRef.current = null;
        setIsPlaying(false);
        setAudioError(true);
        return;
      }

      if (errorRetryUrlRef.current === failedUrl) {
        // Already retried this exact track and it failed again — move on.
        errorRetryUrlRef.current = null;
        if (playlist.length > 0 && currentIndex < playlist.length - 1) {
          skipNext();
        } else {
          setIsPlaying(false);
        }
        return;
      }

      errorRetryUrlRef.current = failedUrl;
      setTimeout(async () => {
        if (currentLogicalUrlRef.current !== failedUrl) return; // user moved on already
        await applyTrackSrc(failedUrl);
        audio.play().catch(console.error);
      }, 1200);
    };
    const handleEnded = async () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);

      // Handle Combine mode logic
      if (audioLanguage === 'combine' && currentVerse) {
        if (combineStep === 0) {
          // Finished Arabic, check if English should play
          if (showEn && currentVerse.englishAudioUrl) {
            setCombineStep(1);
            urduFallbackStateRef.current = null;
            await applyTrackSrc(currentVerse.englishAudioUrl);
            audio.play().catch(console.error);
            return;
          }
          // If no English, fall through to check Urdu
          if (showUr && currentVerse.urduAudioUrl) {
            setCombineStep(2);
            await applyUrduAwareTrackSrc(currentVerse);
            audio.play().catch(console.error);
            return;
          }
        } else if (combineStep === 1) {
          // Finished English, check if Urdu should play
          if (showUr && currentVerse.urduAudioUrl) {
            setCombineStep(2);
            await applyUrduAwareTrackSrc(currentVerse);
            audio.play().catch(console.error);
            return;
          }
        }
      }

      // If we reach here, the full verse sequence (ar/en/ur) is complete.
      setCombineStep(0); // reset for next verse

      if (repeatMode === 3) {
        audio.currentTime = 0;
        audio.play().catch(console.error);
      } else if (repeatMode === 1 && repeatCount < 1) {
        setRepeatCount((prev) => prev + 1);
        audio.currentTime = 0;
        audio.play().catch(console.error);
      } else if (repeatMode === 2 && repeatCount < 2) {
        setRepeatCount((prev) => prev + 1);
        audio.currentTime = 0;
        audio.play().catch(console.error);
      } else {
        setRepeatCount(0); // reset count
        if (playlist.length > 0 && currentIndex < playlist.length - 1) {
          skipNext();
        } else {
          setIsPlaying(false);
        }
      }
    };
    const handleTimeUpdate = () => {
      // Still listen to timeupdate for manual seeking while paused
      if (audio.paused) {
        setPlayTime(audio.currentTime, audio.duration || 0);
      }
    };

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('error', handleError);

    // If audio is already playing when this effect re-runs, kickstart the tick
    if (!audio.paused) {
      animationFrameId = requestAnimationFrame(tick);
    }

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('error', handleError);
    };
  }, [playlist, currentIndex, repeatMode, repeatCount, currentVerse, combineStep, audioLanguage, showEn, showUr]);

  // Handle Playback Speed Ref Changes
  useEffect(() => {
    audioRef.current.playbackRate = playbackSpeed;
  }, [playbackSpeed, currentVerse]);


  const getAudioForLanguage = (verse, lang) => {
    if (!verse) return '';
    if (lang === 'combine') return verse.audioUrl || verse.audio; // combine always starts with Arabic
    if (lang === 'en') return verse.englishAudioUrl || verse.audio;
    if (lang === 'ur') return verse.urduAudioUrl || verse.audio;
    return verse.audioUrl || verse.audio;
  };

  // Reusable Urdu audio source resolver: tries Supabase Storage first, and
  // arms urduFallbackStateRef so a load error silently switches to the Al
  // Quran Cloud URL exactly once (see handleError above).
  // TODO: Remove Al Quran Cloud fallback after 2026-10-05 once Supabase
  // Urdu audio is confirmed 100% complete and reliable.
  const applyUrduAwareTrackSrc = async (verse) => {
    const { primary, fallback } = getAudioUrlWithFallback(verse);
    urduFallbackStateRef.current = fallback ? { fallbackUrl: fallback, triedFallback: false } : null;
    await applyTrackSrc(primary);
  };

  // Same resolution getAudioForLanguage/applyUrduAwareTrackSrc would apply,
  // without the side effect — used to detect "did the track actually change".
  const resolveAudioSrc = (verse, lang) => {
    if (lang === 'ur') {
      const { primary, fallback } = getAudioUrlWithFallback(verse);
      return primary || fallback;
    }
    return getAudioForLanguage(verse, lang);
  };

  // Single entry point every playback call site uses to load a verse's
  // audio for the current language, routing Urdu through the Supabase/Al
  // Quran Cloud fallback and everything else through the plain single-source path.
  const resolveAndApplyTrackSrc = async (verse, lang) => {
    if (lang === 'ur') {
      await applyUrduAwareTrackSrc(verse);
    } else {
      urduFallbackStateRef.current = null;
      await applyTrackSrc(getAudioForLanguage(verse, lang));
    }
  };

  // Look ahead in the playlist and quietly download upcoming ayahs so the
  // rest of the Surah plays back-to-back with no per-ayah network wait.
  const prefetchUpcoming = (verses, fromIndex, lang) => {
    const upcoming = verses.slice(fromIndex + 1);
    if (!upcoming.length) return;
    const urls = upcoming.map((v) => resolveAudioSrc(v, lang));
    if (lang === 'combine') {
      if (showEn) urls.push(...upcoming.map((v) => v.englishAudioUrl).filter(Boolean));
      if (showUr) urls.push(...upcoming.map((v) => resolveAudioSrc(v, 'ur')).filter(Boolean));
    }
    queuePrefetch(urls);
  };

  // Handle Playback Language Changes
  useEffect(() => {
    if (currentVerse) {
      setCombineStep(0); // Reset combine step if user changes language mid-playback
      const newSrc = resolveAudioSrc(currentVerse, audioLanguage);
      if (currentLogicalUrlRef.current !== newSrc) {
        const wasPlaying = !audioRef.current.paused;
        (async () => {
          await resolveAndApplyTrackSrc(currentVerse, audioLanguage);
          // Optionally reset currentTime to 0 on language change
          audioRef.current.currentTime = 0;
          if (wasPlaying) {
            audioRef.current.play().catch(console.error);
          }
        })();
      }
    }
  }, [audioLanguage, currentVerse]);

  const playVerse = async (verse) => {
    setPlaylist([]);
    setCurrentIndex(-1);
    setCurrentVerse(verse);
    setRepeatCount(0);
    setCombineStep(0);
    await resolveAndApplyTrackSrc(verse, audioLanguage);
    audioRef.current.play().catch(console.error);
  };

  const playPlaylist = async (verses, startIdx = 0) => {
    setPlaylist(verses);
    setCurrentIndex(startIdx);
    setCurrentVerse(verses[startIdx]);
    setRepeatCount(0);
    setCombineStep(0);
    await resolveAndApplyTrackSrc(verses[startIdx], audioLanguage);
    audioRef.current.play().catch(console.error);
    resetPrefetchQueue();
    prefetchUpcoming(verses, startIdx, audioLanguage);
  };

  const updatePlaylist = (newPlaylist) => {
    setPlaylist(newPlaylist);
    if (currentIndex >= 0) {
      prefetchUpcoming(newPlaylist, currentIndex, audioLanguage);
    }
  };

  const togglePlay = () => {
    if (audioRef.current.paused) {
      audioRef.current.play().catch(console.error);
    } else {
      audioRef.current.pause();
    }
  };

  const stop = () => {
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setCurrentVerse(null);
    setPlaylist([]);
    setCurrentIndex(-1);
    setRepeatCount(0);
  };

  const skipNext = async () => {
    if (playlist.length > 0 && currentIndex < playlist.length - 1) {
      const nextIdx = currentIndex + 1;
      const nextVerse = playlist[nextIdx];
      setCurrentIndex(nextIdx);
      setCurrentVerse(nextVerse);
      setRepeatCount(0);
      setCombineStep(0);
      await resolveAndApplyTrackSrc(nextVerse, audioLanguage);
      audioRef.current.play().catch(console.error);
      prefetchUpcoming(playlist, nextIdx, audioLanguage);
    }
  };

  const skipPrev = async () => {
    if (playlist.length > 0 && currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      const prevVerse = playlist[prevIdx];
      setCurrentIndex(prevIdx);
      setCurrentVerse(prevVerse);
      setRepeatCount(0);
      setCombineStep(0);
      await resolveAndApplyTrackSrc(prevVerse, audioLanguage);
      audioRef.current.play().catch(console.error);
      prefetchUpcoming(playlist, prevIdx, audioLanguage);
    }
  };

  const seek = (time) => {
    audioRef.current.currentTime = time;
    setPlayTime(time);
  };

  const toggleRepeat = () => {
    setRepeatMode((prev) => (prev + 1) % 4);
    setRepeatCount(0);
  };

  const skipForward = () => {
    const newTime = Math.min(audioRef.current.duration, audioRef.current.currentTime + 10);
    audioRef.current.currentTime = newTime;
    setPlayTime(newTime);
  };

  const skipBackward = () => {
    const newTime = Math.max(0, audioRef.current.currentTime - 10);
    audioRef.current.currentTime = newTime;
    setPlayTime(newTime);
  };

  // Direct setters for the player's Options panel (it lists every choice).
  const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
  const setSpeed = (speed) => {
    if (PLAYBACK_SPEEDS.includes(speed)) setPlaybackSpeed(speed);
  };
  const setRepeat = (mode) => {
    if ([0, 1, 2, 3].includes(mode)) {
      setRepeatMode(mode);
      setRepeatCount(0);
    }
  };

  const toggleSpeed = () => {
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const currentIdx = speeds.indexOf(playbackSpeed);
    const nextIdx = (currentIdx + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIdx]);
  };

  // Wipes all downloaded/offline-cached audio (for a settings/storage-management screen)
  const clearDownloadedAudio = async () => {
    const success = await clearAudioCache();
    if (success) setIsTrackOffline(false);
    return success;
  };

  // User-triggered retry after both Urdu sources failed (see handleError).
  // Re-resolves the current verse's audio from scratch (Supabase first
  // again) without disturbing the playlist/currentIndex the user was on.
  const retryAudio = async () => {
    if (!currentVerse) return;
    setCombineStep(0);
    await resolveAndApplyTrackSrc(currentVerse, audioLanguage);
    audioRef.current.play().catch(console.error);
  };

  return (
    <AudioContext.Provider value={{
      currentVerse,
      isPlaying,
      playlist,
      currentIndex,
      isMinimized,
      repeatMode,
      setIsMinimized,
      toggleRepeat,
      toggleSpeed,
      setSpeed,
      setRepeat,
      skipForward,
      skipBackward,
      playVerse,
      playPlaylist,
      updatePlaylist,
      togglePlay,
      stop,
      skipNext,
      skipPrev,
      seek,
      playbackSpeed,
      audioLanguage,
      setAudioLanguage,
      showEn,
      setShowEn,
      showUr,
      setShowUr,
      preferredLanguage,
      setPreferredLanguage,
      isTrackDownloading,
      isTrackOffline,
      clearDownloadedAudio,
      audioError,
      retryAudio
    }}>
      {children}
    </AudioContext.Provider>
  );
};
