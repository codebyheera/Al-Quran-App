/**
 * lib/prayerCalc.js: prayer times for the city pages, worked out locally.
 *
 * Standard solar position formulas (the ones behind praytimes.org and the
 * Aladhan API) with the University of Islamic Sciences, Karachi settings:
 * Fajr and Isha at 18 degrees, no offsets. Checked against Aladhan for every
 * city and every day of a full year (scripts/test-prayer-calc.js).
 *
 * Working it out here means the page never waits on the API, any month can be
 * shown, and the prerendered HTML carries real times.
 *
 * All results are minutes after midnight, Pakistan time (UTC+5, no daylight
 * saving), whatever timezone the visitor's device is in.
 */

const PKT_OFFSET_HOURS = 5;
const TWILIGHT_ANGLE = 18;
const HORIZON_ANGLE = 0.833;
const ASR_SHADOW_DAY = 1.36;

const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const mod = (n, m) => ((n % m) + m) % m;

function sunPosition(julianDay) {
  const d = julianDay - 2451545.0;
  const g = mod(357.529 + 0.98560028 * d, 360);
  const q = mod(280.459 + 0.98564736 * d, 360);
  const L = mod(q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g)), 360);
  const e = 23.439 - 0.00000036 * d;
  const ra = deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15;
  return {
    declination: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))),
    equation: q / 15 - mod(ra, 24),
  };
}

/**
 * @param {{lat:number,lng:number}} place
 * @param {{y:number,m:number,d:number}} date  m is 1 to 12
 * @returns {{Fajr,Sunrise,Dhuhr,AsrShafi,Asr,Maghrib,Isha}} Asr is Hanafi
 */
export function prayerTimes({ lat, lng }, { y, m, d }) {
  const jd = Date.UTC(y, m - 1, d) / 86_400_000 + 2440587.5 - lng / 360;

  const noon = (t) => mod(12 - sunPosition(jd + t).equation, 24);

  // When the sun is `angle` degrees below the horizon, before or after noon
  const atAngle = (angle, t, before) => {
    const { declination } = sunPosition(jd + t);
    const cos =
      (-Math.sin(rad(angle)) - Math.sin(rad(declination)) * Math.sin(rad(lat))) /
      (Math.cos(rad(declination)) * Math.cos(rad(lat)));
    const hours = deg(Math.acos(cos)) / 15;
    return noon(t) + (before ? -hours : hours);
  };

  // When a shadow is `factor` times the object's height plus its noon shadow.
  // Aladhan reads the sun's declination for the shadow length most of a day
  // later than the moment itself. It moves Asr by under a minute; done the same
  // way here so this page and the hub (which calls Aladhan) agree.
  const asr = (factor, t) => {
    const { declination } = sunPosition(jd + ASR_SHADOW_DAY);
    const angle = -deg(Math.atan(1 / (factor + Math.tan(rad(Math.abs(lat - declination))))));
    return atAngle(angle, t, false);
  };

  const local = (hours) => Math.round((hours + PKT_OFFSET_HOURS - lng / 15) * 60);

  return {
    Fajr:     local(atAngle(TWILIGHT_ANGLE, 5 / 24, true)),
    Sunrise:  local(atAngle(HORIZON_ANGLE, 6 / 24, true)),
    Dhuhr:    local(noon(12 / 24)),
    AsrShafi: local(asr(1, 13 / 24)),
    Asr:      local(asr(2, 13 / 24)),
    Maghrib:  local(atAngle(HORIZON_ANGLE, 18 / 24, false)),
    Isha:     local(atAngle(TWILIGHT_ANGLE, 18 / 24, false)),
  };
}

/** Date and clock in Pakistan right now, whatever the device's timezone. */
export function pakistanNow(ms = Date.now()) {
  const p = new Date(ms + PKT_OFFSET_HOURS * 3_600_000);
  return {
    y: p.getUTCFullYear(),
    m: p.getUTCMonth() + 1,
    d: p.getUTCDate(),
    seconds: p.getUTCHours() * 3600 + p.getUTCMinutes() * 60 + p.getUTCSeconds(),
  };
}

export function addDays({ y, m, d }, days) {
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** 332 → "5:32 AM" */
export function clock(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** 693 → "11 h 33 min" */
export function duration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
