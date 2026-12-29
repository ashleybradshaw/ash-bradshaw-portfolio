"use client";

import {
  engage,
  lerp,
  linear,
  move,
  present,
  ringPath,
  scale,
  trace,
  travel,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { Datum, Drawn, Sweep, sweepPose } from "./drafting";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./drafting.module.css";

const PETAL = 40;
/** Opposite circles share a ring of the target, so six circles resolve into three. */
const RINGS = [
  { radius: 78, weight: styles.stone },
  { radius: 52, weight: styles.medium },
  { radius: 26, weight: styles.heavy },
];
const CIRCLES = [0, 1, 2, 3, 4, 5].map((i) => ({ i, angle: i * 60, ...RINGS[i % 3] }));

/** Seconds. Rests on the rosette until DRAW, and on the target from CLEAR to OPEN. */
const TIMES = { loop: 9, draw: 0.8, close: 2, lock: 3.6, clear: 4.3, open: 6.5 };

function pose(t: number): Pose {
  const { loop, draw, close, lock, clear, open } = TIMES;
  const s = t % loop;
  const closing = travel(s, close, 1.5);
  const closed = closing - travel(s, open, 1.5);
  const twist = 120 * Math.floor(t / loop) + 60 * closing + 60 * travel(s, open, 1.5);
  const distance = PETAL * (1 - closed);
  const locked = engage(s, lock) - linear(s, open, 0.3);
  const reach = distance + lerp(PETAL, 26, closed);

  const parts: Pose = {
    axes: { draw: trace(s, draw, clear, 0.8) },
    locus: { draw: trace(s, draw + 0.4, lock, 0.8) },
    centres: { opacity: present(s, draw + 0.8, lock) },
    rosette: { transform: turn(twist) },
    radius: { opacity: present(s, close - 0.2, clear) },
    "radius-line": { transform: scale(1, reach) },
    "radius-end": { transform: move(0, -reach) },
    ticks: { draw: trace(s, lock, open, 0.25) },
    focus: { opacity: Math.min(1, locked), transform: scale(lerp(1.35, 1, locked)) },
    ...sweepPose("twist", turn(0), closing, 60, present(s, close, clear)),
  };
  for (const { i, radius } of CIRCLES) {
    parts[`circle${i}`] = {
      transform: `${move(0, -distance)} ${scale(lerp(PETAL, radius, closed) / PETAL)}`,
    };
    parts[`centre${i}`] = { transform: move(0, -distance) };
  }
  return parts;
}

/** C1: six compass circles slide down their axes and pair up as the three rings of a target. */
export const LensIrisBlueprint = createCapabilityIcon({
  name: "LensIrisBlueprint",
  rest: 5.6,
  pose,
  art: (part) => (
    <g className={styles.sheet}>
      <Drawn
        part={part}
        name="axes"
        d="M0 108V-108M-93.5 54L93.5-54M-93.5-54L93.5 54"
        strokes={3}
        className={styles.hair}
      />
      <Drawn part={part} name="locus" d={ringPath(PETAL)} className={`${styles.hair} ${styles.fine}`} />
      <Sweep part={part} name="twist" r={98} range={60} />
      <Drawn
        part={part}
        name="ticks"
        d="M0-88V-100M88 0H100M0 88V100M-88 0H-100"
        strokes={4}
        className={styles.medium}
      />
      <g {...part("rosette")}>
        {CIRCLES.map(({ i, angle, weight }) => (
          <g key={i} transform={turn(angle)}>
            <circle {...part(`circle${i}`)} r={PETAL} className={`${weight} ${styles.rigid}`} />
          </g>
        ))}
        <g {...part("centres")}>
          {CIRCLES.map(({ i, angle }) => (
            <g key={i} transform={turn(angle)}>
              <path {...part(`centre${i}`)} d="M-4 0H4M0-4V4" className={styles.medium} />
            </g>
          ))}
        </g>
        <g {...part("radius")}>
          <g transform={turn(120)}>
            <path {...part("radius-line")} d="M0 0V-1" className={styles.live} />
            <g {...part("radius-end")}>
              <path d="M0 0L-2.8 9H2.8Z" className={styles.liveFill} />
            </g>
          </g>
        </g>
      </g>
      <g {...part("focus")}>
        <Datum />
      </g>
    </g>
  ),
});
