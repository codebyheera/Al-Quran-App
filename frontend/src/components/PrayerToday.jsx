/**
 * PrayerToday.jsx: countdown card and the day's six times, shared by
 * /prayer-times and /prayer-times/<city>. Styles are in PrayerCityPage.css.
 */

import { useEffect, useState } from 'react';
import { IconHaze, IconMoon, IconSunHigh, IconSunLow, IconSunrise, IconSunset } from '@tabler/icons-react';
import { addDays, clock, pakistanNow } from '../lib/prayerCalc';

const IS_SSR = import.meta.env.SSR;

export const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

const DAY = [
  { key: 'Fajr', Icon: IconHaze },
  { key: 'Sunrise', Icon: IconSunrise },
  { key: 'Dhuhr', Icon: IconSunHigh },
  { key: 'Asr', Icon: IconSunLow },
  { key: 'Maghrib', Icon: IconSunset },
  { key: 'Isha', Icon: IconMoon },
];

export const longDate = ({ y, m, d }) =>
  new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

/** Date and clock from `read` (Pakistan's by default), ticking every second. */
export function useClock(read = pakistanNow) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return read();
}

/**
 * Where we are in the day. `from` and `to` are minutes from today's midnight
 * and can fall on the day before or after.
 * `timesFor(date)` gives a date's times. In far northern summers Isha can come
 * after midnight; it is then counted past 1440 on its own day.
 */
export function dayState(timesFor, now) {
  const today = timesFor(now);
  const before = timesFor(addDays(now, -1));
  const after = timesFor(addDays(now, 1));
  const passed = (key) => today[key] * 60 <= now.seconds;
  const lastPassed = DAY.map((p) => p.key).filter(passed).pop();

  const lateIsha = before.Isha - 1440;
  const beforeLateIsha = !lastPassed && lateIsha * 60 > now.seconds;

  const current = beforeLateIsha ? 'Maghrib' : lastPassed || 'Isha';
  let from = lastPassed ? today[lastPassed] : lateIsha;
  if (beforeLateIsha) from = before.Maghrib - 1440;
  const nextKey = PRAYERS.find((key) => !passed(key));
  const next = beforeLateIsha ? 'Isha' : nextKey || 'Fajr';
  let to = nextKey ? today[nextKey] : after.Fajr + 1440;
  if (beforeLateIsha) to = lateIsha;

  // Last third of tonight; before Fajr, "tonight" began yesterday
  const night = passed('Fajr')
    ? { start: today.Maghrib, end: after.Fajr + 1440 }
    : { start: before.Maghrib - 1440, end: today.Fajr };
  const tahajjud = (Math.round(night.end - (night.end - night.start) / 3) + 1440) % 1440;

  // During Fajr what matters is sunrise, when its time runs out
  const inFajr = current === 'Fajr';
  const end = inFajr ? today.Sunrise : to;
  const endName = inFajr ? 'Sunrise' : next;
  const label = inFajr ? 'Fajr time ends in' : `${next} in`;
  const left = end * 60 - now.seconds;
  const done = 1 - left / ((end - from) * 60);
  return { today, current, from, next, to, end, endName, label, left, done, tahajjud };
}

const two = (n) => String(n).padStart(2, '0');
const countdown = (s) => `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
// For minutes that may fall on the day before or after
export const wrap = (minutes) => clock((minutes + 1440) % 1440);

// ── Hero and today's times ───────────────────────────────────────
export function Today({ name, timesFor, now }) {
  const { today, current, from, next, to, end, endName, label, left, done, tahajjud } = dayState(timesFor, now);
  const show = (text) => (IS_SSR ? '--:--' : text);

  return (
    <>
      <section className="panel-card pt-city-hero" aria-label="Next prayer">
        <div className="pt-city-hero__main">
          <p className="pt-city-hero__label">{IS_SSR ? 'Next prayer in' : label}</p>
          <p className="pt-city-hero__count" role="timer">{IS_SSR ? '--:--:--' : countdown(left)}</p>
          <div className="pt-city-hero__bar" aria-hidden="true">
            <span style={{ width: IS_SSR ? 0 : `${(done * 100).toFixed(1)}%` }} />
          </div>
          <p className="pt-city-hero__ends">
            <span>{IS_SSR ? '\u00a0' : `${current} ${wrap(from)}`}</span>
            <span>{IS_SSR ? '' : `${endName} ${wrap(end)}`}</span>
          </p>
        </div>
        <dl className="pt-city-hero__side">
          <div><dt>Sehri ends</dt><dd>{show(clock(today.Fajr))}</dd></div>
          <div><dt>Iftar</dt><dd>{show(clock(today.Maghrib))}</dd></div>
          <div><dt>Last third of night</dt><dd>{show(clock(tahajjud))}</dd></div>
        </dl>
      </section>

      <ul className="pt-city-day" aria-label={`Prayer times in ${name} today`}>
        {DAY.map(({ key, Icon }) => {
          const isNext = !IS_SSR && next === key && to < 1440;
          const isPast = !IS_SSR && !isNext && key !== current && today[key] * 60 <= now.seconds;
          return (
            <li key={key} className={isNext ? 'is-next' : isPast ? 'is-past' : undefined}>
              <span className="star star--icon star--sm" aria-hidden="true"><Icon stroke={1.7} /></span>
              <span className="pt-city-day__name">
                {key}
                {isNext && <span className="pt-city-day__tag">Next</span>}
              </span>
              <span className="pt-city-day__time">{show(clock(today[key]))}</span>
              {key === 'Asr' && <span className="pt-city-day__note">Shafi {show(clock(today.AsrShafi))}</span>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
