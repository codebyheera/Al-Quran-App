/**
 * components/TasbihBeads.jsx — A misbaha (string of prayer beads) drawn in SVG.
 *
 * The beads sit on a circular string with a fixed pointer at the top. Each
 * count turns the string by one bead, so the counted bead slides past the
 * pointer like a bead pushed along a real tasbih. Counted beads (this round)
 * turn gold, and the bigger "imam" bead marks the end of each round.
 *
 * The rotation keeps growing with the count, so the string always turns the
 * same way; big jumps (reset, a restored session) skip the animation.
 * Purely visual (aria-hidden): the page announces the count itself.
 */

import { useEffect, useId, useRef } from 'react';

const C = 150;      // centre of the 300×300 viewBox
const R = 122;      // radius of the string

function polar(slot, step) {
  const a = (-slot * step * Math.PI) / 180;
  return [C + R * Math.sin(a), C - R * Math.cos(a)];
}

export default function TasbihBeads({ count, perRound }) {
  const uid = useId().replace(/:/g, '');
  const per = Math.max(1, perRound);
  const slots = per + 1;                       // + the imam bead
  const step = 360 / slots;
  // One slot per count, plus one extra each time a round passes the imam bead.
  const turned = count + Math.floor(count / per);
  const filled = count === 0 ? 0 : ((count - 1) % per) + 1;
  const last = count === 0 ? -1 : (count - 1) % per;
  const beadR = Math.min(12, ((2 * Math.PI * R) / slots) * 0.42);

  const prev = useRef(count);
  const jump = Math.abs(count - prev.current) > 1;
  useEffect(() => { prev.current = count; }, [count]);

  const beads = [];
  for (let k = 0; k < per; k++) {
    const [x, y] = polar(k, step);
    const counted = count > 0 && (((count - 1 - k) % per) + per) % per < filled;
    beads.push(
      <circle
        key={k}
        cx={x}
        cy={y}
        r={beadR}
        fill={`url(#${uid}-${counted ? 'on' : 'off'})`}
        className={`tb-bead${counted ? ' is-on' : ''}${k === last ? ' is-last' : ''}`}
      />,
    );
  }
  const [ix, iy] = polar(per, step);
  const imamAngle = -per * step;

  return (
    <svg viewBox="0 0 300 300" className="tb-beads" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${uid}-on`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" className="tb-stop-on-hi" />
          <stop offset="55%" className="tb-stop-on" />
          <stop offset="100%" className="tb-stop-on-lo" />
        </radialGradient>
        <radialGradient id={`${uid}-off`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" className="tb-stop-off-hi" />
          <stop offset="60%" className="tb-stop-off" />
          <stop offset="100%" className="tb-stop-off-lo" />
        </radialGradient>
      </defs>

      <circle cx={C} cy={C} r={R} className="tb-beads-string" />

      <g
        className={`tb-beads-ring${jump ? ' is-jump' : ''}`}
        style={{ transform: `rotate(${turned * step}deg)` }}
      >
        <ellipse
          cx={ix}
          cy={iy}
          rx={beadR * 0.95}
          ry={beadR * 1.6}
          transform={`rotate(${imamAngle} ${ix} ${iy})`}
          fill={`url(#${uid}-on)`}
          className="tb-bead-imam"
        />
        {beads}
      </g>

      {/* Fixed pointer: where the next bead is counted */}
      <path
        d={`M ${C - 7} ${C - R - beadR - 13} L ${C + 7} ${C - R - beadR - 13} L ${C} ${C - R - beadR - 4} Z`}
        className="tb-beads-pointer"
      />
    </svg>
  );
}
