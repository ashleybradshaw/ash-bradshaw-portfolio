"use client";

import {
  clicks,
  engage,
  linear,
  move,
  scale,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { PLATES } from "./LayersRegister";
import { Gear, TickRing } from "./drafting";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./drafting.module.css";

const CARD = 80;
const TILE = 42;
const OFFSETS = [-24, -8, 8, 24];
const WEIGHTS = [styles.hair, styles.stone, styles.medium, styles.heavy];
const CORNERS = [45, 135, 225, 315];
/** The left scale is the bottom one turned a quarter, so both read from the middle out. */
const AXES = ["x", "y"] as const;

const DIVISIONS = Array.from({ length: 25 }, (_, k) => k - 12);
const scaleTicks = (length: number, every: number) =>
  DIVISIONS.filter((k) => k % every === 0)
    .map((k) => `M${k * 6.5} 104V${104 - length}`)
    .join("");

/** Seconds. Rests on the stack until SPREAD, on the grid, and in register until RELAX. */
const TIMES = { loop: 8.4, spread: 0.8, close: 3, relax: 6.7 };
const CLICKS = 8;
const RELAX_CLICKS = 6;

function pose(t: number): Pose {
  const { loop, spread, close, relax } = TIMES;
  const s = t % loop;
  const out = clicks(s, spread, 0.18, CLICKS);
  const home = clicks(s, close, 0.18, CLICKS);
  const back = clicks(s, relax, 0.16, RELAX_CLICKS);
  const locked = close + CLICKS * 0.18;
  const drive = 15 * (RELAX_CLICKS * Math.floor(t / loop) + out - home + back);
  const loose = 1 - out / CLICKS + back / RELAX_CLICKS;
  const dealt = (out - home) / CLICKS;
  const reach = OFFSETS[3] * loose + TILE * dealt;

  const parts: Pose = {
    knob: { transform: turn(drive) },
    pins: { opacity: linear(s, locked, 0.05) - linear(s, relax, 0.15) },
    pinned: { transform: scale(1.12 - 0.12 * (engage(s, locked) - engage(s, relax))) },
  };
  PLATES.forEach(({ grid }, i) => {
    const at = (tile: number) => OFFSETS[i] * loose + tile * TILE * dealt;
    parts[`plate${i}`] = { transform: move(at(grid[0]), at(grid[1])) };
  });
  // Neighbouring corner gears turn against each other, three times as fast as the knob.
  CORNERS.forEach((angle, i) => {
    parts[`gear${i}`] = { transform: turn((i % 2 === 0 ? -3 : 3) * drive) };
  });
  const moving = linear(s, spread, 0.15) - linear(s, locked, 0.25);
  for (const axis of AXES) {
    parts[`jaw-${axis}`] = { transform: move(-reach, 0) };
    parts[`jaw+${axis}`] = { transform: move(reach, 0) };
    parts[`gauge${axis}`] = { transform: scale(reach, 1), opacity: moving };
  }
  return parts;
}

/** C2: a centre knob steps four plates apart and back, while two scales read the gap to zero. */
export const LayersRegisterInstrument = createCapabilityIcon({
  name: "LayersRegisterInstrument",
  rest: 5.6,
  pose,
  art: (part) => (
    <g className={styles.sheet}>
      {AXES.map((axis, i) => (
        <g key={axis} transform={turn(i * 90)}>
          <path d="M-79 104H79" className={styles.stone} />
          <path d={scaleTicks(4, 1)} className={`${styles.hair} ${styles.fine}`} />
          <path d={scaleTicks(7, 6)} className={styles.stone} />
          <path {...part(`gauge${axis}`)} d="M-1 88H1" className={styles.live} />
          {["-", "+"].map((side) => (
            <g key={side} {...part(`jaw${side}${axis}`)}>
              <path d="M0 97L-4 88H4Z" className={styles.liveFill} />
            </g>
          ))}
        </g>
      ))}
      {CORNERS.map((angle, i) => (
        <g key={angle} transform={`${turn(angle)} ${move(0, -137)} ${turn(-angle)}`}>
          <g {...part(`gear${i}`)}>
            <Gear teeth={12} module={1.6} />
          </g>
        </g>
      ))}
      {WEIGHTS.map((weight, i) => (
        <g key={i} {...part(`plate${i}`)}>
          <rect
            x={-CARD / 2}
            y={-CARD / 2}
            width={CARD}
            height={CARD}
            className={`${styles.paper} ${weight}`}
            fillOpacity="0.8"
          />
          <path d="M-34-29V-34H-29M34 29V34H29" className={`${styles.hair} ${styles.fine}`} />
        </g>
      ))}
      <g {...part("pins")}>
        <g {...part("pinned")}>
          {CORNERS.map((angle) => (
            <rect
              key={angle}
              x="-2.5"
              y="-2.5"
              width="5"
              height="5"
              transform={`${turn(angle)} ${move(0, -42)} ${turn(-angle)}`}
              className={styles.inkFill}
            />
          ))}
        </g>
      </g>
      <g {...part("knob")}>
        <circle r="21" className={`${styles.paper} ${styles.heavy}`} />
        <g className={styles.fine}>
          <TickRing r={16.5} count={24} length={5} className={styles.medium} />
        </g>
        <path d="M0 0V-19" className={styles.live} />
        <circle r="3.4" className={styles.liveFill} />
      </g>
    </g>
  ),
});
