/**
 * PrayerCityPage.jsx: /prayer-times/:city
 *
 * Sections, in order:
 *  1. Heading, date, city switcher
 *  2. Hero: countdown to the next prayer, sehri, iftar, tahajjud
 *  3. The day's six times
 *  4. Timetable tabs: next 7 days, month, Ramadan (print)
 *  5. When each prayer starts and ends, with rakats
 *  6. The year: chart, extremes, about the city
 *  7. Qibla
 *  8. FAQ
 *  9. Other cities
 *
 * Times are worked out in the browser (lib/prayerCalc.js) in Pakistan time, so
 * they are right in any timezone and need no API. The backend is only asked for
 * today's Hijri date. The prerendered HTML is built on deploy, so anything that
 * depends on "today" is left blank there (IS_SSR) and filled in on load.
 */

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { IconChevronDown, IconPrinter } from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import QiblaCompass from '../components/QiblaCompass';
import PrayerFaqSection from '../components/PrayerFaqSection';
import PrayerYearChart from '../components/PrayerYearChart';
import SelectMenu from '../components/SelectMenu';
import TextTabs from '../components/TextTabs';
import { Today, dayState, longDate, useClock, wrap } from '../components/PrayerToday';
import { CITIES, CITY_MAP, calcQiblaBearing, distanceToKaaba, getCitySeo } from '../data/prayerCities';
import {
  CITY_TEXT, HIJRI_OFFSET, MONTHS, getCityFaqs, getCityYear, getMonthRows, getRamadan,
  getWeekRows, hijriDate, matchHijriOffset, weekday,
} from '../data/prayerCityContent';
import { prayerTimes, addDays, clock, duration } from '../lib/prayerCalc';
import api from '../lib/api';
import './PrayerCityPage.css';

const IS_SSR = import.meta.env.SSR;

const ASR_OPTIONS = [
  { id: 'Asr', label: 'Hanafi' },
  { id: 'AsrShafi', label: 'Shafi, Maliki, Hanbali' },
];

// Table cell: "5:32 AM", with the AM/PM small (and left out on phones)
function Time({ at }) {
  const [time, half] = clock(at).split(' ');
  return <>{time}<small> {half}</small></>;
}

// ── City menu ────────────────────────────────────────────────────
/** Opens across the page under the heading; every city is a real link. */
function CityMenu({ city, now }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const btnRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      btnRef.current?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="pt-city-menu" ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className="select-menu-btn"
        aria-expanded={open}
        aria-controls="pt-city-menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="select-menu-label">City</span>
        <span className="select-menu-value">{city.name}</span>
        <IconChevronDown size={15} stroke={2} aria-hidden="true" className="select-menu-chevron" />
      </button>

      <nav id="pt-city-menu" className={`pt-city-menu__panel${open ? ' is-open' : ''}`} aria-label="Prayer times by city">
        <ul>
          {CITIES.map((c) => {
            const { next, to } = dayState((date) => prayerTimes(c, date), now);
            return (
              <li key={c.slug}>
                <Link
                  to={`/prayer-times/${c.slug}`}
                  aria-current={c.slug === city.slug ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                >
                  <strong>{c.name}</strong>
                  <span>{IS_SSR ? 'Prayer times' : `${next} ${wrap(to)}`}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

// ── Timetable tabs ───────────────────────────────────────────────
const isSameDay = (a, b) => a.y === b.y && a.m === b.m && a.d === b.d;

function TimesTable({ caption, rows, asrKey, today, hijri, blank }) {
  const cell = (minutes) => (blank ? '--' : <Time at={minutes} />);
  return (
    <table className="pt-city-table">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {['Date', 'Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map((h) => <th key={h} scope="col">{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ date, times }, i) => {
          const isToday = !IS_SSR && isSameDay(date, today);
          const h = hijri === null ? null : hijriDate(date, hijri);
          return (
            <tr key={i} className={isToday ? 'is-today' : undefined} aria-current={isToday ? 'date' : undefined}>
              <th scope="row">
                {blank ? '--' : `${weekday(date)} ${date.d}`}
                {h && !blank && <span>{h.day} {h.monthName}</span>}
              </th>
              <td>{cell(times.Fajr)}</td>
              <td>{cell(times.Sunrise)}</td>
              <td>{cell(times.Dhuhr)}</td>
              <td>{cell(times[asrKey])}</td>
              <td>{cell(times.Maghrib)}</td>
              <td>{cell(times.Isha)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function RamadanTable({ city, ramadan, today }) {
  return (
    <table className="pt-city-table is-ramadan">
      <caption className="sr-only">Sehri and iftar times in {city.name}, Ramadan {ramadan.start.y}</caption>
      <thead>
        <tr>{['Roza', 'Date', 'Sehri ends', 'Iftar', 'Fast'].map((h) => <th key={h} scope="col">{h}</th>)}</tr>
      </thead>
      <tbody>
        {ramadan.rows.map(({ roza, date, times }) => {
          const isToday = !IS_SSR && isSameDay(date, today);
          return (
            <tr key={roza} className={isToday ? 'is-today' : undefined}>
              <th scope="row">{roza}</th>
              <td>{weekday(date)} {date.d} {MONTHS[date.m - 1].slice(0, 3)}</td>
              <td><Time at={times.Fajr} /></td>
              <td><Time at={times.Maghrib} /></td>
              <td>{duration(times.Maghrib - times.Fajr)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// memo: the page re-renders every second for the countdown; the sections below
// only change when the date does.
const Timetable = memo(function Timetable({ city, y, m, d, hijri }) {
  const today = { y, m, d };
  const [tab, setTab] = useState('week');
  const [offset, setOffset] = useState('0');
  const [asrKey, setAsrKey] = useState('Asr');

  const months = Array.from({ length: 12 }, (_, i) => {
    const index = m - 1 + i;
    const year = y + Math.floor(index / 12);
    return { id: String(i), y: year, m: (index % 12) + 1, label: `${MONTHS[index % 12]} ${year}` };
  });
  const month = months[Number(offset)];
  const ramadan = getRamadan(city, today);

  const tabs = [
    { id: 'week', label: '7 days' },
    { id: 'month', label: 'Month' },
    ...(ramadan ? [{ id: 'ramadan', label: `Ramadan ${ramadan.start.y}` }] : []),
  ];

  const panel = (id) => ({
    id: `pt-panel-${id}`, role: 'tabpanel', 'aria-labelledby': `pt-tab-${id}`, hidden: tab !== id,
  });

  return (
    <section className="pt-city-section pt-city-timetable">
      <h2 className="no-print">{city.name} prayer timetable</h2>
      <div className="pt-city-controls no-print">
        <TextTabs tabs={tabs} value={tab} onChange={setTab} label="Timetable" />
        {tab === 'month' && <SelectMenu id="pt-month" options={months} value={offset} onChange={setOffset} />}
        {tab !== 'ramadan' && <SelectMenu id="pt-asr" label="Asr" options={ASR_OPTIONS} value={asrKey} onChange={setAsrKey} />}
        <button type="button" className="btn btn-secondary pt-city-print" onClick={() => window.print()}>
          <IconPrinter size={17} stroke={1.8} aria-hidden="true" />
          Print
        </button>
      </div>

      <div {...panel('week')}>
        <h3 className="pt-city-print-title">{city.name} namaz times for the next 7 days</h3>
        <div className="pt-city-panel">
          <TimesTable
            caption={`Prayer times in ${city.name} for the next 7 days`}
            rows={getWeekRows(city, today)}
            asrKey={asrKey}
            today={today}
            hijri={hijri}
            blank={IS_SSR}
          />
        </div>
      </div>

      <div {...panel('month')}>
        <h3 className="pt-city-print-title">{city.name} namaz times for {month.label}</h3>
        <div className="pt-city-panel">
          {/* Later Hijri months wait for the moon, so only this month shows them */}
          <TimesTable
            caption={`Prayer times in ${city.name}, ${month.label}`}
            rows={getMonthRows(city, month.y, month.m)}
            asrKey={asrKey}
            today={today}
            hijri={offset === '0' ? hijri : null}
          />
        </div>
      </div>

      {ramadan && (
        <div {...panel('ramadan')}>
          <h3 className="pt-city-print-title">{city.name} sehri and iftar times, Ramadan {ramadan.start.y}</h3>
          <div className="pt-city-panel">
            <RamadanTable city={city} ramadan={ramadan} today={today} />
          </div>
        </div>
      )}

      {tab === 'ramadan' && (
        <p className="pt-city-small">
          Expected to start around {ramadan.startLabel} {ramadan.start.y}. The moon decides the first fast and the last.
        </p>
      )}
    </section>
  );
});

// ── Start, end and rakats ────────────────────────────────────────
// Rakats as commonly prayed in the Hanafi school, in order. "Optional" marks
// sunnah ghair muakkadah (Darul Uloom Deoband, fatwa 671/671=M/1430).
const GUIDE = [
  { key: 'Fajr', end: 'Sunrise', rakats: '2 sunnah, 2 fard' },
  { key: 'Dhuhr', end: 'Asr', rakats: '4 sunnah, 4 fard, 2 sunnah, 2 nafl' },
  { key: 'Asr', end: 'Maghrib', rakats: '4 sunnah (optional), 4 fard' },
  { key: 'Maghrib', end: 'Isha', rakats: '3 fard, 2 sunnah, 2 nafl' },
  { key: 'Isha', end: 'Fajr', rakats: '4 sunnah (optional), 4 fard, 2 sunnah, 2 nafl, 3 witr, 2 nafl' },
];
const total = (rakats) => rakats.match(/\d+/g).reduce((sum, n) => sum + Number(n), 0);

const Guide = memo(function Guide({ city, y, m, d }) {
  const today = prayerTimes(city, { y, m, d });
  const { Fajr: fajrTomorrow } = prayerTimes(city, addDays({ y, m, d }, 1));
  const show = (minutes) => (IS_SSR ? '--:--' : clock(minutes));
  return (
    <section className="pt-city-section no-print">
      <h2>When each prayer starts and ends</h2>
      <ul className="pt-city-guide">
        {GUIDE.map(({ key, end, rakats }) => (
          <li key={key} className="pt-city-panel">
            <h3>{key}</h3>
            <dl>
              <div><dt>Starts</dt><dd>{show(today[key])}</dd></div>
              <div><dt>Ends</dt><dd>{show(key === 'Isha' ? fajrTomorrow : today[end])}</dd></div>
            </dl>
            {/* No-break spaces keep "2 sunnah" together when the line wraps */}
            <p><strong>{total(rakats)} rakats</strong>{rakats.replace(/(\d) /g, '$1\u00a0')}</p>
          </li>
        ))}
      </ul>
      <p className="pt-city-small">
        Rakats are given for the Hanafi school. On Friday, Jummah takes the place of Dhuhr in the mosque.
      </p>
    </section>
  );
});

// ── Year ─────────────────────────────────────────────────────────
const YearSection = memo(function YearSection({ city, y, m, d }) {
  const year = useMemo(() => getCityYear(city, y), [city, y]);
  const month = (date) => MONTHS[date.m - 1];
  const span = ({ min, max }, show) => [show(min), show(max)];
  const facts = [
    ['Fajr', ...span(year.fajr, clock), month(year.fajr.minDate), month(year.fajr.maxDate)],
    ['Maghrib', ...span(year.maghrib, clock), month(year.maghrib.minDate), month(year.maghrib.maxDate)],
    ['Length of fast', ...span(year.fast, duration), month(year.fast.minDate), month(year.fast.maxDate)],
  ];

  return (
    <section className="pt-city-section no-print">
      <h2>How prayer times change in {city.name}</h2>
      <div className="pt-city-panel pt-city-year">
        <div className="pt-city-chart">
          <PrayerYearChart city={city} today={{ y, m, d }} live={!IS_SSR} />
        </div>
        <dl className="pt-city-facts">
          {facts.map(([label, min, max, minMonth, maxMonth]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{min} <span>in {minMonth}</span></dd>
              <dd>{max} <span>in {maxMonth}</span></dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="pt-city-text pt-city-about">
        {CITY_TEXT[city.slug].about.map((p) => <p key={p}>{p}</p>)}
      </div>
    </section>
  );
});

// ── Qibla ────────────────────────────────────────────────────────
const QiblaSection = memo(function QiblaSection({ city }) {
  const bearing = Math.round(calcQiblaBearing(city.lat, city.lng));
  return (
    <section className="pt-city-section no-print">
      <h2>Qibla direction from {city.name}</h2>
      <div className="pt-city-panel pt-city-qibla">
        <QiblaCompass lat={city.lat} lng={city.lng} size={190} />
        <div className="pt-city-text">
          <p className="pt-city-qibla__degree">{bearing}° from north</p>
          <p>
            Measured clockwise, so it is west, turned {270 - bearing}° towards the south.
            Makkah is about {distanceToKaaba(city).toLocaleString('en-US')} km from {city.name} in a straight line.
          </p>
          <p>
            No compass? Around 20 March and 23 September the sun sets almost exactly in the west.
            Face the sunset on those days, turn {270 - bearing}° to your left, and note a landmark you can use all year.
          </p>
        </div>
      </div>
    </section>
  );
});

// ── Other cities ─────────────────────────────────────────────────
function maghribGap(minutes, name) {
  if (minutes === 0) return `Same as ${name}`;
  return `${Math.abs(minutes)} min ${minutes > 0 ? 'later' : 'earlier'}`;
}

const OtherCities = memo(function OtherCities({ city, y, m, d }) {
  const here = prayerTimes(city, { y, m, d }).Maghrib;
  return (
    <section className="pt-city-section no-print">
      <h2>Prayer times in other cities</h2>
      <p className="pt-city-text">Today's Maghrib in each city, compared with {city.name}.</p>
      <ul className="pt-city-others">
        {CITIES.filter((c) => c.slug !== city.slug).map((c) => {
          const there = prayerTimes(c, { y, m, d }).Maghrib;
          return (
            <li key={c.slug}>
              <Link to={`/prayer-times/${c.slug}`} className="pt-city-panel">
                <span className="pt-city-others__name">{c.name}</span>
                <strong>{IS_SSR ? '--:--' : clock(there)}</strong>
                <span>{IS_SSR ? 'Maghrib' : maghribGap(there - here, city.name)}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <Link to="/prayer-times" className="pt-city-panel">
            <span className="pt-city-others__name">Your location</span>
            <span>See prayer times where you are</span>
          </Link>
        </li>
      </ul>
    </section>
  );
});

// ── Page ─────────────────────────────────────────────────────────
function CityPage({ city }) {
  const { name } = city;
  const now = useClock();
  const { y, m, d } = now;

  // Asked again when the date changes in Pakistan
  const [hijri, setHijri] = useState(HIJRI_OFFSET);
  useEffect(() => {
    let cancelled = false;
    api.get('/api/prayer-times/hijri-date')
      .then(({ data }) => { if (!cancelled) setHijri(matchHijriOffset({ y, m, d }, data)); })
      .catch(() => { /* keep the usual offset */ });
    return () => { cancelled = true; };
  }, [y, m, d]);
  const hijriToday = hijriDate(now, hijri);

  const faqs = useMemo(() => getCityFaqs(city, { y, m, d }, !IS_SSR), [city, y, m, d]);

  const url = `https://alquranhub.org/prayer-times/${city.slug}`;
  const { title, description, keywords } = getCitySeo(city);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url,
    inLanguage: 'en',
    about: {
      '@type': 'City',
      name,
      containedInPlace: { '@type': 'Country', name: city.country },
      geo: { '@type': 'GeoCoordinates', latitude: city.lat, longitude: city.lng },
    },
    isPartOf: { '@type': 'WebSite', url: 'https://alquranhub.org' },
  };

  return (
    <div className="pt-city page-enter">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta name="keywords" content={keywords} />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:url" content={url} />
        <script type="application/ld+json" id="webpage-schema">{JSON.stringify(schema)}</script>
      </Helmet>

      <div className="container">
        <div className="no-print">
          <Breadcrumb
            crumbs={[
              { label: 'Home', href: '/' },
              { label: 'Prayer Times', href: '/prayer-times' },
              { label: name },
            ]}
          />
        </div>

        <header className="pt-city-header no-print">
          <div>
            <h1>{name} <span className="text-gold">Prayer Times</span> Today, Namaz Timing</h1>
            <p className="pt-city-date">
              {IS_SSR ? '\u00a0' : longDate(now)}
              {!IS_SSR && <span>{hijriToday.day} {hijriToday.monthName} {hijriToday.year}</span>}
            </p>
          </div>
          <CityMenu city={city} now={now} />
        </header>

        <div className="no-print"><Today name={name} timesFor={(date) => prayerTimes(city, date)} now={now} /></div>
        <Timetable city={city} y={y} m={m} d={d} hijri={hijri} />
        <Guide city={city} y={y} m={m} d={d} />
        <YearSection city={city} y={y} m={m} d={d} />
        <QiblaSection city={city} />
        <section className="pt-city-section no-print">
          <PrayerFaqSection items={faqs} title={`Questions about namaz times in ${name}`} />
        </section>
        <OtherCities city={city} y={y} m={m} d={d} />
      </div>
    </div>
  );
}

export default function PrayerCityPage() {
  const { city: slug } = useParams();
  const city = CITY_MAP.get(slug?.toLowerCase());
  if (!city) return <Navigate to="/prayer-times" replace />;
  // key: moving to another city starts the page fresh (month, dropdowns)
  return <CityPage key={city.slug} city={city} />;
}
