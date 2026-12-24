/**
 * Compares src/lib/prayerCalc.js with the Aladhan API for every city and every
 * day of a year. Run: node scripts/test-prayer-calc.js [year]
 */
import { CITIES } from '../src/data/prayerCities.js';
import { prayerTimes } from '../src/lib/prayerCalc.js';

const year = Number(process.argv[2]) || new Date().getFullYear();
const mins = (s) => { const [h, m] = s.slice(0, 5).split(':').map(Number); return h * 60 + m; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function calendar(city, school) {
  const url = `https://api.aladhan.com/v1/calendar/${year}?latitude=${city.lat}&longitude=${city.lng}&method=1&school=${school}`;
  for (let i = 0; i < 6; i++) {
    const res = await fetch(url);
    if (res.ok) return (await res.json()).data;
    await wait(3000);
  }
  throw new Error(`Aladhan failed for ${city.slug}`);
}

let checked = 0, off = 0, worst = 0;

async function checkCity(city) {
  const [shafi, hanafi] = await Promise.all([calendar(city, 0), calendar(city, 1)]);
  for (const month of Object.keys(hanafi)) {
    hanafi[month].forEach((day, i) => {
      const ours = prayerTimes(city, { y: year, m: Number(month), d: i + 1 });
      const theirs = { ...day.timings, AsrShafi: shafi[month][i].timings.Asr };
      for (const name of Object.keys(ours)) {
        const diff = Math.abs(ours[name] - mins(theirs[name]));
        checked++;
        if (diff) off++;
        worst = Math.max(worst, diff);
      }
    });
  }
}

// Three cities at a time: quick, without tripping Aladhan's rate limit
const queue = [...CITIES];
await Promise.all([1, 2, 3].map(async () => {
  while (queue.length) await checkCity(queue.shift());
}));
console.log(`${checked} times checked for ${year}: ${off} differ, by at most ${worst} min`);
process.exit(worst > 1 ? 1 : 0);
