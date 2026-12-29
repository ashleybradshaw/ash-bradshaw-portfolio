"use client";

import type { ReactNode } from "react";
import {
  cos,
  lerp,
  move,
  scale,
  settle,
  sin,
  smooth,
  snap,
  spring,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { DotRing } from "./parts";
import { createCapabilityIcon, type Part } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const PETAL = 40;
/**
 * Back to front. Each disc has a place in the rosette and a radius in the target.
 * Opposite petals share a tint, so the rosette stays balanced.
 */
export const DISCS = [
  { angle: 0, radius: 82, tint: styles.toneTint, alpha: 0.75 },
  { angle: 180, radius: 69, tint: styles.toneFill, alpha: 0.26 },
  { angle: 60, radius: 56, tint: styles.spraySoft, alpha: 0.62 },
  { angle: 240, radius: 44, tint: styles.spraySoft, alpha: 0.78 },
  { angle: 120, radius: 33, tint: styles.sprayFill, alpha: 0.36 },
  { angle: 300, radius: 23, tint: styles.sprayFill, alpha: 0.46 },
] as const;
const TICKS = [0, 90, 180, 270];

/** Seconds. The loop rests on the rosette until WIND, and on the target before OPEN. */
export const IRIS = {
  loop: 8,
  wind: 0.9,
  focus: 1.7,
  lock: 2.75,
  open: 5.3,
} as const;

export function irisPose(t: number): Pose {
  const { loop, wind, focus, lock, open } = IRIS;
  const s = t % loop;
  // Each loop carries on from the last turn, so the overlaps never change order.
  const twist =
    240 * Math.floor(t / loop) -
    14 * smooth(s, wind, 0.8) +
    134 * smooth(s, focus, 1.2) +
    120 * smooth(s, open + 0.2, 1.7);
  const locked = snap(s, lock) - smooth(s, open);

  const parts: Pose = {
    rosette: { transform: turn(twist) },
    track: { transform: turn(-twist / 2) },
    pupil: { transform: scale(lerp(0.6, 1, spring(s, lock - 0.1) - smooth(s, open, 0.5))) },
    glint: { transform: scale(locked) },
  };
  DISCS.forEach(({ angle, radius }, i) => {
    // The outer disc leads in. The inner disc leads out.
    const closed = settle(s, focus + 0.15 + i * 0.11) - settle(s, open + 0.1 + (5 - i) * 0.11);
    const distance = PETAL * (1 - closed);
    parts[`disc${i}`] = {
      transform: `${move(distance * cos(angle), distance * sin(angle))} ${scale(lerp(PETAL, radius, closed) / PETAL)}`,
    };
  });
  TICKS.forEach((angle, i) => {
    const pull = settle(s, lock + i * 0.05) - settle(s, open + i * 0.05);
    parts[`tick${angle}`] = { transform: move(lerp(10, 0, pull), 0) };
  });
  return parts;
}

export function IrisArt({
  part,
  over,
}: {
  part: Part;
  over?: ReactNode;
}) {
  return (
    <>
      <g {...part("track")}>
        <DotRing r={92} count={60} className={styles.toneLine} size={1.6} />
      </g>
      {TICKS.map((angle) => (
        <g key={angle} transform={turn(angle)}>
          <path
            {...part(`tick${angle}`)}
            d="M89 0H100"
            className={styles.sprayLine}
            strokeWidth="2.8"
          />
        </g>
      ))}
      <g {...part("rosette")}>
        {DISCS.map(({ radius, tint, alpha }, i) => (
          <circle key={radius} {...part(`disc${i}`)} r={PETAL} className={tint} fillOpacity={alpha} />
        ))}
      </g>
      {over}
      <g {...part("pupil")}>
        <circle r="14" className={styles.sprayFill} />
        <circle {...part("glint")} r="4.2" className={styles.creamFill} />
      </g>
    </>
  );
}

export const IRIS_REST = 5;

/** B: six equal discs turn as a rosette, then twist shut into one clear target. */
export const LensIris = createCapabilityIcon({
  name: "LensIris",
  rest: IRIS_REST,
  pose: irisPose,
  art: (part) => <IrisArt part={part} />,
});
