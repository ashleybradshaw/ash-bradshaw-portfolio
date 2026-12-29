"use client";

import {
  gearPath,
  move,
  scale,
  smooth,
  snap,
  spring,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { Bar, Pin, barPose } from "./parts";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const BARS = Array.from({ length: 9 }, (_, i) => ({ i, x: (i - 4) * 20 }));
const LEFT = 2;
const RIGHT = 6;
const ARM = 40;
const PIVOT_Y = -58;
const REACH = 11;
const RAIL_Y = 86;

const BEAT = 0.9;
const TEETH = 12;
const TURNAROUND = (BARS.length - 1) * 2;

const near = (i: number, peak: number) => Math.exp(-(((i - peak) / 1.35) ** 2));

/** Beam position, -1 to 1. It tips to the other side on every beat. */
function rock(t: number) {
  const beat = Math.floor(t / BEAT);
  const from = beat % 2 === 0 ? -1 : 1;
  return from * (1 - 2 * spring(t - beat * BEAT));
}

/** The rail marker steps one bar every second beat, then walks back. */
function markerAt(step: number) {
  const k = ((step % TURNAROUND) + TURNAROUND) % TURNAROUND;
  return k < BARS.length ? k : TURNAROUND - k;
}

function pose(t: number): Pose {
  const tip = rock(t);
  const beat = Math.floor(t / BEAT);
  const step = Math.floor(beat / 2);
  const sinceStep = t - step * 2 * BEAT;
  const from = markerAt(step - 1);
  const to = markerAt(step);

  const parts: Pose = {
    beam: { transform: `${move(0, PIVOT_Y)} ${turn((Math.asin((tip * REACH) / ARM) * 180) / Math.PI)}` },
    wheel: { transform: `${move(0, PIVOT_Y)} ${turn((beat + snap(t - beat * BEAT)) * (360 / TEETH))}` },
    pinLeft: { transform: move(-ARM, PIVOT_Y - tip * REACH) },
    pinRight: { transform: move(ARM, PIVOT_Y + tip * REACH) },
    lensLeft: { transform: scale(1, 1 + (tip * REACH) / -PIVOT_Y) },
    lensRight: { transform: scale(1, 1 - (tip * REACH) / -PIVOT_Y) },
    marker: { transform: move((from + (to - from) * snap(sinceStep) - 4) * 20, RAIL_Y) },
  };

  for (const { i, x } of BARS) {
    // Pinned bars move with the beam. Their neighbours follow a moment later.
    const left = rock(t - Math.abs(i - LEFT) * 0.07);
    const right = -rock(t - Math.abs(i - RIGHT) * 0.07);
    const half =
      12 +
      near(i, LEFT) * (-PIVOT_Y - 12 + left * REACH) +
      near(i, RIGHT) * (-PIVOT_Y - 12 + right * REACH);
    Object.assign(parts, barPose(`bar${i}`, x, half), barPose(`lit${i}`, x, half));
    parts[`lit${i}`] = {
      opacity: (i === to ? snap(sinceStep) : 0) + (i === from ? 1 - smooth(sinceStep, 0, 0.8) : 0),
    };
  }
  return parts;
}

/** A: a walking beam tips on every beat and the bars under each end trade height. */
export const SignalBeam = createCapabilityIcon({
  name: "SignalBeam",
  rest: BEAT * 6.95,
  pose,
  art: (part) => (
    <>
      <path className={styles.guide} d={`M-92 0H92M-80 ${RAIL_Y}H80`} />
      {[-ARM, ARM].map((x) => (
        <g key={x} transform={move(x, 0)}>
          <path
            {...part(x < 0 ? "lensLeft" : "lensRight")}
            className={x < 0 ? styles.sprayTint : styles.toneTint}
            fillOpacity="0.6"
            d="M-52 0C-26-6-20-64 0-64S26-6 52 0C26 6 20 64 0 64S-26 6-52 0Z"
          />
        </g>
      ))}
      {BARS.map(({ i }) => (
        <g key={i}>
          <Bar
            part={part}
            name={`bar${i}`}
            width={4}
            className={i === LEFT || i === RIGHT ? styles.inkFill : styles.stoneFill}
          />
          <g {...part(`lit${i}`)}>
            <Bar part={part} name={`lit${i}`} width={4} className={styles.toneFill} />
          </g>
        </g>
      ))}
      <g {...part("wheel")}>
        <path className={styles.stoneFill} d={gearPath(TEETH, 2.5)} />
        <circle r="8.5" className={styles.creamFill} />
      </g>
      <g {...part("beam")}>
        <path d={`M${-ARM} 0H${ARM}`} className={styles.sprayLine} strokeWidth="3" />
      </g>
      <g transform={move(0, PIVOT_Y)}>
        <Pin ring={styles.inkLine} r={5} />
      </g>
      <g {...part("pinLeft")}>
        <Pin ring={styles.sprayLine} r={6.4} />
      </g>
      <g {...part("pinRight")}>
        <Pin ring={styles.sprayLine} r={6.4} />
      </g>
      <g {...part("marker")}>
        <circle r="3.6" className={styles.toneFill} />
      </g>
    </>
  ),
});
