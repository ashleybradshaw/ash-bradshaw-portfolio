"use client";

import { lerp, move, smooth, spring, turn, visit, type Pose } from "@/lib/capabilityIconMotion";
import {
  FRAME_REST,
  FRAME_TIMES,
  FrameArt,
  QUARTERS,
  framePose,
  orbitAngle,
  orbitRadius,
} from "./RotorFrame";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const TAIL = [3, 2.3, 1.7];
const { loop, throw: thrown, lock, fold } = FRAME_TIMES;
const SPILL = lock - 0.15;

function pose(t: number): Pose {
  const s = t % loop;
  const parts = framePose(t);

  for (const q of QUARTERS) {
    // Each dot draws a comet tail while it is moving fast.
    TAIL.forEach((_, k) => {
      const late = s - (k + 1) * 0.055;
      parts[`tail${q}-${k}`] = {
        transform: `${turn(q * 90 + orbitAngle(late))} ${move(0, -orbitRadius(late))}`,
        opacity: visit(s, thrown + 0.12, 0.3, 0.3) + smooth(s, fold + 0.6, 0.3) - smooth(s, fold + 1.2),
      };
    });
    // Each hinge spills a bead that spirals down to the hub.
    const at = SPILL + q * 0.07;
    const fall = smooth(s, at, 0.95);
    parts[`bead${q}`] = {
      transform: `${turn(q * 90 + 45 + 250 * fall)} ${move(0, -lerp(82, 12, fall))}`,
      opacity: visit(s, at, 0.75, 0.2),
    };
    parts[`tick${q}`] = {
      transform: `${turn(q * 90 + 45)} ${move(0, -18 - 7 * spring(s, SPILL + 0.85))}`,
      opacity: visit(s, SPILL + 0.85, 0.25),
    };
  }
  return parts;
}

/** B1: the dots grow comet tails, and each corner spills a bead that spirals into the hub. */
export const RotorFramePlayful = createCapabilityIcon({
  name: "RotorFramePlayful",
  rest: FRAME_REST,
  pose,
  art: (part) => (
    <FrameArt
      part={part}
      over={QUARTERS.map((q) => (
        <g key={q}>
          {TAIL.map((r, k) => (
            <circle key={r} {...part(`tail${q}-${k}`)} r={r} className={styles.toneFill} />
          ))}
          <path {...part(`tick${q}`)} d="M0 0V-5" className={styles.toneLine} strokeWidth="2.4" />
          <circle
            {...part(`bead${q}`)}
            r="3.2"
            className={q % 2 === 0 ? styles.sprayFill : styles.toneFill}
          />
        </g>
      ))}
    />
  ),
});
