"use client";

import {
  arcPath,
  clicks,
  engage,
  lerp,
  linear,
  move,
  ringPath,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { QUARTERS } from "./RotorFrame";
import { Datum, Drawn, Gear, TickRing, rulePath } from "./drafting";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./drafting.module.css";

const FRAME = 62;
const WIDTH = 4.5;

/*
 * The gear train inside the frame. The ring stands still and the sun drives four planets
 * round it, so the teeth only mesh when ring = sun + 2 x planet.
 */
const MODULE = 2;
const SUN = 16;
const PLANET = 12;
const RING = 40;
const CARRIER = ((SUN + PLANET) * MODULE) / 2;
const SUN_RATIO = 1 + RING / SUN;
const PLANET_RATIO = -RING / PLANET;

/** Seconds. Rests on the rotor until OPEN, and on the frame until CLOSE. */
const TIMES = { loop: 8.6, open: 0.8, close: 5.7 };
const HALF = 6;
const CLICK = 15;

function pose(t: number): Pose {
  const { loop, open, close } = TIMES;
  const s = t % loop;
  const out = clicks(s, open, 0.19, HALF * 2);
  const back = clicks(s, close, 0.16, HALF * 2);
  const drive = CLICK * (HALF * 4 * Math.floor(t / loop) + out + back);
  // Six clicks turn the rotor and six unfold it. The way back runs in reverse order.
  const turned = Math.min(out, HALF) + Math.max(0, back - HALF);
  const unfolded = (Math.max(0, out - HALF) - Math.min(back, HALF)) / HALF;
  const done = open + HALF * 2 * 0.19;
  const returning = s >= close;

  const parts: Pose = {
    rotor: { transform: turn(180 * Math.floor(t / loop) + CLICK * turned) },
    sun: { transform: turn(drive * SUN_RATIO) },
    pointer: { transform: turn(drive) },
    count: {
      transform: turn(returning ? 180 : 0),
      draw: returning
        ? back / (HALF * 2) + linear(s, loop - 0.7, 0.45)
        : out / (HALF * 2) + linear(s, done + 0.5, 0.45),
    },
  };
  const set = engage(s, done) - engage(s, close);
  for (const q of QUARTERS) {
    parts[`planet${q}`] = {
      transform: `${turn(drive + q * 90)} ${move(0, -CARRIER)} ${turn(15 + drive * PLANET_RATIO)}`,
    };
    parts[`upright${q}`] = { transform: move(FRAME * unfolded, 0) };
    parts[`level${q}`] = {
      transform: `${move(0, -FRAME * unfolded)} ${turn(45 + 45 * unfolded)}`,
    };
    parts[`stop${q}`] = { transform: move(0, -lerp(84, FRAME, set)) };
  }
  return parts;
}

/** C2: twelve clicks turn the blades and unfold them, uncovering the gear train that drives them. */
export const RotorFrameInstrument = createCapabilityIcon({
  name: "RotorFrameInstrument",
  rest: 4.8,
  pose,
  art: (part) => (
    <g className={styles.sheet}>
      <g className={styles.fine}>
        <TickRing r={100} count={72} length={4} className={styles.hair} />
      </g>
      <TickRing r={99.5} count={12} length={7} className={styles.stone} />
      <circle r="103" className={styles.hair} />
      <Drawn part={part} name="count" d={arcPath(103, 0, 180)} className={styles.live} />
      <g {...part("pointer")}>
        <path d="M0-104.5L-4.5-114H4.5Z" className={styles.liveFill} />
      </g>
      <path d={ringPath((RING * MODULE) / 2 + 3)} className={styles.stone} />
      <g className={styles.fine}>
        <TickRing r={(RING * MODULE) / 2 + 1} count={RING} length={4} className={styles.stone} />
      </g>
      {QUARTERS.map((q) => (
        <g key={q} {...part(`planet${q}`)}>
          <Gear teeth={PLANET} module={MODULE} />
        </g>
      ))}
      <g {...part("sun")}>
        <Gear teeth={SUN} module={MODULE} className={styles.medium} />
      </g>
      <g {...part("rotor")}>
        {QUARTERS.map((q) => (
          <g key={q} transform={turn(q * 90)}>
            <path
              {...part(`upright${q}`)}
              d={rulePath(12, FRAME, WIDTH)}
              className={`${styles.inkFill} ${styles.medium}`}
            />
          </g>
        ))}
        {QUARTERS.map((q) => (
          <g key={q} transform={turn(q * 90)}>
            <path
              {...part(`level${q}`)}
              d={rulePath(12, FRAME, -WIDTH)}
              className={`${styles.paper} ${styles.medium}`}
            />
          </g>
        ))}
      </g>
      {QUARTERS.map((q) => (
        <g key={q} transform={turn(q * 90)}>
          <rect {...part(`stop${q}`)} x="-3.5" y="-3.5" width="7" height="7" className={styles.inkFill} />
        </g>
      ))}
      <Datum />
    </g>
  ),
});
