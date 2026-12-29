"use client";

import {
  engage,
  lerp,
  linear,
  move,
  present,
  ringPath,
  dialTicks,
  scale,
  trace,
  travel,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { BARS, FINDINGS, RADIUS, bendRow, envelope, rank } from "./SignalDial";
import { Datum, Dimension, Drawn, Sweep, dimensionPose, sweepPose } from "./drafting";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./drafting.module.css";

/** Seconds. Rests on the waveform until DRAW, and on the dial from CLEAR to OPEN. */
const TIMES = { loop: 9.8, draw: 0.8, curl: 2, lock: 3.7, sweep: 4.05, clear: 5.2, open: 7.3 };
const FIRST = bendRow(BARS[0], 1).angle;
const LAST = bendRow(BARS[BARS.length - 1], 1).angle;
const AXIS = bendRow(FINDINGS[0], 1).angle;

function pose(t: number): Pose {
  const { loop, draw, curl, lock, sweep, clear, open } = TIMES;
  const s = t % loop;
  const bend = travel(s, curl, 1.5) - travel(s, open + 0.3, 1.4);
  const reading = engage(s, lock + 0.2) - linear(s, open, 0.3);

  const parts: Pose = {
    // Already on the sheet at the start, wiped with the rest, then drawn again on the way back.
    datum: { draw: s < open ? 1 + linear(s, clear, 0.45) : linear(s, open, 0.6) },
    upright: { draw: trace(s, draw + 0.1, clear) },
    pitch: { draw: trace(s, draw + 0.25, clear, 0.9) },
    slots: { draw: trace(s, draw + 0.75, lock + 0.3, 0.4) },
    dial: { draw: trace(s, lock - 0.3, open, 0.9) },
    link: { transform: scale(reading, 1), opacity: Math.min(1, reading * 4) },
    focus: { transform: scale(lerp(1.35, 1, reading)), opacity: Math.min(1, reading) },
    ...sweepPose("half", turn(AXIS), travel(s, sweep, 0.8), 180, present(s, sweep, clear)),
  };

  for (const i of BARS) {
    const { x, y, angle } = bendRow(i, bend, bend ** 2);
    const finding = FINDINGS.includes(i);
    const quiet = engage(s, lock + rank(i) * 0.09) - travel(s, open + 0.4, 1.3);
    const wave = 6 + 58 * envelope(i) * (1 - 0.66 * bend);
    parts[`bar${i}`] = {
      transform: `${move(x, y)} ${turn(angle)} ${scale(1, lerp(wave, finding ? 16 : 3.5, quiet))}`,
    };
  }

  // The dimension is tied to both findings, so it reads their distance all the way round.
  const [a, b] = FINDINGS.map((i) => bendRow(i, bend, bend ** 2));
  const slope = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return {
    ...parts,
    ...dimensionPose(
      "span",
      `${move((a.x + b.x) / 2, (a.y + b.y) / 2)} ${turn(slope)} ${move(0, 88)}`,
      Math.hypot(b.x - a.x, b.y - a.y) / 2,
      present(s, draw + 0.5, sweep - 0.1),
    ),
  };
}

/** C1: a pitch circle is drawn, the waveform wraps on to it, and the findings are measured. */
export const SignalDialBlueprint = createCapabilityIcon({
  name: "SignalDialBlueprint",
  rest: 6.4,
  pose,
  art: (part) => (
    <g className={styles.sheet}>
      <Drawn part={part} name="datum" d="M-106 0H106" className={styles.hair} />
      <Drawn part={part} name="upright" d="M0-106V106" className={styles.hair} />
      <Drawn part={part} name="pitch" d={ringPath(RADIUS)} className={styles.hair} />
      <Drawn
        part={part}
        name="slots"
        d={dialTicks(38, 80, FIRST, LAST, BARS.length)}
        strokes={BARS.length}
        className={`${styles.hair} ${styles.fine}`}
      />
      <Dimension part={part} name="span" reach={78} />
      <Sweep part={part} name="half" r={94} range={180} />
      <Drawn part={part} name="dial" d={ringPath(RADIUS, AXIS)} className={styles.medium} />
      <g transform={turn(AXIS + 90)}>
        <path {...part("link")} d={`M${-RADIUS} 0H${RADIUS}`} className={styles.live} />
      </g>
      {BARS.map((i) => {
        const finding = FINDINGS.includes(i);
        const width = finding ? 6 : 3.4;
        return (
          <rect
            key={i}
            {...part(`bar${i}`)}
            x={-width / 2}
            y="-1"
            width={width}
            height="2"
            className={envelope(i) > 0.4 ? styles.inkFill : styles.stoneFill}
          />
        );
      })}
      <g {...part("focus")}>
        <Datum />
      </g>
    </g>
  ),
});
