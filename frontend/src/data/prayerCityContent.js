/**
 * prayerCityContent.js: text for /prayer-times/<slug>.
 *
 * CITY_TEXT is written by hand for each city. Every "x to y minutes" in it was
 * worked out with lib/prayerCalc.js over a full year; if a city's coordinates
 * change, work them out again.
 * `faq.with` is the city its question compares with; today's times of both are
 * added to the answer.
 * getCityYear() and getCityFaqs() take their numbers from the calculation.
 */

import { CITY_MAP } from './prayerCities.js';
import { RAMADAN_STARTS } from './ramadan.js';
import { prayerTimes, addDays, daysInMonth, clock } from '../lib/prayerCalc.js';

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December',
];

export const CITY_TEXT = {
  lahore: {
    about: [
      'Lahore sits near the eastern edge of Pakistan, so the sun rises and sets here earlier than in most of the country. Iftar in Lahore comes 13 to 45 minutes before Karachi, depending on the season.',
      'Sialkot and Gujranwala stay within a few minutes of Lahore all year. If you travel to Islamabad, Multan or further west, check that city\'s own times.',
    ],
    faq: {
      with: 'karachi',
      question: 'Is Lahore prayer time the same as Karachi?',
      answer: 'No. Karachi is further west and south, so Fajr there is 19 to 56 minutes after Lahore, and Maghrib 13 to 45 minutes after, depending on the season.',
    },
  },
  karachi: {
    about: [
      'Karachi is the southernmost city on this list, so its day length changes the least. The gap between the shortest and longest fast of the year is a little over 3 hours here. In Peshawar it is close to 5.',
      'It is also far to the west. Dhuhr is about 30 minutes later than in Sialkot on any day of the year, so a timetable made for Punjab should not be used in Karachi.',
    ],
    faq: {
      with: 'lahore',
      question: 'Why is Fajr in Karachi later than in Lahore?',
      answer: 'The sun reaches Karachi later because the city is further west, and summer nights are longer because it is further south. Fajr is about 20 minutes later than in Lahore in winter and close to an hour later in June.',
    },
  },
  islamabad: {
    about: [
      'Islamabad shares its prayer times with Rawalpindi. The two cities are so close that no prayer differs by more than a minute.',
      'Compared with Lahore, the difference depends on the season. In December Maghrib is at almost the same time in both cities, while in June it is about 11 minutes later in Islamabad.',
    ],
    faq: {
      with: 'rawalpindi',
      question: 'Can I use Islamabad prayer times in Rawalpindi?',
      answer: 'Yes. The calculated times for the two cities are never more than a minute apart, at any time of the year.',
    },
  },
  faisalabad: {
    about: [
      'Faisalabad lies almost directly west of Lahore, so the difference between them hardly changes: Fajr and Maghrib are 4 to 6 minutes later in Faisalabad throughout the year.',
      'Multan is further south and west. Maghrib there is 3 to 10 minutes after Faisalabad, with the bigger gap in winter.',
    ],
    faq: {
      with: 'lahore',
      question: 'Can I follow Lahore prayer times in Faisalabad?',
      answer: 'It is better not to, especially when fasting. Maghrib in Faisalabad is 4 to 6 minutes after Lahore, so breaking the fast on Lahore time would be too early.',
    },
  },
  rawalpindi: {
    about: [
      'Rawalpindi and Islamabad are next to each other, and their calculated prayer times are never more than a minute apart. One timetable works for both.',
      'Peshawar is only a short trip away, but its times are not the same. Maghrib there is 5 to 7 minutes after Rawalpindi and Islamabad.',
    ],
    faq: {
      with: 'islamabad',
      question: 'Are Rawalpindi and Islamabad prayer times the same?',
      answer: 'Practically, yes. No prayer differs by more than a minute between the two. Mosques set their own jamaat times, though, and those can differ from one mosque to the next.',
    },
  },
  multan: {
    about: [
      'Multan is in southern Punjab, and prayers here run later than in Lahore all year: Fajr by 9 to 18 minutes and Maghrib by 7 to 15.',
      'Quetta is at almost the same latitude, so the difference with it stays fixed. Every prayer in Quetta comes 18 to 19 minutes after Multan, in summer and in winter.',
    ],
    faq: {
      with: 'lahore',
      question: 'How much later is iftar in Multan than in Lahore?',
      answer: 'Between 7 and 15 minutes, depending on the season. The gap is smallest around June and largest around December.',
    },
  },
  peshawar: {
    about: [
      'Peshawar is the northernmost city on this list, so its days change the most over the year. A fast lasts about 11 and a half hours in December and more than 16 in June.',
      'Prayers here come a few minutes after Islamabad. Maghrib is 5 to 7 minutes later, and Fajr 4 to 7.',
    ],
    faq: {
      with: 'islamabad',
      question: 'Are Peshawar and Islamabad prayer times the same?',
      answer: 'No. Peshawar is further west, so each prayer comes about 4 to 8 minutes after Islamabad. When you are fasting, use the times of the city you are in.',
    },
  },
  gujranwala: {
    about: [
      'Gujranwala is a short distance north of Lahore, and the two stay close: no more than 3 minutes apart at Fajr and Maghrib on any day of the year.',
      'Which one comes first depends on the season. Around June, Maghrib in Gujranwala is a few minutes after Lahore. Around December it can be a minute before.',
    ],
    faq: {
      with: 'lahore',
      question: 'Are Gujranwala and Lahore prayer times the same?',
      answer: 'They are close but not identical. Fajr and Maghrib differ by up to 3 minutes, and in some weeks they fall on the same minute.',
    },
  },
  sialkot: {
    about: [
      'Sialkot is the easternmost city on this list, so Dhuhr comes here before any of the others. Quetta, at the other end, reaches Dhuhr about 30 minutes later.',
      'Gujranwala is the closest match. Fajr and Maghrib there are the same as in Sialkot or up to 3 minutes later.',
    ],
    faq: {
      with: 'lahore',
      question: 'Is Maghrib in Sialkot earlier than in Lahore?',
      answer: 'In winter, yes, by up to 3 minutes. In summer it is the other way round, and Maghrib in Sialkot can be 2 minutes after Lahore.',
    },
  },
  quetta: {
    about: [
      'Quetta is the westernmost city on this list, so the sun reaches it late. Fajr and Maghrib are about 26 to 36 minutes after Lahore all year, a gap big enough to matter for every prayer.',
      'Dhuhr is at practically the same time as in Karachi, but the rest of the day differs. Around June, Maghrib in Quetta is about 13 minutes after Karachi. Around December it is about 12 minutes before.',
    ],
    faq: {
      with: 'lahore',
      question: 'Why are prayer times in Quetta so much later than in Punjab?',
      answer: 'Pakistan uses one clock, but the sun crosses it from east to west. Quetta is far to the west, so sunrise, noon and sunset all come later on the clock than in Lahore, by about half an hour.',
    },
  },
};

/** Earliest and latest times of the year, and the shortest and longest fast. */
export function getCityYear(city, y) {
  const range = {};
  const track = (name, value, date) => {
    const r = (range[name] ??= { min: value, max: value, minDate: date, maxDate: date });
    if (value < r.min) { r.min = value; r.minDate = date; }
    if (value > r.max) { r.max = value; r.maxDate = date; }
  };
  for (let date = { y, m: 1, d: 1 }; date.y === y; date = addDays(date, 1)) {
    const t = prayerTimes(city, date);
    track('fajr', t.Fajr, date);
    track('sunrise', t.Sunrise, date);
    track('dhuhr', t.Dhuhr, date);
    track('asr', t.Asr, date);
    track('maghrib', t.Maghrib, date);
    track('fast', t.Maghrib - t.Fajr, date);
    track('asrGap', t.Asr - t.AsrShafi, date);
  }
  return range;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const weekday = ({ y, m, d }) => WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];

export function getWeekRows(city, today) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i);
    return { date, times: prayerTimes(city, date) };
  });
}

export function getMonthRows(city, y, m) {
  return Array.from({ length: daysInMonth(y, m) }, (_, i) => ({
    date: { y, m, d: i + 1 },
    times: prayerTimes(city, { y, m, d: i + 1 }),
  }));
}

const asNumber = ({ y, m, d }) => y * 10000 + m * 100 + d;
const daysBetween = (a, b) => Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000);
const dayMonth = ({ m, d }) => `${d} ${MONTHS[m - 1]}`;

/** The running or next Ramadan: { start, rows } or null when none is listed. */
export function getRamadan(city, today) {
  const start = RAMADAN_STARTS.find((r) => asNumber(addDays(r, 29)) >= asNumber(today));
  if (!start) return null;
  return {
    start,
    startLabel: dayMonth(start),
    rows: Array.from({ length: 30 }, (_, i) => {
      const date = addDays(start, i);
      return { roza: i + 1, date, times: prayerTimes(city, date) };
    }),
  };
}

// ── Hijri date ───────────────────────────────────────────────────
const HIJRI_MONTHS = [
  'Muharram', 'Safar', 'Rabi ul Awal', 'Rabi us Sani', 'Jumada ul Ula', 'Jumada us Saniya',
  'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Zul Qadah', 'Zul Hijjah',
];
const ummAlQura = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
  timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric',
});

/**
 * Hijri date in Pakistan: the Saudi (Umm al-Qura) calendar moved by `offset`
 * days. Ramadan follows RAMADAN_STARTS, so all tables on the page agree.
 */
export function hijriDate(date, offset) {
  const at = addDays(date, offset);
  const parts = Object.fromEntries(
    ummAlQura.formatToParts(new Date(Date.UTC(at.y, at.m - 1, at.d))).map((x) => [x.type, x.value]),
  );
  // The 30th day is Ramadan's only if the calendar hasn't moved on to Shawwal
  const ramadan = RAMADAN_STARTS.find((r) => {
    const n = daysBetween(r, date);
    return n >= 0 && (n < 29 || (n === 29 && parts.month === '9'));
  });
  const day = ramadan ? daysBetween(ramadan, date) + 1 : Number(parts.day);
  const month = ramadan ? 9 : Number(parts.month);
  return { day, month, monthName: HIJRI_MONTHS[month - 1], year: Number(parts.year) };
}

export const HIJRI_OFFSET = -1;

/** The offset that gives the date our backend reports for today. */
export function matchHijriOffset(today, reported) {
  return [-1, 0, -2, 1, -3].find((offset) => {
    const h = hijriDate(today, offset);
    return h.day === Number(reported?.day) && h.month === Number(reported?.monthNumber);
  }) ?? HIJRI_OFFSET;
}

// ── FAQ ──────────────────────────────────────────────────────────
/**
 * Questions from Semrush keywords. Each answer opens with today's time when
 * `live`, and always has a part that is true on any day, which is what the
 * prerendered HTML carries ("today" would go stale there).
 */
export function getCityFaqs(city, today, live = true) {
  const { name } = city;
  const year = getCityYear(city, today.y);
  const now = prayerTimes(city, today);
  const { Fajr: fajrTomorrow } = prayerTimes(city, addDays(today, 1));
  const compare = CITY_TEXT[city.slug].faq;
  const other = CITY_MAP.get(compare.with);
  const there = prayerTimes(other, today);
  const range = ({ min, max }) => `${clock(min)} and ${clock(max)}`;
  const say = (todayText, always) => (live ? `${todayText} ${always}` : always);

  return [
    {
      question: `What is the last time of Fajr prayer in ${name}?`,
      answer: say(
        `Today Fajr in ${name} starts at ${clock(now.Fajr)} and its last time is ${clock(now.Sunrise)}.`,
        `Fajr ends when the sun starts to rise. Sunrise in ${name} moves between ${range(year.sunrise)} over the year. If you miss it, pray Fajr as qaza, but wait 15 to 20 minutes after sunrise.`,
      ),
    },
    {
      question: `What time does Asr end in ${name}?`,
      answer: say(
        `Today Asr in ${name} ends at ${clock(now.Maghrib)}.`,
        `Asr ends at sunset, when Maghrib begins. In ${name} that is between ${range(year.maghrib)} over the year. Pray it before the sun turns yellow, as delaying it later without a reason is makrooh. If you are late, that day's Asr can still be prayed until sunset.`,
      ),
    },
    {
      question: `What is the Hanafi Asr time in ${name} today?`,
      answer: say(
        `Hanafi Asr in ${name} starts at ${clock(now.Asr)} today. The earlier Asr, followed by Ahle Hadees and Shafi mosques, starts at ${clock(now.AsrShafi)}.`,
        `Hanafi Asr begins when a shadow is twice the height of the object, not counting its shadow at noon. In ${name} it is ${year.asrGap.min} to ${year.asrGap.max} minutes after the earlier Asr, depending on the season.`,
      ),
    },
    {
      question: `When does Isha time end in ${name}?`,
      answer: say(
        `Tonight Isha in ${name} ends at ${clock(fajrTomorrow)}, when Fajr begins.`,
        'Isha lasts until the start of Fajr, but it is better to pray it before the middle of the night. Witr is prayed after Isha and also has to be prayed before Fajr.',
      ),
    },
    {
      question: `What is the sehri time in ${name} today for Fiqa Hanafi?`,
      answer: say(
        `Sehri in ${name} ends at ${clock(now.Fajr)} today, and iftar is at ${clock(now.Maghrib)}.`,
        `Sehri ends when Fajr begins, which in ${name} is between ${range(year.fajr)} over the year. Stop eating a few minutes earlier to be safe.`,
      ),
    },
    {
      question: `What are the makrooh times for namaz in ${name}?`,
      answer: say(
        `Today in ${name} the sun rises at ${clock(now.Sunrise)}, zawal is at about ${clock(now.Dhuhr)} and the sun sets at ${clock(now.Maghrib)}.`,
        'In the Hanafi school no namaz is prayed at three times: from sunrise until 15 to 20 minutes after it, at zawal when the sun is at its highest, and while the sun is setting. The one exception is the same day\'s Asr, which can be prayed up to sunset. As a precaution, leave a few minutes before and after zawal.',
      ),
    },
    getRamadanFaq(city, today),
    {
      question: `What time is Jummah in ${name}?`,
      answer: say(
        `Dhuhr time in ${name} starts at ${clock(now.Dhuhr)} today.`,
        `Jummah is prayed in Dhuhr time, which starts between ${range(year.dhuhr)} in ${name} over the year. The khutbah and jamaat times are different in every mosque, so check with yours.`,
      ),
    },
    {
      question: compare.question,
      answer: live
        ? `${compare.answer} Today Fajr is at ${clock(now.Fajr)} in ${name} and ${clock(there.Fajr)} in ${other.name}, and Maghrib is at ${clock(now.Maghrib)} in ${name} and ${clock(there.Maghrib)} in ${other.name}.`
        : compare.answer,
    },
    getMethodFaq(city),
  ].filter(Boolean);
}

function getRamadanFaq(city, today) {
  const ramadan = getRamadan(city, today);
  if (!ramadan) return null;
  const { start, startLabel, rows } = ramadan;
  const first = rows[0];
  const last = rows[28];
  return {
    question: `What will sehri and iftar times be in ${city.name} in Ramadan ${start.y}?`,
    answer: `Ramadan ${start.y} is expected to start around ${startLabel}, depending on the moon. On that day sehri ends at ${clock(first.times.Fajr)} and iftar is at ${clock(first.times.Maghrib)} in ${city.name}. By ${dayMonth(last.date)} sehri ends at ${clock(last.times.Fajr)} and iftar is at ${clock(last.times.Maghrib)}.`,
  };
}

/**
 * Questions for the /prayer-times page, from its Search Console queries. The
 * ranges were worked out with lib/prayerCalc.js for the ten cities, 2026 to 2028.
 */
export function getHubFaqs(today, live = true) {
  const of = (slug, date = today) => prayerTimes(CITY_MAP.get(slug), date);
  const [lahore, karachi, islamabad] = ['lahore', 'karachi', 'islamabad'].map((slug) => of(slug));
  const inThree = (key) =>
    `${clock(lahore[key])} in Lahore, ${clock(karachi[key])} in Karachi and ${clock(islamabad[key])} in Islamabad`;
  const say = (todayText, always) => (live ? `${todayText} ${always}` : always);

  return [
    {
      question: 'When does Maghrib time start and end in Pakistan?',
      answer: say(
        `Today Maghrib starts at ${inThree('Maghrib')}.`,
        'Maghrib starts at sunset and ends when Isha begins. In the main cities of Pakistan that is 75 to 105 minutes, longest in summer. It is better to pray it soon after it starts.',
      ),
    },
    {
      question: 'What is the last time of Zohar namaz?',
      answer: say(
        `Today Zohar ends at ${inThree('Asr')} by the Hanafi timing.`,
        'Zohar ends when Asr begins, and after that it is prayed as qaza. Shafi and Ahle Hadees mosques start Asr earlier, so praying Zohar before the earlier Asr time is the safer choice.',
      ),
    },
    {
      question: 'What time is Jummah in Pakistan?',
      answer: say(
        `Zohar time starts at ${inThree('Dhuhr')} today.`,
        'Jummah is prayed in Zohar time, which starts between 11:45 AM and 12:46 PM in the main cities over the year. Every mosque sets its own time for the khutbah and jamaat, so check with yours.',
      ),
    },
    {
      question: 'When does Fajr time end, and is Subh Sadiq the same as Fajr?',
      answer: say(
        `Today Fajr ends at ${inThree('Sunrise')}.`,
        'Subh Sadiq is the first true light of dawn. Fajr time starts with it, and sehri ends at the same moment. Fajr then lasts until sunrise, 75 to 105 minutes later in the main cities of Pakistan.',
      ),
    },
    {
      question: 'What is the difference between Hanafi and Ahle Hadees prayer times?',
      answer: say(
        `In Lahore today, Hanafi Asr starts at ${clock(lahore.Asr)} and the earlier Asr at ${clock(lahore.AsrShafi)}.`,
        'The main difference is Asr. Ahle Hadees and Shafi mosques start it when a shadow is as long as the object, and Hanafi mosques when it is twice as long, not counting the shadow at noon. In the main cities of Pakistan that makes Hanafi Asr 39 to 82 minutes later. Jamaat times also differ from mosque to mosque.',
      ),
    },
    {
      question: 'Are prayer times the same in every city of Pakistan?',
      answer: say(
        `Today Fajr starts at ${inThree('Fajr')}.`,
        'No. The sun reaches the east of the country first. Across the ten cities on this page, Maghrib is 26 to 48 minutes apart and Fajr 27 to 61 minutes, depending on the season. Use the times of the city you are in, above all when you are fasting.',
      ),
    },
    {
      question: 'Can I see prayer times outside Pakistan?',
      answer: 'Yes. Search any city on this page, or tap Use my location. The times are shown on that city\'s own clock, so they are right even if you are looking from another country.',
    },
    {
      question: 'How are these prayer times calculated?',
      answer: 'They come from the position of the sun over each place. For Pakistan we use the University of Islamic Sciences, Karachi method. In other countries the times come from the Aladhan service, with the method used in that region, such as Umm al-Qura in Makkah, ISNA in Toronto and the Muslim World League in London. Hanafi Asr is the main time everywhere, with the earlier Asr next to it. A mosque timetable can differ by a few minutes if it adds a safety margin. Town locations are from GeoNames.',
    },
  ];
}

const getMethodFaq = ({ name }) => ({
  question: 'How are these prayer times calculated?',
  answer: `They come from the position of the sun over ${name}, using the University of Islamic Sciences, Karachi method, in which Fajr and Isha are set by the sun being 18 degrees below the horizon. A printed timetable can differ by a few minutes if it adds a safety margin or uses another method.`,
});
