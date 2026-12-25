/**
 * pages/TasbihPage.jsx — Digital tasbih counter (/tasbih).
 *
 * Layout matches the Surah/Juz pages: everything sits in the site .container.
 * On desktop the counter stays on the left (sticky) and the dhikr choice,
 * target and stats sit on the right; phones get one column.
 *
 * Counter views: "Beads" (a misbaha, components/TasbihBeads.jsx) or the
 * progress "Ring". Saved in localStorage, with sound/vibration choices
 * (synced for logged-in users via lib/cloudSync.js):
 *   tasbih_view ('beads' | 'ring'), tasbih_sound / tasbih_vibrate ('on' | 'off')
 * The running count, dhikr and target are kept in 'tasbih_session' so a
 * refresh doesn't lose them (the count only for the same day).
 *
 * The page is prerendered, so every localStorage read happens after mount.
 */

import { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  IconVolume, IconVolumeOff, IconDeviceMobileVibration, IconMaximize, IconX, IconBook2, IconCircleCheck,
} from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import SurahFaqSection from '../components/SurahFaqSection';
import TasbihBeads from '../components/TasbihBeads';
import { pageSeo } from '../data/pageSeo';
import { TASBIH_FAQS, buildTasbihSchema } from '../data/tasbihFaqs';
import './TasbihPage.css';

const DHIKR = [
  { id: 'subhanallah',    arabic: 'سُبْحَانَ اللَّه',           translit: 'SubhanAllah',       meaning: 'Glory be to Allah' },
  { id: 'alhamdulillah',  arabic: 'اَلْحَمْدُ لِلَّه',          translit: 'Alhamdulillah',     meaning: 'All praise to Allah' },
  { id: 'allahuakbar',    arabic: 'اَللَّهُ أَكْبَر',           translit: 'Allahu Akbar',      meaning: 'Allah is the Greatest' },
  { id: 'lailaha',        arabic: 'لَا إِلٰهَ إِلَّا اللَّه',  translit: 'La ilaha illAllah', meaning: 'There is no god but Allah' },
  { id: 'astaghfirullah', arabic: 'أَسْتَغْفِرُ اللَّه',        translit: 'Astaghfirullah',    meaning: 'I seek forgiveness from Allah' },
];

const SUNNAH_STEPS = [
  { id: 'subhanallah',   arabic: 'سُبْحَانَ اللَّه',  translit: 'SubhanAllah',   target: 33 },
  { id: 'alhamdulillah', arabic: 'اَلْحَمْدُ لِلَّه', translit: 'Alhamdulillah', target: 33 },
  { id: 'allahuakbar',   arabic: 'اَللَّهُ أَكْبَر',  translit: 'Allahu Akbar',  target: 34 },
];

const TARGETS = [33, 99, 100];
const CIRC    = 339.3;
const VIEWS   = [{ id: 'beads', name: 'Beads' }, { id: 'ring', name: 'Ring' }];
// Beads per round on the string: the whole target when it is small,
// otherwise 33 (a 99 target is three rounds of 33, like a real tasbih).
const MAX_BEADS = 40;

function getToday() {
  return new Date().toISOString().split('T')[0];
}

function daysAgo(n) {
  return new Date(Date.now() - n * 86_400_000).toISOString().split('T')[0];
}

// ── Audio ─────────────────────────────────────────────────────
let _audioCtx = null;
function getAudioCtx() {
  if (!_audioCtx) _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (_audioCtx.state === 'suspended') _audioCtx.resume();
  return _audioCtx;
}

/** A short, soft "tak", like a bead knocking the next one. */
function playTick() {
  try {
    const ctx = getAudioCtx();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1500, t);
    osc.frequency.exponentialRampToValueAtTime(650, t + 0.045);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  } catch (_) {}
}

function playCelebration() {
  try {
    const ctx = getAudioCtx();
    const t   = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.28, t);
    master.connect(ctx.destination);

    const phrase = [
      { freq: 293.66, at: 0.00, dur: 0.30 },
      { freq: 311.13, at: 0.22, dur: 0.28 },
      { freq: 369.99, at: 0.42, dur: 0.30 },
      { freq: 392.00, at: 0.64, dur: 0.30 },
      { freq: 440.00, at: 0.86, dur: 0.35 },
      { freq: 587.33, at: 1.12, dur: 0.90 },
    ];
    phrase.forEach(({ freq, at, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(master);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + at);
      const s = t + at;
      gain.gain.setValueAtTime(0, s);
      gain.gain.linearRampToValueAtTime(1, s + 0.018);
      gain.gain.setValueAtTime(1, s + dur * 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      osc.start(s); osc.stop(s + dur + 0.05);
    });
    const harm  = ctx.createOscillator();
    const hGain = ctx.createGain();
    harm.connect(hGain); hGain.connect(master);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(587.33 * 2, t + 1.12);
    hGain.gain.setValueAtTime(0.18, t + 1.12);
    hGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.12 + 0.7);
    harm.start(t + 1.12); harm.stop(t + 1.12 + 0.75);
  } catch (_) {}
}

// ── localStorage helpers ──────────────────────────────────────
function lsGet(key) { try { return localStorage.getItem(key); } catch { return null; } }
function lsSet(key, v) { try { localStorage.setItem(key, v); } catch {} }

function dayKey(id, date) { return `tasbih_${id}_${date}`; }
function loadTotal(id, date = getToday()) { return parseInt(lsGet(dayKey(id, date)) || '0', 10) || 0; }
function saveTotal(id, n) { lsSet(dayKey(id, getToday()), String(n)); }

function loadLifetime() { return parseInt(lsGet('tasbih_lifetime_total') || '0', 10) || 0; }
function addToLifetime() {
  const n = loadLifetime() + 1;
  lsSet('tasbih_lifetime_total', String(n));
  return n;
}
function subtractFromLifetime() {
  const n = Math.max(0, loadLifetime() - 1);
  lsSet('tasbih_lifetime_total', String(n));
  return n;
}

function loadStreak() {
  const last  = lsGet('tasbih_last_active_date');
  const saved = parseInt(lsGet('tasbih_streak') || '0', 10) || 0;
  if (!last) return 0;
  if (last === getToday() || last === daysAgo(1)) return saved;
  return 0;
}
function touchStreak() {
  const today = getToday();
  const last  = lsGet('tasbih_last_active_date');
  const prev  = parseInt(lsGet('tasbih_streak') || '0', 10) || 0;
  if (last === today) return prev;
  const next = last === daysAgo(1) ? prev + 1 : 1;
  lsSet('tasbih_streak', String(next));
  lsSet('tasbih_last_active_date', today);
  return next;
}
function saveSunnahCompletion() {
  const key  = `sunnah_completions_${getToday()}`;
  const prev = parseInt(lsGet(key) || '0', 10) || 0;
  lsSet(key, String(prev + 1));
}

function readSession() {
  try { return JSON.parse(lsGet('tasbih_session')) || null; } catch { return null; }
}

/** The six days before today, oldest first (today comes from live state). */
function loadPastWeek() {
  const out = [];
  for (let i = 6; i >= 1; i--) {
    const date = daysAgo(i);
    out.push({ date, total: DHIKR.reduce((s, d) => s + loadTotal(d.id, date), 0) });
  }
  return out;
}

function weekdayLabel(date) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' });
}

// ── Small pieces ──────────────────────────────────────────────
function WeekChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.total));
  const weekTotal = days.reduce((s, d) => s + d.total, 0);
  return (
    <div className="panel-card tb-card tb-week">
      <div className="tb-card-head">
        <h2 className="tb-card-label">Last 7 days</h2>
        <span className="tb-week-total">{weekTotal.toLocaleString()} this week</span>
      </div>
      <div className="tb-week-bars" aria-hidden="true">
        {days.map((d, i) => {
          const isToday = i === days.length - 1;
          return (
            <div key={d.date} className={`tb-week-col${isToday ? ' is-today' : ''}`}>
              <span className="tb-week-tip">{d.total.toLocaleString()}</span>
              <div className="tb-week-track">
                {isToday && d.total > 0 && <span className="tb-week-val">{d.total.toLocaleString()}</span>}
                <div className="tb-week-bar" style={{ height: `${(d.total / max) * 100}%` }} />
              </div>
              <span className="tb-week-day">{isToday ? 'Today' : weekdayLabel(d.date)}</span>
            </div>
          );
        })}
      </div>
      <table className="tb-sr-only">
        <caption>Dhikr counted in the last 7 days</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Dhikr</th></tr></thead>
        <tbody>
          {days.map((d, i) => (
            <tr key={d.date}>
              <th scope="row">{i === days.length - 1 ? 'Today' : weekdayLabel(d.date)}</th>
              <td>{d.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────
export default function TasbihPage() {
  const [dhikr, setDhikr]           = useState(DHIKR[0]);
  const [count, setCount]           = useState(0);
  const [target, setTarget]         = useState(33);
  const [customVal, setCustomVal]   = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [done, setDone]             = useState(false);
  const [totals, setTotals]         = useState({});

  const [sunnahMode, setSunnahMode]         = useState(false);
  const [sunnahStep, setSunnahStep]         = useState(0);
  const [sunnahStepDone, setSunnahStepDone] = useState(false);
  const [sunnahDone, setSunnahDone]         = useState(false);

  const [streak, setStreak]     = useState(0);
  const [lifetime, setLifetime] = useState(0);
  const [pastWeek, setPastWeek] = useState([]);

  const [view, setView]       = useState('beads');
  const [sound, setSound]     = useState(true);
  const [vibrate, setVibrate] = useState(true);
  const [ready, setReady]     = useState(false);

  const [focusMode, setFocusMode] = useState(false);
  const [ringPulse, setRingPulse] = useState(false);

  const incrementRef = useRef();
  const decrementRef = useRef();
  const doneTimerRef = useRef();
  const stepTimerRef = useRef();
  const swipeRef     = useRef(null);
  const swipedRef    = useRef(false);
  const customInputRef = useRef(null);

  const activeDhikr  = sunnahMode ? SUNNAH_STEPS[sunnahStep] : dhikr;
  const activeTarget = sunnahMode ? SUNNAH_STEPS[sunnahStep].target : target;
  const dashOffset   = CIRC - CIRC * Math.min(count / activeTarget, 1);
  const perRound     = activeTarget <= MAX_BEADS ? activeTarget : 33;
  const rounds       = Math.ceil(activeTarget / perRound);
  const round        = count === 0 ? 1 : Math.min(rounds, Math.floor((count - 1) / perRound) + 1);

  // ── Init: saved totals, preferences and the running session ──
  useEffect(() => {
    const t = {};
    DHIKR.forEach((d) => { t[d.id] = loadTotal(d.id); });
    setTotals(t);
    setStreak(loadStreak());
    setLifetime(loadLifetime());
    setPastWeek(loadPastWeek());

    if (lsGet('tasbih_view') === 'ring') setView('ring');
    if (lsGet('tasbih_sound') === 'off') setSound(false);
    if (lsGet('tasbih_vibrate') === 'off') setVibrate(false);

    const s = readSession();
    if (s && typeof s === 'object') {
      const d = DHIKR.find((x) => x.id === s.dhikr);
      if (d) setDhikr(d);
      const tg = parseInt(s.target, 10);
      if (tg > 0) {
        setTarget(tg);
        if (!TARGETS.includes(tg)) { setShowCustom(true); setCustomVal(String(tg)); }
      }
      if (s.date === getToday()) {
        const step = Math.min(2, Math.max(0, parseInt(s.step, 10) || 0));
        const limit = s.sunnah ? SUNNAH_STEPS[step].target : (tg > 0 ? tg : 33);
        const c = Math.max(0, parseInt(s.count, 10) || 0);
        if (s.sunnah) { setSunnahMode(true); setSunnahStep(step); }
        setCount(c < limit ? c : 0);
      }
    }
    setReady(true);

    return () => {
      clearTimeout(doneTimerRef.current);
      clearTimeout(stepTimerRef.current);
    };
  }, []);

  // ── Keep the running session so a refresh doesn't lose it ──
  useEffect(() => {
    if (!ready) return;
    lsSet('tasbih_session', JSON.stringify({
      date: getToday(), dhikr: dhikr.id, target, count, sunnah: sunnahMode, step: sunnahStep,
    }));
  }, [ready, dhikr, target, count, sunnahMode, sunnahStep]);

  // ── Keyboard: Space/Enter count, Backspace undoes one, Esc leaves focus ──
  useEffect(() => {
    const handler = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Escape') { setFocusMode(false); return; }
      if (e.code === 'Backspace') {
        e.preventDefault();
        decrementRef.current?.();
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        // Let a focused button (other than the counter) do its own job.
        if (tag === 'BUTTON' && !document.activeElement.classList.contains('tasbih-tap')) return;
        e.preventDefault();
        incrementRef.current?.();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // ── Focus mode: body class + fullscreen ──
  useEffect(() => {
    if (focusMode) {
      document.body.classList.add('tasbih-focus');
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.body.classList.remove('tasbih-focus');
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    }
    return () => document.body.classList.remove('tasbih-focus');
  }, [focusMode]);

  useEffect(() => {
    const onFsChange = () => { if (!document.fullscreenElement) setFocusMode(false); };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // ── Focus mode keeps the screen awake (where the browser allows it) ──
  useEffect(() => {
    if (!focusMode || !('wakeLock' in navigator)) return undefined;
    let lock = null;
    let cancelled = false;
    const request = async () => {
      try {
        const l = await navigator.wakeLock.request('screen');
        if (cancelled) l.release().catch(() => {});
        else lock = l;
      } catch (_) {}
    };
    const onVisible = () => { if (document.visibilityState === 'visible' && !cancelled) request(); };
    request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release().catch(() => {});
    };
  }, [focusMode]);

  // ── Core increment ──
  function incrementCount() {
    if (done || sunnahStepDone || (sunnahMode && sunnahDone)) return;
    if (vibrate && navigator.vibrate) navigator.vibrate(15);
    if (sound) playTick();

    setRingPulse(true);
    setTimeout(() => setRingPulse(false), 120);

    const next = count + 1;
    setCount(next);

    const nextTotal = (totals[activeDhikr.id] || 0) + 1;
    saveTotal(activeDhikr.id, nextTotal);
    setTotals((t) => ({ ...t, [activeDhikr.id]: nextTotal }));

    setLifetime(addToLifetime());

    const newStreak = touchStreak();
    if (newStreak !== streak) setStreak(newStreak);

    if (next >= activeTarget) {
      if (sound) playCelebration();
      if (vibrate && navigator.vibrate) navigator.vibrate([80, 50, 80, 50, 120]);

      if (sunnahMode) {
        const step = sunnahStep;
        setSunnahStepDone(true);
        stepTimerRef.current = setTimeout(() => {
          setSunnahStepDone(false);
          if (step < 2) {
            setSunnahStep(step + 1);
            setCount(0);
          } else {
            saveSunnahCompletion();
            setSunnahDone(true);
            setCount(0);
          }
        }, 1500);
      } else {
        setDone(true);
        doneTimerRef.current = setTimeout(() => { setDone(false); setCount(0); }, 2500);
      }
    }
  }

  function decrement() {
    if (count <= 0 || done || sunnahStepDone) return;
    setCount(count - 1);
    const nextTotal = Math.max(0, (totals[activeDhikr.id] || 0) - 1);
    saveTotal(activeDhikr.id, nextTotal);
    setTotals((t) => ({ ...t, [activeDhikr.id]: nextTotal }));
    setLifetime(subtractFromLifetime());
  }

  incrementRef.current = incrementCount;
  decrementRef.current = decrement;

  function reset() {
    clearTimeout(doneTimerRef.current);
    clearTimeout(stepTimerRef.current);
    setCount(0); setDone(false); setSunnahStepDone(false);
    if (sunnahMode) { setSunnahStep(0); setSunnahDone(false); }
  }

  function selectDhikr(d) {
    if (d.id === dhikr.id) return;
    clearTimeout(doneTimerRef.current);
    setDhikr(d); setCount(0); setDone(false);
  }

  function pickTarget(t) {
    if (t === 'custom') {
      setShowCustom(true);
      setTimeout(() => customInputRef.current?.focus(), 0);
      return;
    }
    clearTimeout(doneTimerRef.current);
    setTarget(t); setShowCustom(false); setCount(0); setDone(false);
  }

  function enterSunnahMode() {
    clearTimeout(doneTimerRef.current);
    setSunnahMode(true);
    setSunnahStep(0); setSunnahStepDone(false); setSunnahDone(false);
    setCount(0); setDone(false);
  }

  function exitSunnahMode() {
    clearTimeout(stepTimerRef.current);
    setSunnahMode(false);
    setSunnahStep(0); setSunnahStepDone(false); setSunnahDone(false);
    setCount(0); setDone(false);
  }

  function changeView(id) { setView(id); lsSet('tasbih_view', id); }
  function toggleSound() { const v = !sound; setSound(v); lsSet('tasbih_sound', v ? 'on' : 'off'); }
  function toggleVibrate() { const v = !vibrate; setVibrate(v); lsSet('tasbih_vibrate', v ? 'on' : 'off'); }

  // In Focus mode the beads can also be counted by swiping down, like
  // pulling a bead. (Not on the normal page, where a swipe must scroll.)
  function onCounterPointerDown(e) {
    swipedRef.current = false;
    if (!focusMode || e.pointerType !== 'touch') return;
    swipeRef.current = e.clientY;
  }
  function onCounterPointerUp(e) {
    if (swipeRef.current === null) return;
    const dy = e.clientY - swipeRef.current;
    swipeRef.current = null;
    if (dy > 40) { swipedRef.current = true; incrementCount(); }
  }
  function onCounterClick() {
    if (swipedRef.current) { swipedRef.current = false; return; }
    incrementCount();
  }

  const todayTotal = DHIKR.reduce((s, d) => s + (totals[d.id] || 0), 0);
  const weekDays = pastWeek.length ? [...pastWeek, { date: getToday(), total: todayTotal }] : [];
  const showCounter = !(sunnahMode && sunnahDone);

  return (
    <div className={`tasbih-page page-enter${focusMode ? ' focus-mode' : ''}`}>
      <Helmet>
        <title>{pageSeo.tasbih.title}</title>
        <meta name="description" content={pageSeo.tasbih.description} />
        <meta name="keywords" content={pageSeo.tasbih.keywords} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.tasbih.path}`} />
        <meta property="og:title" content={pageSeo.tasbih.title} />
        <meta property="og:description" content={pageSeo.tasbih.ogDescription} />
        <meta property="og:url" content={`https://alquranhub.org${pageSeo.tasbih.path}`} />
        <script type="application/ld+json">
          {JSON.stringify(buildTasbihSchema(`https://alquranhub.org${pageSeo.tasbih.path}`, pageSeo.tasbih))}
        </script>
      </Helmet>

      {focusMode && (
        <button type="button" className="tasbih-focus-exit" onClick={() => setFocusMode(false)}>
          <IconX size={16} stroke={2} aria-hidden="true" /> Exit Focus
        </button>
      )}

      <div className="container">
        {!focusMode && (
          <>
            {/* BreadcrumbList is part of buildTasbihSchema's @graph above */}
            <Breadcrumb schema={false} crumbs={[
              { label: 'Home', href: '/' },
              { label: 'Tasbih', href: '/tasbih' },
            ]} />
            <div className="tb-header">
              <div className="tb-header-info">
                <h1 className="tb-title">Online <span className="text-gold">Tasbih</span> Counter</h1>
                <p className="tb-subtitle text-muted">
                  A free tasbeeh counter for your daily dhikr. Tap the beads and keep track of your worship.
                </p>
              </div>
              <button type="button" className="btn btn-secondary tb-focus-btn" onClick={() => setFocusMode(true)}>
                <IconMaximize size={16} stroke={2} aria-hidden="true" /> Focus
              </button>
            </div>
          </>
        )}

        <div className="tb-layout">
          {/* ── Counter (left on desktop) ── */}
          <section className="tb-area-counter panel-card tb-card tb-counter-card" aria-label="Counter">
            {sunnahMode && !sunnahDone && (
              <div className="tasbih-sunnah-progress">
                <p className="sunnah-step-label">
                  Step {sunnahStep + 1} of 3: <strong>{SUNNAH_STEPS[sunnahStep].translit}</strong>
                </p>
                <div className="sunnah-dots">
                  {SUNNAH_STEPS.map((_, i) => (
                    <span
                      key={i}
                      className={`sunnah-dot${i < sunnahStep ? ' done' : i === sunnahStep ? ' current' : ''}`}
                    />
                  ))}
                </div>
              </div>
            )}

            {!showCounter ? (
              <div className="tasbih-sunnah-complete">
                <div className="sunnah-complete-icon" aria-hidden="true"><IconCircleCheck size={64} stroke={1.4} /></div>
                <h2 className="sunnah-complete-title">MashaAllah!</h2>
                <p className="sunnah-complete-sub">After-prayer dhikr complete</p>
                <div className="sunnah-complete-summary">
                  <span>SubhanAllah × 33</span>
                  <span>Alhamdulillah × 33</span>
                  <span>Allahu Akbar × 34</span>
                </div>
                <button type="button" className="btn btn-primary sunnah-restart-btn" onClick={reset}>
                  Start Again
                </button>
              </div>
            ) : (
              <div className="tasbih-counter">
                <p className="tasbih-done-msg" aria-live="polite">
                  {sunnahStepDone && <>{SUNNAH_STEPS[sunnahStep].translit} complete ✓</>}
                  {done && !sunnahMode && <>MashaAllah! {activeTarget} × {activeDhikr.translit} ✓</>}
                </p>

                {/* Beads or ring: tap anywhere on it to count */}
                <div
                  className={`tasbih-ring-wrap tb-view-${view}${ringPulse ? ' ring-pulse' : ''}`}
                  onClick={onCounterClick}
                  onPointerDown={onCounterPointerDown}
                  onPointerUp={onCounterPointerUp}
                  onPointerCancel={() => { swipeRef.current = null; }}
                >
                  {view === 'beads' ? (
                    <TasbihBeads count={count} perRound={perRound} />
                  ) : (
                    <svg viewBox="0 0 120 120" className="tasbih-ring-svg" aria-hidden="true">
                      <circle cx="60" cy="60" r="54" fill="none" stroke="var(--border-hover)" strokeWidth="10" />
                      <circle
                        cx="60" cy="60" r="54" fill="none"
                        stroke="var(--accent-gold)" strokeWidth="10"
                        strokeDasharray={CIRC}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                        transform="rotate(-90 60 60)"
                        style={{ transition: 'stroke-dashoffset 0.3s ease' }}
                      />
                    </svg>
                  )}
                  <div className="tasbih-ring-inner">
                    {(done || sunnahStepDone)
                      ? <div className="tasbih-done-icon" aria-hidden="true"><IconCircleCheck size={72} stroke={1.4} /></div>
                      : <div className="tasbih-count-num" aria-live="polite" aria-atomic="true">{count}</div>}
                    <div className="tasbih-ring-arabic arabic" lang="ar" dir="rtl">{activeDhikr.arabic}</div>
                    <div className="tasbih-ring-translit">
                      {activeDhikr.translit} · {count}/{activeTarget}
                    </div>
                    {view === 'beads' && rounds > 1 && (
                      <div className="tb-round">Round {round} of {rounds}</div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className="tasbih-tap"
                  onClick={incrementCount}
                  disabled={done || sunnahStepDone}
                  aria-label={`Count ${activeDhikr.translit}`}
                >
                  TAP
                </button>
                <p className="tasbih-kb-hint">
                  {focusMode
                    ? 'Tap the beads, swipe down on them, or press Space'
                    : 'Space or Enter to count · Backspace to undo'}
                </p>

                <div className="tasbih-controls">
                  <button type="button" className="tasbih-ctrl" onClick={decrement} aria-label="Undo one count">− 1</button>
                  <button type="button" className="tasbih-ctrl tasbih-ctrl-reset" onClick={reset}>Reset</button>
                  <button type="button" className="tasbih-ctrl" onClick={incrementCount} aria-label="Add one count">+ 1</button>
                </div>

                <div className="tb-prefs">
                  <div className="tb-seg" role="radiogroup" aria-label="Counter style">
                    {VIEWS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        role="radio"
                        aria-checked={view === v.id}
                        className={view === v.id ? 'is-active' : ''}
                        onClick={() => changeView(v.id)}
                      >
                        {v.name}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className={`tb-icon-toggle${sound ? ' is-on' : ''}`}
                    onClick={toggleSound}
                    aria-pressed={sound}
                    aria-label="Sound"
                    title={sound ? 'Sound on' : 'Sound off'}
                  >
                    {sound
                      ? <IconVolume size={18} stroke={1.8} aria-hidden="true" />
                      : <IconVolumeOff size={18} stroke={1.8} aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    className={`tb-icon-toggle${vibrate ? ' is-on' : ''}`}
                    onClick={toggleVibrate}
                    aria-pressed={vibrate}
                    aria-label="Vibration"
                    title={vibrate ? 'Vibration on' : 'Vibration off'}
                  >
                    <IconDeviceMobileVibration size={18} stroke={1.8} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* ── Mode, dhikr and target (right on desktop, first on phones) ── */}
          {!focusMode && (
            <section className="tb-area-select panel-card tb-card" aria-label="Choose dhikr">
              <div className="tasbih-mode-toggle" role="radiogroup" aria-label="Mode">
                <button
                  type="button"
                  role="radio"
                  aria-checked={!sunnahMode}
                  className={`tasbih-mode-btn${!sunnahMode ? ' active' : ''}`}
                  onClick={() => { if (sunnahMode) exitSunnahMode(); }}
                >
                  Normal Mode
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={sunnahMode}
                  className={`tasbih-mode-btn${sunnahMode ? ' active' : ''}`}
                  onClick={() => { if (!sunnahMode) enterSunnahMode(); }}
                >
                  Sunnah Mode
                </button>
              </div>

              {sunnahMode ? (
                <p className="tb-sunnah-note">
                  After each salah: SubhanAllah 33 times, Alhamdulillah 33 times and Allahu Akbar 34 times.
                  The counter moves to the next one by itself.
                </p>
              ) : (
                <>
                  <h2 className="tb-card-label">Choose dhikr</h2>
                  <div className="tasbih-selector-wrap">
                    <div className="tasbih-selector">
                      {DHIKR.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          aria-pressed={dhikr.id === d.id}
                          className={`tasbih-pill${dhikr.id === d.id ? ' active' : ''}`}
                          onClick={() => selectDhikr(d)}
                        >
                          <span className="pill-arabic arabic" lang="ar" dir="rtl">{d.arabic}</span>
                          <span className="pill-translit">{d.translit}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="tb-meaning">{dhikr.meaning}</p>

                  <h2 className="tb-card-label">Target</h2>
                  <div className="tasbih-targets">
                    {TARGETS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={target === t && !showCustom}
                        className={`tasbih-tgt${target === t && !showCustom ? ' active' : ''}`}
                        onClick={() => pickTarget(t)}
                      >{t}</button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={showCustom}
                      className={`tasbih-tgt${showCustom ? ' active' : ''}`}
                      onClick={() => pickTarget('custom')}
                    >Custom</button>
                  </div>
                  {showCustom && (
                    <div className="tb-custom">
                      <label className="tb-custom-label" htmlFor="tb-custom-input">Count to</label>
                      <div className="tb-custom-field">
                        <input
                          ref={customInputRef}
                          id="tb-custom-input"
                          className="tb-custom-input"
                          type="number"
                          inputMode="numeric"
                          min="1"
                          max="100000"
                          placeholder="500"
                          value={customVal}
                          onChange={(e) => {
                            const raw = e.target.value.slice(0, 6);
                            setCustomVal(raw);
                            const v = parseInt(raw, 10);
                            if (!isNaN(v) && v > 0) { setTarget(v); setCount(0); setDone(false); }
                          }}
                        />
                        <span className="tb-custom-suffix" aria-hidden="true">times</span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* ── Stats (right on desktop, last on phones) ── */}
          {!focusMode && (
            <section className="tb-area-stats" aria-label="Your dhikr">
              <div className="panel-card tb-card tasbih-stats">
                <div className="tb-card-head">
                  <h2 className="tb-card-label">Today&apos;s dhikr</h2>
                  {streak >= 2 && (
                    <span className="tasbih-streak-badge">🔥 {streak} day streak</span>
                  )}
                </div>
                <div className="tasbih-stats-grid">
                  {DHIKR.map((d) => (
                    <div key={d.id} className="tasbih-stat-card">
                      <div className="stat-arabic arabic" lang="ar" dir="rtl">{d.arabic}</div>
                      <div className="stat-name">{d.translit}</div>
                      <div className="stat-val">{totals[d.id] || 0}</div>
                    </div>
                  ))}
                </div>
                <div className="tasbih-lifetime-card">
                  <div className="lifetime-label">Total dhikr</div>
                  <div className="lifetime-val">{lifetime.toLocaleString()}</div>
                  <div className="lifetime-sub">since you started</div>
                </div>
              </div>

              {weekDays.length > 0 && <WeekChart days={weekDays} />}
            </section>
          )}
        </div>

        {/* ── About tasbih (SEO content) ── */}
        {!focusMode && (
          <div className="tasbih-seo-section">
            <div className="tasbih-seo-inner">
              <h2>What is an Online Tasbih Counter?</h2>
              <p>A tasbih (also called misbaha or tasbeeh) is a string of beads Muslims use to count dhikr, the remembrance of Allah. An online tasbih counter puts those beads on your screen. This free tasbeeh counter works on any phone, tablet or computer, so you can count SubhanAllah, Alhamdulillah, Allahu Akbar, La ilaha illAllah and Astaghfirullah without downloading anything.</p>
              <p>Many people keep a digital tasbeeh open after salah, while travelling, or when they don&apos;t have their beads with them. Your count is saved as you go, so it is there when you come back.</p>

              <h2>Dhikr After Prayer (Sunnah)</h2>
              <p>The Prophet ﷺ said: &ldquo;Whoever glorifies Allah (says SubhanAllah) after every prayer 33 times, praises Allah (Alhamdulillah) 33 times, and says Allahu Akbar 34 times, that is 100 in total.&rdquo; (Sahih Muslim 597)</p>
              <p>Use Sunnah Mode to be guided through this 33, 33, 34 sequence after every salah.</p>

              <h2>Benefits of Daily Dhikr</h2>
              <p>Allah says in the Quran: &ldquo;Verily, in the remembrance of Allah do hearts find rest.&rdquo; (Surah Ar-Ra&apos;d 13:28). Regular dhikr brings peace to the heart, earns immense reward, and keeps the tongue moist with the remembrance of Allah throughout the day.</p>

              <h2>How to Use This Tasbih Counter</h2>
              <ul>
                <li>Pick your dhikr: SubhanAllah, Alhamdulillah, Allahu Akbar, La ilaha illAllah or Astaghfirullah</li>
                <li>Set a target of 33, 99, 100 or your own number</li>
                <li>Tap the beads, press the TAP button, or press Space or Enter to count</li>
                <li>Made a mistake? Press −1 or Backspace to undo one count</li>
                <li>Switch between the Beads and Ring view, and turn sound or vibration on or off</li>
                <li>Your count is saved automatically, so you can close the page and carry on later</li>
                <li>Use Sunnah Mode for the after-prayer dhikr (33, 33, 34) and Focus mode to count without distractions</li>
              </ul>

              <div className="tasbih-related">
                <Link to="/durood-sharif" className="star-card star-row tasbih-related-card">
                  <span className="star star--icon" aria-hidden="true"><IconBook2 stroke={1.7} /></span>
                  <span>
                    <strong className="star-card__title">Reciting Durood Sharif?</strong>
                    <span className="star-card__sub">Read the full Durood-e-Ibrahim text with translation, audio, and its own daily counter.</span>
                  </span>
                </Link>
              </div>

              <SurahFaqSection title="Frequently Asked Questions" items={TASBIH_FAQS} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
