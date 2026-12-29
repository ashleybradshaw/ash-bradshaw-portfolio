"use client";

import {
  cos,
  lerp,
  move,
  natural,
  scale,
  sin,
  smooth,
  snap,
  spring,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { DotRing } from "./parts";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const PETAL = 40;
/** The same six discs, by the radius each one settles at when the lens is in focus. */
const FOCUSED = [82, 69, 56, 44, 33, 23];
const TICKS = [0, 90, 180, 270];

const LOOP = 8;
const FOCUS = 3;
const LOCK = 4.3;
const OPEN = 6.3;

function pose(t: number): Pose {
  const s = t % LOOP;
  const open = smooth(s, OPEN, 1.5);
  const locked = snap(s, LOCK) - smooth(s, OPEN, 0.5);
  // Each loop carries on from the last turn, so the overlaps never change order.
  const twist =
    240 * Math.floor(t / LOOP) + 40 * smooth(s, 0, FOCUS) + 80 * smooth(s, FOCUS, 1.1) + 120 * open;

  const parts: Pose = {
    rosette: { transform: turn(twist) },
    track: { transform: turn(-twist / 2) },
    pupil: { transform: scale(lerp(0.55, 1, spring(s, LOCK) - open)) },
    glint: { transform: scale(locked) },
  };
  FOCUSED.forEach((radius, i) => {
    const focus = spring(s, FOCUS + i * 0.1) - open;
    const breath = 3 * natural(s - i * 0.25, FOCUS) * (1 - smooth(s, FOCUS - 0.6, 0.6)) * smooth(s, 0, 0.8);
    const distance = (PETAL + breath) * (1 - focus);
    parts[`petal${i}`] = {
      transform: `${move(distance * cos(i * 60), distance * sin(i * 60))} ${scale(lerp(PETAL, radius, focus) / PETAL)}`,
    };
  });
  for (const angle of TICKS) {
    parts[`tick${angle}`] = { transform: move(lerp(12, 0, locked), 0) };
  }
  return parts;
}

/** B: six equal discs turn as a rosette, then twist shut into one clear target. */
export const LensIris = createCapabilityIcon({
  name: "LensIris",
  rest: 5.6,
  pose,
  art: (part) => (
    <>
      <g {...part("track")}>
        <DotRing r={91} count={60} className={styles.toneLine} size={1.6} />
      </g>
      {TICKS.map((angle) => (
        <g key={angle} transform={turn(angle)}>
          <g {...part(`tick${angle}`)}>
            <path d="M88 0H100" className={styles.inkLine} strokeWidth="2.2" />
          </g>
        </g>
      ))}
      <g {...part("rosette")}>
        {FOCUSED.map((radius, i) => (
          <g key={radius} {...part(`petal${i}`)}>
            <circle
              r={PETAL}
              className={`${styles.hairline} ${
                i % 2 === 0
                  ? `${styles.sprayFill} ${styles.sprayLine}`
                  : `${styles.toneFill} ${styles.toneLine}`
              }`}
              fillOpacity="0.2"
              strokeOpacity="0.7"
              strokeWidth="1"
            />
          </g>
        ))}
      </g>
      <g {...part("pupil")}>
        <circle r="14" className={styles.inkFill} />
        <g {...part("glint")}>
          <circle r="4" className={styles.creamFill} />
        </g>
      </g>
    </>
  ),
});
