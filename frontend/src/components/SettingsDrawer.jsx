/**
 * components/SettingsDrawer.jsx — Settings panel opened from the header's
 * Settings button. A right-side drawer on desktop/tablet and a bottom sheet
 * on phones. Long lists (reciter, Urdu font) open as a sub-view inside the
 * panel, with a back button.
 *
 * Every control reuses an existing app preference, each of which already
 * persists to localStorage and applies immediately:
 *   - Theme (ThemeContext)              - Translation audio language (AudioContext)
 *   - Show English/Urdu (AudioContext)  - Reciter (QariContext)
 *   - Arabic font size (useArabicFontSize, shared with Surah/Juz pages)
 *   - Quran script, Uthmani | IndoPak (useQuranScript, shared with Surah/Juz pages)
 *   - Urdu font (useUrduFont)
 *   - Translation font size (useTranslationFontSize, shared with Surah/Juz
 *     pages; applies to English + Urdu translation text site-wide)
 *
 * The size preview follows the chosen script: Bismillah as Al-Fatiha 1:1,
 * always shown with its reference (QuranWBW's permission allows the IndoPak
 * font only for ayah text with an exact reference).
 */

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  IconX, IconChevronRight, IconChevronLeft, IconCheck, IconPlus, IconMinus,
} from '@tabler/icons-react';
import { useTheme, DEFAULT_THEME } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { useQari } from '../context/QariContext';
import useArabicFontSize, {
  ARABIC_FONT_MIN, ARABIC_FONT_MAX, ARABIC_FONT_STEP, ARABIC_FONT_DEFAULT,
} from '../hooks/useArabicFontSize';
import useQuranScript, { QURAN_SCRIPTS, QURAN_SCRIPT_DEFAULT } from '../hooks/useQuranScript';
import useUrduFont, { URDU_FONTS, URDU_FONT_DEFAULT } from '../hooks/useUrduFont';
import useTranslationFontSize, {
  TRANSLATION_FONT_MIN, TRANSLATION_FONT_MAX, TRANSLATION_FONT_STEP, TRANSLATION_FONT_DEFAULT,
} from '../hooks/useTranslationFontSize';

const DEFAULT_RECITER = 'alafasy';
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
const PHONE_QUERY = '(max-width: 767px)';
const SLIDE_MS = 280;

const AUDIO_LANGUAGES = [
  { id: 'english', name: 'English' },
  { id: 'urdu', name: 'Urdu' },
];

// Swatch colors per theme: [background, accent] (from styles/global.css).
const THEME_SWATCH = {
  dark: ['#0f0f1a', '#c9a84c'],
  light: ['#f5f2eb', '#c9a84c'],
  emerald: ['#0a1811', '#d4af37'],
  sapphire: ['#061121', '#64ffda'],
  obsidian: ['#000000', '#fbbf24'],
  sunset: ['#2d1b19', '#ffb347'],
  amethyst: ['#1a1025', '#e0a96d'],
};

const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
// IndoPak preview: Al-Fatiha 1:1 with its reference, text copied unmodified
// from backend/data/surahs/1.json (text_indopak words + indopakEnd, whose
// Private Use char the font draws as the ayah marker — never strip it).
const INDOPAK_BISMILLAH = {
  text: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ',
  end: '۟',
};
const PREVIEW_REF = 'Al-Fatiha 1:1';
const URDU_SAMPLE = 'شروع اللہ کا نام لے کر جو بڑا مہربان نہایت رحم والا ہے';

// Font size as a simple level (1 … 14, default = 4) instead of a rem value.
const LEVELS = Math.round((ARABIC_FONT_MAX - ARABIC_FONT_MIN) / ARABIC_FONT_STEP) + 1;
const levelOf = (v) => Math.round((v - ARABIC_FONT_MIN) / ARABIC_FONT_STEP) + 1;
// Translation size the same way (1 … 13, default = 4).
const TR_LEVELS = Math.round((TRANSLATION_FONT_MAX - TRANSLATION_FONT_MIN) / TRANSLATION_FONT_STEP) + 1;
const trLevelOf = (v) => Math.round((v - TRANSLATION_FONT_MIN) / TRANSLATION_FONT_STEP) + 1;

function Segmented({ label, options, value, onChange }) {
  const index = Math.max(0, options.findIndex((o) => o.id === value));
  return (
    <div
      className="sd-seg"
      role="radiogroup"
      aria-label={label}
      style={{ '--n': options.length, '--i': index }}
    >
      <span className="sd-seg-thumb" aria-hidden="true" />
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={value === o.id ? 'is-active' : ''}
          onClick={() => onChange(o.id)}
        >
          {o.name}
        </button>
      ))}
    </div>
  );
}

function SwitchRow({ label, checked, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="sd-row" onClick={onChange}>
      <span className="sd-row-label">{label}</span>
      <span className={`sd-switch ${checked ? 'is-on' : ''}`} aria-hidden="true"><span /></span>
    </button>
  );
}

function NavRow({ label, value, media, onClick, buttonRef }) {
  return (
    <button type="button" className="sd-row sd-row--nav" onClick={onClick} ref={buttonRef}>
      <span className="sd-row-label">{label}</span>
      <span className="sd-row-value">
        {media}
        <span className="sd-row-value-text">{value}</span>
        <IconChevronRight size={18} stroke={1.75} aria-hidden="true" />
      </span>
    </button>
  );
}

function OptionRow({ selected, onClick, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className={`sd-opt ${selected ? 'is-active' : ''}`}
      onClick={onClick}
    >
      {children}
      <IconCheck size={18} stroke={2.25} className="sd-opt-check" aria-hidden="true" />
    </button>
  );
}

export default function SettingsDrawer({ open, onClose, returnFocusRef }) {
  const { theme, changeTheme, themes } = useTheme();
  const { preferredLanguage, setPreferredLanguage, showEn, setShowEn, showUr, setShowUr } = useAudio();
  const { reciter, changeReciter, reciters } = useQari();
  const [arabicSize, setArabicSize] = useArabicFontSize();
  const [quranScript, setQuranScript] = useQuranScript();
  const [urduFont, setUrduFont] = useUrduFont();
  const [trSize, setTrSize] = useTranslationFontSize();

  const panelRef = useRef(null);
  const mainRef = useRef(null);
  const subRef = useRef(null);
  const reciterRowRef = useRef(null);
  const urduRowRef = useRef(null);
  const dragRef = useRef(null);

  const [mounted, setMounted] = useState(false);
  // 'reciter' | 'urduFont' | null. `subContent` keeps the last sub-view
  // rendered while it slides out.
  const [view, setView] = useState(null);
  const [subContent, setSubContent] = useState(null);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  const currentLang = preferredLanguage || 'english';
  const currentReciter = reciters.find((r) => r.id === reciter);

  // Reciter photos come in one small file, which the player also loads
  const [photos, setPhotos] = useState({});
  useEffect(() => {
    import('../data/reciterPhotos').then((m) => setPhotos(m.RECITER_PHOTOS)).catch(() => {});
  }, []);
  const currentUrduFont = URDU_FONTS.find((f) => f.id === urduFont);

  useEffect(() => setMounted(true), []);

  // Lock page scroll without the page jumping sideways, start at the main
  // view, focus the panel, and give focus back to the Settings button.
  useEffect(() => {
    if (!open) return undefined;
    const returnTo = returnFocusRef?.current;
    const { body } = document;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = body.style.overflow;
    const prevPadding = body.style.paddingRight;
    body.style.overflow = 'hidden';
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;

    setView(null);
    setDragY(0);
    if (mainRef.current) mainRef.current.scrollTop = 0;
    panelRef.current?.focus({ preventScroll: true });

    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPadding;
      returnTo?.focus();
    };
  }, [open, returnFocusRef]);

  function openSub(name) {
    setSubContent(name);
    setView(name);
    // Move focus into the sub-view once it has slid in.
    setTimeout(() => subRef.current?.querySelector('.sd-back')?.focus({ preventScroll: true }), SLIDE_MS);
  }

  function closeSub() {
    const from = view;
    setView(null);
    const row = from === 'reciter' ? reciterRowRef.current : urduRowRef.current;
    row?.focus({ preventScroll: true });
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      // Keep Esc from also reaching page-level handlers (e.g. the search page).
      e.stopPropagation();
      if (view) closeSub();
      else onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = [...panelRef.current.querySelectorAll(FOCUSABLE)]
      .filter((el) => !el.closest('[inert]'));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // Bottom sheet (phones): drag the handle/header down to close.
  function onDragStart(e) {
    if (!window.matchMedia(PHONE_QUERY).matches) return;
    if (e.target.closest('button')) return;
    dragRef.current = { y: e.clientY, t: performance.now() };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function onDragMove(e) {
    if (!dragRef.current) return;
    setDragY(Math.max(0, e.clientY - dragRef.current.y));
  }
  function onDragEnd(e) {
    if (!dragRef.current) return;
    const dy = Math.max(0, e.clientY - dragRef.current.y);
    const speed = dy / Math.max(1, performance.now() - dragRef.current.t);
    dragRef.current = null;
    setDragging(false);
    setDragY(0);
    if (dy > 110 || (dy > 30 && speed > 0.5)) onClose();
  }

  // Turning one on records it as the preference, turning it off only hides
  // the text (same as the EN/UR toggles on the Surah page).
  const toggleEn = () => (showEn ? setShowEn(false) : setPreferredLanguage('english', { applyAudio: false }));
  const toggleUr = () => (showUr ? setShowUr(false) : setPreferredLanguage('urdu', { applyAudio: false }));

  function handleReset() {
    changeTheme(DEFAULT_THEME);
    setPreferredLanguage('english', { applyAudio: false });
    changeReciter(DEFAULT_RECITER);
    setArabicSize(ARABIC_FONT_DEFAULT);
    setQuranScript(QURAN_SCRIPT_DEFAULT);
    setUrduFont(URDU_FONT_DEFAULT);
    setTrSize(TRANSLATION_FONT_DEFAULT);
  }

  // Portals can't render in the homepage's renderToString prerender, so the
  // drawer only exists once mounted in the browser.
  if (!mounted) return null;

  const level = levelOf(arabicSize);
  const trLevel = trLevelOf(trSize);
  const inSub = view !== null;
  const panelStyle = dragY || dragging ? { '--drag': `${dragY}px` } : undefined;

  return createPortal(
    <div className={`sd-root ${open ? 'is-open' : ''}`}>
      <div className="sd-overlay" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        id="settings-drawer"
        className={`sd-panel ${dragging ? 'is-dragging' : ''}`}
        style={panelStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-drawer-title"
        aria-hidden={!open}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <div
          className="sd-header"
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          <span className="sd-handle" aria-hidden="true" />
          <h2 id="settings-drawer-title" className="sd-title">Settings</h2>
          <button type="button" className="sd-icon-btn" onClick={onClose} aria-label="Close settings">
            <IconX size={20} stroke={1.75} />
          </button>
        </div>

        <div className={`sd-views ${inSub ? 'is-sub' : ''}`}>
          {/* ── Main view ─────────────────────────────────── */}
          <div className="sd-view sd-view--main" ref={mainRef} inert={inSub ? '' : undefined}>
            <section className="sd-section" aria-labelledby="sd-h-theme">
              <h3 className="sd-section-title" id="sd-h-theme">Theme</h3>
              <div className="sd-themes" role="radiogroup" aria-labelledby="sd-h-theme">
                {themes.map((t) => {
                  const [bg, accent] = THEME_SWATCH[t.id] || ['#222', '#c9a84c'];
                  const active = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`sd-theme ${active ? 'is-active' : ''}`}
                      onClick={() => changeTheme(t.id)}
                    >
                      <span className="sd-theme-swatch" style={{ '--sw-bg': bg, '--sw-accent': accent }} aria-hidden="true">
                        {active && <IconCheck size={14} stroke={3} />}
                      </span>
                      <span className="sd-theme-name">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="sd-section" aria-labelledby="sd-h-quran">
              <h3 className="sd-section-title" id="sd-h-quran">Quran</h3>

              <div className="sd-preview" aria-hidden="true">
                {quranScript === 'indopak' ? (
                  <p
                    className="sd-preview-ar sd-preview-ar--indopak"
                    dir="rtl"
                    lang="ar"
                    style={{ fontSize: `${arabicSize}rem` }}
                  >
                    {INDOPAK_BISMILLAH.text}
                    <span className="quran-ayah-end">{INDOPAK_BISMILLAH.end}</span>
                  </p>
                ) : (
                  <p className="sd-preview-ar" dir="rtl" lang="ar" style={{ fontSize: `${arabicSize}rem` }}>
                    {BISMILLAH}
                  </p>
                )}
                <span className="sd-preview-ref">{PREVIEW_REF}</span>
              </div>

              <div className="sd-field">
                <span className="sd-field-label" id="sd-l-script">Script</span>
                <Segmented
                  label="Quran script"
                  options={QURAN_SCRIPTS}
                  value={quranScript}
                  onChange={setQuranScript}
                />
              </div>
              {quranScript === 'indopak' && (
                <p className="sd-note">
                  IndoPak font by QuranWBW.{' '}
                  <Link to="/terms-and-conditions" className="sd-link" onClick={onClose}>Credits</Link>
                </p>
              )}

              <div className="sd-field sd-field--inline">
                <span className="sd-field-label" id="sd-l-size">Font size</span>
                <div className="sd-stepper" role="group" aria-labelledby="sd-l-size">
                  <button
                    type="button"
                    className="sd-step"
                    onClick={() => setArabicSize(arabicSize - ARABIC_FONT_STEP)}
                    disabled={level <= 1}
                    aria-label="Decrease Arabic font size"
                  >
                    <IconMinus size={16} stroke={2} />
                  </button>
                  <output className="sd-step-value" aria-live="polite" aria-label={`Size ${level} of ${LEVELS}`}>
                    {level}
                  </output>
                  <button
                    type="button"
                    className="sd-step"
                    onClick={() => setArabicSize(arabicSize + ARABIC_FONT_STEP)}
                    disabled={level >= LEVELS}
                    aria-label="Increase Arabic font size"
                  >
                    <IconPlus size={16} stroke={2} />
                  </button>
                </div>
              </div>
            </section>

            <section className="sd-section" aria-labelledby="sd-h-trans">
              <h3 className="sd-section-title" id="sd-h-trans">Translation</h3>
              <SwitchRow label="English" checked={showEn} onChange={toggleEn} />
              <SwitchRow label="Urdu" checked={showUr} onChange={toggleUr} />
              <NavRow
                label="Urdu font"
                value={currentUrduFont?.name}
                onClick={() => openSub('urduFont')}
                buttonRef={urduRowRef}
              />
              <div className="sd-field sd-field--inline">
                <span className="sd-field-label" id="sd-l-tr-size">Translation font size</span>
                <div className="sd-stepper" role="group" aria-labelledby="sd-l-tr-size">
                  <button
                    type="button"
                    className="sd-step"
                    onClick={() => setTrSize(trSize - TRANSLATION_FONT_STEP)}
                    disabled={trLevel <= 1}
                    aria-label="Decrease translation font size"
                  >
                    <IconMinus size={16} stroke={2} />
                  </button>
                  <output className="sd-step-value" aria-live="polite" aria-label={`Size ${trLevel} of ${TR_LEVELS}`}>
                    {trLevel}
                  </output>
                  <button
                    type="button"
                    className="sd-step"
                    onClick={() => setTrSize(trSize + TRANSLATION_FONT_STEP)}
                    disabled={trLevel >= TR_LEVELS}
                    aria-label="Increase translation font size"
                  >
                    <IconPlus size={16} stroke={2} />
                  </button>
                </div>
              </div>
            </section>

            <section className="sd-section" aria-labelledby="sd-h-audio">
              <h3 className="sd-section-title" id="sd-h-audio">Audio</h3>
              <NavRow
                label="Reciter"
                value={currentReciter?.name}
                media={photos[reciter] && (
                  <img className="sd-avatar sd-avatar--sm" src={photos[reciter]} alt="" width="24" height="24" />
                )}
                onClick={() => openSub('reciter')}
                buttonRef={reciterRowRef}
              />
              <div className="sd-field">
                <span className="sd-field-label">Translation audio</span>
                <Segmented
                  label="Translation audio language"
                  options={AUDIO_LANGUAGES}
                  value={currentLang}
                  onChange={(id) => setPreferredLanguage(id)}
                />
              </div>
            </section>

            <div className="sd-reset">
              <button type="button" className="sd-text-btn" onClick={handleReset}>
                Reset to defaults
              </button>
            </div>
          </div>

          {/* ── Sub-view (reciter / Urdu font) ──────────────── */}
          <div className="sd-view sd-view--sub" ref={subRef} inert={inSub ? undefined : ''}>
            <div className="sd-sub-head">
              <button type="button" className="sd-back" onClick={closeSub}>
                <IconChevronLeft size={20} stroke={1.75} aria-hidden="true" />
                <span>Back</span>
              </button>
              <h3 className="sd-sub-title">{subContent === 'reciter' ? 'Reciter' : 'Urdu font'}</h3>
            </div>

            {subContent === 'reciter' && (
              <div className="sd-opts" role="radiogroup" aria-label="Reciter">
                {reciters.map((r) => (
                  <OptionRow key={r.id} selected={reciter === r.id} onClick={() => changeReciter(r.id)}>
                    {photos[r.id]
                      ? <img className="sd-avatar" src={photos[r.id]} alt="" width="40" height="40" />
                      : <span className="sd-avatar" aria-hidden="true" />}
                    <span className="sd-opt-text">{r.name}</span>
                  </OptionRow>
                ))}
              </div>
            )}

            {subContent === 'urduFont' && (
              <>
                {/* Preview in the selected font only, so opening this list
                    doesn't download every font */}
                <p className="sd-preview sd-preview-ur" lang="ur" dir="rtl">{URDU_SAMPLE}</p>
                <div className="sd-opts" role="radiogroup" aria-label="Urdu font">
                  {URDU_FONTS.map((f) => (
                    <OptionRow key={f.id} selected={urduFont === f.id} onClick={() => setUrduFont(f.id)}>
                      <span className="sd-opt-text">
                        {f.name}
                        <span className="sd-opt-sub">{f.style}</span>
                      </span>
                    </OptionRow>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
