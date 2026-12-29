"use client";

import {
  arcPath,
  clicks,
  cos,
  dialTicks,
  linear,
  move,
  sin,
  trace,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { Datum, Drawn, Gear, TickRing } from "./drafting";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./drafting.module.css";

const PETAL = 40;
/** Each circle hangs from a lever pinned at this radius, exactly long enough to reach the centre. */
const PIN = 64;
const SWING = (2 * Math.asin(PETAL / (2 * PIN)) * 180) / Math.PI;
const LEVERS = [0, 1, 2, 3, 4, 5].map((i) => ({
  i,
  angle: i * 60,
  weight: [styles.stone, styles.medium, styles.heavy][i % 3],
}));
/** The path of each circle's centre, from its place in the rosette to the middle. */
const PATHS = LEVERS.map(({ angle }) => {
  const x = -PIN * sin(SWING);
  const y = PIN * cos(SWING) - PIN;
  const at = `${(x * cos(angle) - y * sin(angle)).toFixed(2)} ${(x * sin(angle) + y * cos(angle)).toFixed(2)}`;
  return `M${at}A${PIN} ${PIN} 0 0 0 0 0`;
}).join("");

/** Seconds. Rests on the rosette until DRAW, and on the target until OPEN. */
const TIMES = { loop: 8.2, draw: 0.8, close: 1.5, open: 5.8 };
const CLICKS = 8;
const EVERY = 0.2;
const SCALE = 60;

function pose(t: number): Pose {
  const { loop, draw, close, open } = TIMES;
  const s = t % loop;
  const closed = (clicks(s, close, EVERY, CLICKS) - clicks(s, open, 0.18, CLICKS)) / CLICKS;
  const locked = close + CLICKS * EVERY;
  const swing = SWING * (1 - closed);

  const parts: Pose = {
    paths: { draw: trace(s, draw, locked + 0.1, 0.6) },
    // The levers' pinions roll this ring, so it moves an eighth as far as they do.
    ring: { transform: turn(swing / 8) },
    lever: { transform: turn(SCALE * (2 * closed - 1)) },
    count: { draw: s < open ? closed + linear(s, locked + 0.4, 0.45) : 2 },
    focus: { opacity: linear(s, locked, 0.1) - linear(s, open, 0.15) },
  };
  for (const { i } of LEVERS) {
    parts[`arm${i}`] = { transform: `${move(0, -PIN)} ${turn(swing)}` };
  }
  return parts;
}

/** C2: six pinned levers click inwards together until six circles read as one. */
export const LensIrisInstrument = createCapabilityIcon({
  name: "LensIrisInstrument",
  rest: 4.8,
  pose,
  art: (part) => (
    <g className={styles.sheet}>
      {[0, 180].map((side) => (
        <g key={side} transform={turn(side)}>
          <path d={arcPath(98, -SCALE, SCALE)} className={styles.stone} />
          <path
            d={dialTicks(98, 103, -SCALE, SCALE, 41)}
            className={`${styles.hair} ${styles.fine}`}
          />
          <path d={dialTicks(98, 107, -SCALE, SCALE, 9)} className={styles.stone} />
          <Drawn part={part} name="count" d={arcPath(98, -SCALE, SCALE)} className={styles.live} />
        </g>
      ))}
      <g {...part("ring")}>
        <circle r="78" className={styles.stone} />
        <g className={styles.fine}>
          <TickRing r={75.5} count={90} length={5} className={styles.hair} />
        </g>
      </g>
      <Drawn
        part={part}
        name="paths"
        d={PATHS}
        strokes={LEVERS.length}
        className={`${styles.hair} ${styles.fine}`}
      />
      {LEVERS.map(({ i, angle, weight }) => (
        <g key={i} transform={turn(angle)}>
          <g {...part(`arm${i}`)}>
            <circle cy={PIN} r={PETAL} className={weight} />
          </g>
        </g>
      ))}
      {LEVERS.map(({ i, angle }) => (
        <g key={i} transform={turn(angle)}>
          <g {...part(`arm${i}`)}>
            <path d={`M0 0V${PIN}`} className={styles.stone} />
            <Gear teeth={10} module={1.6} />
          </g>
        </g>
      ))}
      <g {...part("lever")}>
        {[0, 180].map((side) => (
          <g key={side} transform={turn(side)}>
            <path d="M0-78V-88" className={styles.live} />
            <path d="M0-97L-4-86H4Z" className={styles.liveFill} />
          </g>
        ))}
      </g>
      <g {...part("focus")}>
        <Datum />
      </g>
    </g>
  ),
});
