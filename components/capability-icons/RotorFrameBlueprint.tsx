"use client";

import {
  engage,
  lerp,
  linear,
  move,
  present,
  trace,
  travel,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { QUARTERS } from "./RotorFrame";
import { Datum, Dimension, Drawn, Sweep, dimensionPose, rulePath, sweepPose } from "./drafting";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./drafting.module.css";

const FRAME = 70;
const WIDTH = 5;
const REAR = Array.from({ length: 8 }, (_, i) => i * 45 + 22.5);

/** Seconds. Rests on the rotor until DRAW, and on the frame from CLEAR to FOLD. */
const TIMES = { loop: 9.6, draw: 0.8, turn: 1.6, unfold: 2.7, lock: 3.95, clear: 4.6, fold: 6.8 };

function pose(t: number): Pose {
  const { loop, draw, turn: turning, unfold, lock, clear, fold } = TIMES;
  const s = t % loop;
  const quarter = travel(s, turning, 1);
  const spin = 180 * Math.floor(t / loop) + 90 * quarter + 90 * travel(s, fold + 0.7, 1.1);
  const slide = travel(s, unfold, 0.9) - travel(s, fold + 0.2, 0.9);
  const pivot = travel(s, unfold + 0.3, 0.9) - travel(s, fold, 0.9);
  const rear = 1 - linear(s, unfold, 0.4) + linear(s, fold + 0.9, 0.4);

  const parts: Pose = {
    square: { draw: trace(s, draw, clear, 0.8) },
    corners: { draw: trace(s, draw + 0.3, clear, 0.8) },
    rotor: { transform: turn(spin) },
    rear: { transform: turn(-spin / 2), opacity: rear },
    ...sweepPose("quarter", turn(0), quarter, 90, present(s, turning, unfold)),
    ...sweepPose(
      "pivot",
      move(0, -FRAME * pivot),
      (1 + pivot) / 2,
      90,
      present(s, unfold + 0.2, lock + 0.1),
    ),
    ...dimensionPose("width", move(0, 101), FRAME * slide, present(s, unfold, clear)),
  };
  const set = engage(s, lock) - travel(s, fold, 0.6);
  for (const q of QUARTERS) {
    parts[`upright${q}`] = { transform: move(FRAME * slide, 0) };
    parts[`level${q}`] = { transform: `${move(0, -FRAME * pivot)} ${turn(45 + 45 * pivot)}` };
    parts[`mark${q}`] = { transform: move(0, -lerp(88, FRAME, set)) };
  }
  return parts;
}

/** C1: a square is set out, then the blades slide and pivot on to its lines as a mitred frame. */
export const RotorFrameBlueprint = createCapabilityIcon({
  name: "RotorFrameBlueprint",
  rest: 6,
  pose,
  art: (part) => (
    <g className={styles.sheet}>
      <Drawn
        part={part}
        name="square"
        d="M-70-106V106M70 106V-106M-106 70H106M106-70H-106"
        strokes={4}
        className={styles.hair}
      />
      <Drawn
        part={part}
        name="corners"
        d="M-98-98L98 98M98-98L-98 98"
        strokes={2}
        className={`${styles.hair} ${styles.fine}`}
      />
      <g {...part("rear")}>
        <g className={styles.fine}>
          {REAR.map((angle) => (
            <path key={angle} d="M-3-16L-5-60H5L3-16Z" transform={turn(angle)} className={styles.hair} />
          ))}
        </g>
      </g>
      <Dimension part={part} name="width" reach={20} />
      <Sweep part={part} name="quarter" r={99} range={90} />
      <g {...part("rotor")}>
        {QUARTERS.map((q) => (
          <g key={q} transform={turn(q * 90)}>
            <path
              {...part(`upright${q}`)}
              d={rulePath(14, FRAME, WIDTH)}
              className={`${styles.inkFill} ${styles.medium}`}
            />
          </g>
        ))}
        {QUARTERS.map((q) => (
          <g key={q} transform={turn(q * 90)}>
            <path
              {...part(`level${q}`)}
              d={rulePath(14, FRAME, -WIDTH)}
              className={`${styles.paper} ${styles.medium}`}
            />
          </g>
        ))}
      </g>
      <Sweep part={part} name="pivot" r={30} range={90} />
      {QUARTERS.map((q) => (
        <g key={q} transform={turn(q * 90)}>
          <path {...part(`mark${q}`)} d="M-5 0H5M0-5V5" className={styles.medium} />
        </g>
      ))}
      <Datum r={10} />
    </g>
  ),
});
