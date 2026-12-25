/**
 * PrayerTimesHub.jsx: /prayer-times
 *
 * Sections, in order:
 *  1. Heading, date, city search
 *  2. Today's times for the visitor's place (countdown card and six times)
 *  3. Start and end of each prayer in the ten cities
 *  4. Qibla
 *  5. FAQ
 *
 * Times in Pakistan are worked out in the browser (lib/prayerCalc.js), so they
 * show at once and match the city pages. Abroad they come from Aladhan; the
 * place before stays on screen until they arrive. The prerendered HTML has no times in it,
 * because it is only rebuilt on deploy (IS_SSR).
 */

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Breadcrumb from '../components/Breadcrumb';
import PlaceSearch from '../components/PlaceSearch';
import PrayerFaqSection from '../components/PrayerFaqSection';
import QiblaCompass from '../components/QiblaCompass';
import TextTabs from '../components/TextTabs';
import { PRAYERS, Today, dayState, longDate, useClock, wrap } from '../components/PrayerToday';
import { CITIES, calcQiblaBearing, distanceToKaaba } from '../data/prayerCities';
import { findPlace } from '../data/pakistanPlaces';
import { HIJRI_OFFSET, getHubFaqs, hijriDate, matchHijriOffset } from '../data/prayerCityContent';
import { pageSeo } from '../data/pageSeo';
import { useAutoLocation } from '../hooks/useAutoLocation';
import { addDays, clock, pakistanNow, prayerTimes } from '../lib/prayerCalc';
import { NoSunError, dayKey, loadAbroad } from '../lib/prayerAbroad';
import api from '../lib/api';
import './PrayerCityPage.css';
import './PrayerTimesHub.css';

const IS_SSR = import.meta.env.SSR;
const PAGE_URL = 'https://alquranhub.org/prayer-times';
const LAHORE = findPlace('Lahore');

// ── The place on screen ──────────────────────────────────────────
const SAVED_KEY = 'prayerPlace';

function readSaved() {
  try {
    const p = JSON.parse(localStorage.getItem(SAVED_KEY));
    return p?.name && Number.isFinite(p.lat) && Number.isFinite(p.lng) ? p : null;
  } catch {
    return null;
  }
}

/** The place picked by the visitor, else the detected one, else Lahore. */
function usePlace() {
  const [picked, setPicked] = useState(readSaved);
  const { coords, city, country } = useAutoLocation();

  const wanted = useMemo(() => {
    if (picked) return picked;
    if (coords.isFallback) return LAHORE;
    // Detected from the internet connection: use the town's own coordinates, so
    // the times are the same as when it is picked in the search
    return (country === 'PK' && findPlace(city)) || { name: city, lat: coords.lat, lng: coords.lng, country };
  }, [picked, coords, city, country]);

  const isAbroad = wanted.country !== 'PK';
  const [abroad, setAbroad] = useState(null); // { place, read, days }
  const [failed, setFailed] = useState(null); // { place, noSun }
  useClock(); // ticks every second

  const loaded = isAbroad && abroad?.place === wanted;
  // Loaded a week ahead; asked again when it runs out on a page left open
  const isFresh = loaded && Boolean(abroad.days[dayKey(addDays(abroad.read(), 2))]);
  useEffect(() => {
    if (!isAbroad || isFresh) return undefined;
    let cancelled = false;
    setFailed(null);
    loadAbroad(wanted)
      .then((data) => { if (!cancelled) setAbroad({ place: wanted, ...data }); })
      .catch((err) => { if (!cancelled) setFailed({ place: wanted, noSun: err instanceof NoSunError }); });
    return () => { cancelled = true; };
  }, [wanted, isAbroad, isFresh]);

  const pick = useCallback((place) => {
    setPicked({ ...place });
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(place)); } catch { /* private mode */ }
  }, []);

  // What is on screen: the wanted place once its times are there, until then
  // the one before it
  const shownRef = useRef({ place: LAHORE });
  if (!isAbroad) shownRef.current = { place: wanted };
  else if (loaded) shownRef.current = abroad;
  let shown = shownRef.current;
  if (shown.days && !shown.days[dayKey(addDays(shown.read(), 1))]) shown = { place: LAHORE };

  const { place } = shown;
  return {
    place,
    pick,
    now: (shown.read || pakistanNow)(),
    timesFor: shown.days ? (date) => shown.days[dayKey(date)] : (date) => prayerTimes(place, date),
    isPicked: Boolean(picked) && place === wanted,
    wanted,
    failed: failed?.place === wanted ? failed : null,
  };
}

// ── Every city, one prayer at a time ─────────────────────────────
const TABS = PRAYERS.map((id) => ({ id, label: id }));
const ENDS = { Fajr: 'Sunrise', Dhuhr: 'Asr', Asr: 'Maghrib', Maghrib: 'Isha' };

const ByCity = memo(function ByCity({ y, m, d }) {
  const today = { y, m, d };
  const [prayer, setPrayer] = useState(() =>
    (IS_SSR ? 'Maghrib' : dayState((date) => prayerTimes(LAHORE, date), pakistanNow()).next));

  return (
    <section className="pt-city-section">
      <h2>Namaz time in Pakistan by city</h2>
      <div className="pt-city-controls">
        <TextTabs tabs={TABS} value={prayer} onChange={setPrayer} label="Prayer" panelId="pt-hub-cities" />
      </div>
      <div id="pt-hub-cities" role="tabpanel" aria-labelledby={`pt-tab-${prayer}`}>
        <ul className="pt-city-others list-cards">
          {CITIES.map((city) => {
            const times = prayerTimes(city, today);
            const end = prayer === 'Isha' ? prayerTimes(city, addDays(today, 1)).Fajr : times[ENDS[prayer]];
            return (
              <li key={city.slug}>
                <Link to={`/prayer-times/${city.slug}`} className="star-card">
                  <span className="pt-city-others__name">{city.name}</span>
                  <strong>{IS_SSR ? '--:--' : clock(times[prayer])}</strong>
                  <span>{IS_SSR ? 'Prayer times' : `Ends ${clock(end)}`}</span>
                  {prayer === 'Asr' && !IS_SSR && <span>Shafi {clock(times.AsrShafi)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="pt-city-small">
        Open a city for its 7 day, monthly and Ramadan timetable.
      </p>
    </section>
  );
});

// ── Qibla ────────────────────────────────────────────────────────
const Qibla = memo(function Qibla({ place }) {
  const { name, lat, lng } = place;
  const from = name === 'Your Location' ? 'your location' : name;
  return (
    <section className="pt-city-section">
      <h2>Qibla direction from {from}</h2>
      <div className="panel-card pt-city-qibla">
        <QiblaCompass lat={lat} lng={lng} size={190} />
        <div className="pt-city-text">
          <p className="pt-city-qibla__degree">{Math.round(calcQiblaBearing(lat, lng))}° from north</p>
          <p>
            Measured clockwise from true north. Makkah is about{' '}
            {distanceToKaaba(place).toLocaleString('en-US')} km from {from} in a straight line.
          </p>
          <p>
            On a phone, tap Enable Compass, hold it flat and turn until the needle points to the Kaaba.
            Keep away from metal and magnets, which throw a compass off.
          </p>
        </div>
      </div>
    </section>
  );
});

// ── Page ─────────────────────────────────────────────────────────
export default function PrayerTimesHub() {
  const { place, pick, now, timesFor, isPicked, wanted, failed } = usePlace();
  const [hasPicked, setHasPicked] = useState(false); // on this visit
  const onPick = useCallback((p) => { setHasPicked(true); pick(p); }, [pick]);
  const inPakistan = place.country === 'PK';
  const { y, m, d } = pakistanNow();

  const [hijri, setHijri] = useState(HIJRI_OFFSET);
  useEffect(() => {
    let cancelled = false;
    api.get('/api/prayer-times/hijri-date')
      .then(({ data }) => { if (!cancelled) setHijri(matchHijriOffset({ y, m, d }, data)); })
      .catch(() => { /* keep the usual offset */ });
    return () => { cancelled = true; };
  }, [y, m, d]);
  const hijriToday = hijriDate(now, hijri);

  const faqs = useMemo(() => getHubFaqs({ y, m, d }, !IS_SSR), [y, m, d]);
  const { title, description, keywords } = pageSeo.prayerTimesHub;
  const placeName = place.name === 'Your Location' ? 'your location' : place.name;

  // What the search says under its bar
  const isLoading = hasPicked && wanted !== place && !failed;
  let message = { text: 'Search any city in Pakistan or around the world.', tone: '' };
  if (isLoading) {
    message = { text: `Getting prayer times for ${wanted.name}`, tone: 'busy' };
  } else if (hasPicked && failed) {
    message = {
      text: failed.noSun
        ? `The sun does not rise or set in ${wanted.name} at this time of year, so follow the timetable of your local mosque. Still showing ${place.name}.`
        : `Could not get prayer times for ${wanted.name}. Still showing ${place.name}. Please try again.`,
      tone: 'error',
    };
  } else if (hasPicked) {
    const { next, to } = dayState(timesFor, now);
    message = { text: `Updated for ${placeName}. Next is ${next} at ${wrap(to)}.`, tone: 'done' };
  }

  const citySlug = place.slug || (inPakistan && findPlace(place.name)?.slug);

  return (
    <div className="pt-city page-enter">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={PAGE_URL} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={PAGE_URL} />
        <meta name="keywords" content={keywords} />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:url" content={PAGE_URL} />
        <script type="application/ld+json" id="hub-webpage-schema">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: title,
          description,
          url: PAGE_URL,
          inLanguage: 'en',
          isPartOf: { '@type': 'WebSite', url: 'https://alquranhub.org' },
        })}</script>
      </Helmet>

      <div className="container">
        <Breadcrumb crumbs={[{ label: 'Home', href: '/' }, { label: 'Prayer Times' }]} />

        <header className="pt-hub-header">
          <h1><span className="text-gold">Prayer Times</span> Today, Namaz Timing Worldwide</h1>
          <p className="pt-city-date">
            {IS_SSR ? '\u00a0' : longDate(now)}
            {!IS_SSR && inPakistan && <span>{hijriToday.day} {hijriToday.monthName} {hijriToday.year}</span>}
          </p>
          <PlaceSearch onPick={onPick} message={message} />
        </header>

        {/* key: a new place fades in */}
        <section
          key={`${place.name} ${place.lat}`}
          className={`pt-hub-now${hasPicked ? ' is-new' : ''}${isLoading ? ' is-loading' : ''}`}
          aria-busy={isLoading}
        >
          <h2 className="pt-hub-place">Namaz timing in {placeName}</h2>
          <Today name={placeName} timesFor={timesFor} now={now} />
          <p className="pt-city-small">
            {citySlug
              ? <Link to={`/prayer-times/${citySlug}`}>See the full {place.name} timetable</Link>
              : 'Prayer start times. Jamaat times are set by each mosque.'}
            {!IS_SSR && !isPicked && <span className="pt-hub-guess">Not your city? Search for it above.</span>}
          </p>
        </section>

        <ByCity y={y} m={m} d={d} />
        <Qibla place={place} />
        <section className="pt-city-section">
          <PrayerFaqSection items={faqs} title="Questions about prayer times" />
          <p className="pt-city-small">
            Finished praying? <Link to="/surah">Read the Quran</Link> or open the <Link to="/tasbih">tasbih counter</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
