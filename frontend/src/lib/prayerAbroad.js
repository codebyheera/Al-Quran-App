/**
 * lib/prayerAbroad.js: prayer times outside Pakistan, from the Aladhan API.
 *
 * No method is sent, so Aladhan uses the one of the authority nearest to the
 * place. Asr is asked for twice (Hanafi, and the earlier one). Results have the
 * same shape as lib/prayerCalc.js: minutes after midnight, local to the place.
 */

import { addDays } from './prayerCalc';

const KEYS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const two = (n) => String(n).padStart(2, '0');
export const dayKey = ({ y, m, d }) => `${y}-${two(m)}-${two(d)}`;

export class NoSunError extends Error {}

/** Date and clock in a timezone, like pakistanNow(). */
export function clockIn(timeZone) {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  });
  return () => {
    const p = Object.fromEntries(format.formatToParts(new Date()).map((x) => [x.type, Number(x.value)]));
    return { y: p.year, m: p.month, d: p.day, seconds: p.hour * 3600 + p.minute * 60 + p.second };
  };
}

function toMinutes(text) {
  const [h, m] = text.split(' ')[0].split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) throw new Error('no time');
  return h * 60 + m;
}

async function calendar({ lat, lng }, from, to, school) {
  const date = ({ y, m, d }) => `${two(d)}-${two(m)}-${y}`;
  const res = await fetch(
    `https://api.aladhan.com/v1/calendar/from/${date(from)}/to/${date(to)}?latitude=${lat}&longitude=${lng}&school=${school}`,
  );
  if (!res.ok) throw new Error(`Aladhan ${res.status}`);
  return (await res.json()).data;
}

/** Yesterday to a week ahead: { read, days: { '2026-12-24': times } } */
export async function loadAbroad(place) {
  const now = new Date();
  const today = { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1, d: now.getUTCDate() };
  const from = addDays(today, -2); // the place can be a day behind UTC
  const to = addDays(today, 7);
  const [hanafi, shafi] = await Promise.all([calendar(place, from, to, 1), calendar(place, from, to, 0)]);

  const days = {};
  hanafi.forEach((day, i) => {
    const times = Object.fromEntries(KEYS.map((key) => [key, toMinutes(day.timings[key])]));
    times.AsrShafi = toMinutes(shafi[i].timings.Asr);
    if (times.Isha < times.Maghrib) times.Isha += 1440; // after midnight
    // Near the poles the sun can stay up or down all day, and what Aladhan
    // sends then is not a usable timetable
    const inOrder = KEYS.every((key, k) => k === 0 || times[KEYS[k - 1]] < times[key]);
    if (!inOrder) throw new NoSunError();
    days[dayKey(addDays(from, i))] = times;
  });
  return { read: clockIn(hanafi[0].meta.timezone), days };
}
