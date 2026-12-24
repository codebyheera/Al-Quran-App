/**
 * PlaceSearch.jsx: find a city by typing, or use the device's location.
 * Towns in Pakistan show at once; the rest of the world a moment later.
 *
 *   onPick   called with { name, lat, lng, country, region?, slug? }
 *   message  { text, tone } from the page, shown under the bar when the search
 *            itself has nothing to say; tone is '', 'busy', 'done' or 'error'
 */

import { useEffect, useRef, useState } from 'react';
import {
  IconAlertCircle, IconCircleCheck, IconCurrentLocation, IconLoader2, IconSearch, IconX,
} from '@tabler/icons-react';
import { searchPlaces } from '../data/pakistanPlaces';
import { searchWorld } from '../lib/worldPlaces';
import { fromGps, fromIp } from '../hooks/useAutoLocation';

const TONE_ICONS = { busy: IconLoader2, done: IconCircleCheck, error: IconAlertCircle };
const RECENT_KEY = 'prayerRecent';
const samePlace = (a, b) => a.name === b.name && a.country === b.country && Math.abs(a.lat - b.lat) < 0.1;

function readRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(list) ? list.filter((p) => p?.name && Number.isFinite(p.lat) && Number.isFinite(p.lng)) : [];
  } catch {
    return [];
  }
}

/** Places outside Pakistan for what was typed, asked once typing pauses. */
function useWorld(query) {
  const q = query.trim();
  const [found, setFound] = useState({ q: '', places: [] });
  useEffect(() => {
    if (q.length < 3) return undefined;
    const request = new AbortController();
    const tooLong = setTimeout(() => {
      setFound({ q, places: [], failed: true });
      request.abort();
    }, 12000);
    const id = setTimeout(() => {
      searchWorld(q, request.signal)
        .then((places) => setFound({ q, places }))
        .finally(() => clearTimeout(tooLong))
        .catch(() => { if (!request.signal.aborted) setFound({ q, places: [], failed: true }); });
    }, 300);
    return () => { clearTimeout(id); clearTimeout(tooLong); request.abort(); };
  }, [q]);

  if (q.length < 3) return { places: [], busy: false };
  // While the next answer is on its way, keep what still fits
  const places = found.places.filter((p) => found.q === q || p.name.toLowerCase().startsWith(q.toLowerCase()));
  return { places, busy: found.q !== q, failed: found.q === q && found.failed };
}

export default function PlaceSearch({ onPick, message }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1); // -1: nothing chosen until they type or move
  const [status, setStatus] = useState(''); // '' | 'locating' | 'estimated' | 'failed'
  const [recent, setRecent] = useState(readRecent);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const enterWaits = useRef(false); // Enter was pressed before the results came
  const world = useWorld(query);

  const typed = Boolean(query.trim());
  const local = searchPlaces(query);
  const groups = typed
    ? [{ places: [...local.slice(0, world.places.length ? 5 : 10), ...world.places].slice(0, 10) }]
    : [{ title: 'Recent', places: recent }, { title: 'Main cities', places: local }];
  const results = groups.flatMap((g) => g.places);
  const isOpen = open && results.length > 0;

  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  // Keep the chosen result in view when moving with the arrow keys
  useEffect(() => {
    if (isOpen && active >= 0) document.getElementById(`pt-search-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, active]);

  function pick(place) {
    onPick(place);
    setQuery('');
    setOpen(false);
    setStatus('');
    inputRef.current?.blur(); // puts the phone keyboard away
    if (place.name === 'Your Location') return;
    const list = [place, ...recent.filter((p) => !samePlace(p, place))].slice(0, 5);
    setRecent(list);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch { /* private mode */ }
  }

  useEffect(() => {
    if (!enterWaits.current || world.busy) return;
    enterWaits.current = false;
    if (open && results[0]) pick(results[0]);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  function onKeyDown(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) { setOpen(true); return; }
      if (results.length) {
        const last = results.length - 1;
        setActive((i) => (e.key === 'ArrowDown' ? (i >= last ? 0 : i + 1) : (i <= 0 ? last : i - 1)));
      }
    } else if (e.key === 'Enter' && isOpen && results[active]) {
      e.preventDefault();
      pick(results[active]);
    } else if (e.key === 'Enter' && open && world.busy) {
      enterWaits.current = true;
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false);
    }
  }

  function type(text) {
    enterWaits.current = false;
    setQuery(text);
    setActive(text.trim() ? 0 : -1);
    setOpen(true);
    setStatus('');
  }

  async function locate() {
    setOpen(false);
    setStatus('locating');
    const show = ({ lat, lng, city, country }) => pick({ name: city, lat, lng, country });
    try {
      show(await fromGps(15000));
    } catch {
      // Blocked, or the device can't tell (common on computers)
      try {
        show(await fromIp());
        setStatus('estimated');
      } catch {
        setStatus('failed');
      }
    }
  }

  let note = message;
  if (open && typed && !results.length) {
    if (world.busy) note = { text: `Searching for ${query.trim()}`, tone: 'busy' };
    else if (world.failed) note = { text: 'Could not search outside Pakistan. Check your internet connection.', tone: 'error' };
    else note = { text: `No city found for ${query.trim()}. Check the spelling, or try the nearest bigger city.`, tone: 'error' };
  } else if (status === 'locating') {
    note = { text: 'Finding your location', tone: 'busy' };
  } else if (status === 'failed') {
    note = { text: 'We could not get your location. Allow it in your browser, or search your city.', tone: 'error' };
  } else if (status === 'estimated' && message.tone === 'done') {
    note = { text: `${message.text} This is an estimate from your internet connection, so search if it is not your city.`, tone: 'done' };
  }
  const NoteIcon = TONE_ICONS[note.tone];

  let index = -1;
  return (
    <div className="pt-search">
      <div className="pt-search__bar" ref={rootRef}>
        <div className="pt-search__box">
          {open && world.busy
            ? <IconLoader2 size={20} stroke={1.8} aria-hidden="true" className="pt-search__spin" />
            : <IconSearch size={20} stroke={1.8} aria-hidden="true" />}
          <input
            ref={inputRef}
            type="text"
            placeholder="Search any city or town"
            aria-label="Search any city or town"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls="pt-search-list"
            aria-activedescendant={isOpen && results[active] ? `pt-search-${active}` : undefined}
            autoComplete="off"
            spellCheck="false"
            value={query}
            onChange={(e) => type(e.target.value)}
            onFocus={() => { setActive(typed ? 0 : -1); setOpen(true); }}
            onClick={() => setOpen(true)}
            onKeyDown={onKeyDown}
          />
          {query && (
            <button
              type="button"
              className="pt-search__clear"
              aria-label="Clear search"
              onClick={() => { type(''); inputRef.current?.focus(); }}
            >
              <IconX size={18} stroke={1.8} aria-hidden="true" />
            </button>
          )}
        </div>
        <button type="button" className="pt-search__locate" onClick={locate} disabled={status === 'locating'}>
          <IconCurrentLocation size={18} stroke={1.8} aria-hidden="true" />
          Use my location
        </button>

        <div className="pt-search__panel" hidden={!isOpen}>
          <ul id="pt-search-list" role="listbox" aria-label="Places">
            {groups.filter((g) => g.places.length).map(({ title, places }) => [
              title && recent.length > 0 && <li key={title} role="presentation" className="pt-search__title">{title}</li>,
              ...places.map((place) => {
                index += 1;
                const i = index;
                return (
                  <li
                    key={`${title}-${place.name}-${place.lat}-${place.lng}`}
                    id={`pt-search-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onPointerEnter={() => setActive(i)}
                    onClick={() => pick(place)}
                  >
                    <strong>{place.name}</strong>
                    <span>{place.region}</span>
                  </li>
                );
              }),
            ])}
          </ul>
        </div>
      </div>
      <p className="pt-search__status" role="status">
        {NoteIcon && (
          <NoteIcon size={18} stroke={1.8} aria-hidden="true" className={note.tone === 'busy' ? 'pt-search__spin' : undefined} />
        )}
        {/* key: a new message fades in */}
        <span key={note.text}>{note.text}</span>
      </p>
    </div>
  );
}
