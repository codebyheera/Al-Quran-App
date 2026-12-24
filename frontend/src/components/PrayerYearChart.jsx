/**
 * PrayerYearChart.jsx: Fajr and Maghrib over a year, for the city pages.
 *
 * The filled band is the length of a fast. Pointing at a day (or dragging a
 * finger) reads out that day; otherwise it shows today. The lines are SVG
 * stretched to the box and the labels are HTML, so text keeps its size on
 * phones.
 */

import { useMemo, useRef, useState } from 'react';
import { prayerTimes, addDays, clock, duration } from '../lib/prayerCalc';
import { MONTHS } from '../data/prayerCityContent';
import './PrayerYearChart.css';

const TOP = 21 * 60;    // 9 PM
const BOTTOM = 2 * 60;  // 2 AM
const TICKS = [3, 6, 9, 12, 15, 18];
const yOf = (minutes) => ((TOP - minutes) / (TOP - BOTTOM)) * 100;
const tickLabel = (h) => `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;

export default function PrayerYearChart({ city, today, live }) {
  const { y } = today;
  const plotRef = useRef(null);
  const [picked, setPicked] = useState(null);

  const days = useMemo(() => {
    const list = [];
    for (let date = { y, m: 1, d: 1 }; date.y === y; date = addDays(date, 1)) {
      const t = prayerTimes(city, date);
      list.push({ date, fajr: t.Fajr, maghrib: t.Maghrib });
    }
    return list;
  }, [city, y]);

  const xOf = (i) => (i / (days.length - 1)) * 100;
  const { fajrLine, maghribLine, band } = useMemo(() => {
    const points = (key) => days.map((day, i) => `${xOf(i).toFixed(2)},${yOf(day[key]).toFixed(2)}`);
    const f = points('fajr');
    const g = points('maghrib');
    return { fajrLine: f.join(' '), maghribLine: g.join(' '), band: [...g, ...[...f].reverse()].join(' ') };
  }, [days]); // eslint-disable-line react-hooks/exhaustive-deps

  const todayIndex = days.findIndex(({ date }) => date.m === today.m && date.d === today.d);
  const index = picked ?? (live ? todayIndex : null);
  const day = index === null ? null : days[index];

  function pick(e) {
    const box = plotRef.current.getBoundingClientRect();
    const at = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    setPicked(Math.round(at * (days.length - 1)));
  }

  return (
    <figure className="pt-chart">
      <figcaption className="pt-chart__readout">
        {day ? (
          <>
            <strong>{day.date.d} {MONTHS[day.date.m - 1]}</strong>
            <span>Fajr {clock(day.fajr)}</span>
            <span>Maghrib {clock(day.maghrib)}</span>
            <span>Fast {duration(day.maghrib - day.fajr)}</span>
          </>
        ) : <span>Fajr and Maghrib in {city.name} over the year</span>}
      </figcaption>

      <div className="pt-chart__body">
        <div className="pt-chart__y" aria-hidden="true">
          {TICKS.map((h) => <span key={h} style={{ top: `${yOf(h * 60)}%` }}>{tickLabel(h)}</span>)}
        </div>
        <div
          ref={plotRef}
          className="pt-chart__plot"
          role="img"
          aria-label={`Fajr and Maghrib times in ${city.name} from January to December. The gap between them is widest in June and narrowest in December.`}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setPicked(null)}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {TICKS.map((h) => <line key={h} className="pt-chart__grid" x1="0" x2="100" y1={yOf(h * 60)} y2={yOf(h * 60)} />)}
            <polygon className="pt-chart__band" points={band} />
            <polyline className="pt-chart__line" points={maghribLine} />
            <polyline className="pt-chart__line" points={fajrLine} />
          </svg>
          <span className="pt-chart__name" style={{ top: `${yOf(days[181].maghrib)}%` }}>Maghrib</span>
          <span className="pt-chart__name is-below" style={{ top: `${yOf(days[181].fajr)}%` }}>Fajr</span>
          {day && (
            <>
              <span className="pt-chart__cursor" style={{ left: `${xOf(index)}%` }} />
              <span className="pt-chart__dot" style={{ left: `${xOf(index)}%`, top: `${yOf(day.maghrib)}%` }} />
              <span className="pt-chart__dot" style={{ left: `${xOf(index)}%`, top: `${yOf(day.fajr)}%` }} />
            </>
          )}
        </div>
        <div className="pt-chart__x" aria-hidden="true">
          {MONTHS.map((name) => <span key={name}>{name[0]}<i>{name.slice(1, 3)}</i></span>)}
        </div>
      </div>
    </figure>
  );
}
