"use client";

import {
  cos,
  lerp,
  move,
  settle,
  sin,
  smooth,
  snap,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import {
  Hub,
  ORBIT_REST,
  ORBIT_VIEWBOX,
  Orbit,
  STORY,
  awayAt,
  lapAngle,
  lapAt,
  onOrbit,
  orbitPose,
} from "./orbit";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./orbit.module.css";

const HAND = 21.8;
const ARCS = [0, 1, 2];
/** How much of each arc is left when a ring breaks open. */
const BROKEN = 0.52;

/**
 * Outside in. `start` and `twist` keep every gap clear of the point where the lap begins,
 * and each ring swings wider than the one around it.
 */
const RINGS = [
  { r: HAND, start: -8, twist: -16, swing: 0, className: styles.mid },
  { r: 16.4, start: -46, twist: 20, swing: 1.5, className: styles.mid },
  { r: 11, start: -22, twist: -24, swing: 3, className: styles.focal },
].map((ring, i) => ({ ...ring, i }));

const TICKS = [0, 90, 180, 270];

/** A third of a ring, starting where the lap starts. */
const arc = (r: number) => {
  const from = onOrbit(90, r);
  const to = onOrbit(210, r);
  return `M${from.x.toFixed(3)} ${from.y.toFixed(3)}A${r} ${r} 0 0 1 ${to.x.toFixed(3)} ${to.y.toFixed(3)}`;
};

function pose(t: number): Pose {
  const s = t % STORY.loop;
  const swept = 360 * lapAt(s);
  const broken = smooth(s, STORY.stir, 0.9);
  const away = awayAt(s);
  const blur = broken - settle(s, STORY.lap + STORY.lapFor * 0.55);
  const parts: Pose = {
    ...orbitPose(t, { path: (p) => onOrbit(lapAngle(p), HAND) }),
    hand: { transform: turn(lapAngle(lapAt(s)) - 90) },
    reach: { draw: away },
  };

  for (const { i, start, twist, swing } of RINGS) {
    // A slow drift that never quite stops. Out of focus, it widens.
    const angle = t * 24 - i * 40;
    const drift = swing * (0.4 + 0.55 * blur);
    const turned = start + twist * broken;
    parts[`ring${i}`] = {
      transform: `${move(drift * sin(angle), drift * cos(angle))} ${turn(turned)}`,
    };
    for (const k of ARCS) {
      // The hand redraws the missing piece of each arc as it sweeps over it.
      const sweptHere = (swept - turned - k * 120) / 120;
      const drawn = Math.min(1, Math.max(BROKEN, sweptHere));
      parts[`arc${i}${k}`] = { draw: lerp(1, drawn, broken) };
    }
  }
  const focused = 1 - broken + snap(s, STORY.land);
  for (const angle of TICKS) parts[`tick${angle}`] = { transform: move(1.6 * (1 - focused), 0) };
  return parts;
}

/** D: the core swings out on a hand and draws the broken rings closed, back into focus. */
export const LensOrbit = createCapabilityIcon({
  name: "LensOrbit",
  viewBox: ORBIT_VIEWBOX,
  rest: ORBIT_REST,
  pose,
  art: (part) => (
    <Orbit part={part}>
      {TICKS.map((angle) => (
        <g key={angle} transform={turn(angle)}>
          <path {...part(`tick${angle}`)} d="M21.6 0H24.4" className={styles.mid} />
        </g>
      ))}
      <g className={styles.collapseTurn}>
        {RINGS.map(({ i, r, className }) => (
          <g key={i} {...part(`ring${i}`)}>
            {ARCS.map((k) => (
              <g key={k} transform={turn(k * 120)}>
                <path
                  {...part(`arc${i}${k}`)}
                  d={arc(r)}
                  pathLength={1}
                  strokeDasharray="1 1.2"
                  className={className}
                />
              </g>
            ))}
          </g>
        ))}
      </g>
      <g {...part("hand")}>
        <path
          {...part("reach")}
          d={`M0 4.1V${HAND - 1.55}`}
          pathLength={1}
          strokeDasharray="1 1.2"
          className={styles.focal}
        />
      </g>
      <Hub part={part} />
    </Orbit>
  ),
});
