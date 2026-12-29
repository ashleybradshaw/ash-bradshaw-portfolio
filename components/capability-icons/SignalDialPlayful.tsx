"use client";

import {
  cos,
  lerp,
  move,
  sin,
  smooth,
  spring,
  visit,
  type Pose,
} from "@/lib/capabilityIconMotion";
import {
  DIAL,
  DIAL_REST,
  DialArt,
  FINDINGS,
  LINE_STEP,
  barHeight,
  dialPose,
  rank,
} from "./SignalDial";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

/** The surfer and two smaller dots that trail it. */
const SURFERS = [3.6, 2.8, 2.2];
const SPECKS = [0, 2, 6, 8, 10, 14];

const { loop, ripple, curl, lock } = DIAL;
const LANDING = lock + 0.25;

/** Rides the wave, hops the first pin, leaves from the second, circles and lands in the middle. */
function surf(s: number) {
  const along = lerp(0, FINDINGS[1], smooth(s, ripple, curl - ripple - 0.1));
  const hop = 13 * Math.max(...FINDINGS.map((pin) => Math.exp(-((along - pin) ** 2))));
  const x = (along - 7.5) * LINE_STEP;
  const y = -barHeight(along, Math.min(s, curl - 0.2)) - 9 - hop;

  const flight = smooth(s, curl - 0.1, 0.9);
  const angle = -50 + 400 * smooth(s, curl, LANDING - curl);
  const radius = 17 * (1 - smooth(s, LANDING - 0.4));
  return move(
    lerp(x, radius * cos(angle), flight),
    lerp(y, radius * sin(angle), flight) - 14 * sin(180 * flight),
  );
}

function pose(t: number): Pose {
  const s = t % loop;
  const parts = dialPose(t);

  SURFERS.forEach((_, k) => {
    const late = s - k * 0.075;
    parts[`surfer${k}`] = {
      transform: surf(late),
      opacity: visit(late, ripple + 0.05, LANDING - ripple - 0.25, 0.2),
    };
  });
  for (const i of SPECKS) {
    const at = lock + rank(i) * 0.08;
    parts[`speck${i}`] = {
      transform: `${parts[`bar${i}`].transform} ${move(0, -18 - 16 * smooth(s, at, 0.7))}`,
      opacity: visit(s, at, 0.2, 0.5),
    };
  }
  for (const i of FINDINGS) {
    parts[`spark${i}`] = {
      transform: `${parts[`bar${i}`].transform} ${move(0, -22 - 7 * spring(s, lock))}`,
      opacity: visit(s, lock, 0.35),
    };
  }
  return parts;
}

/** B1: a dot surfs the wave, circles as the dial closes and lands as its centre. */
export const SignalDialPlayful = createCapabilityIcon({
  name: "SignalDialPlayful",
  rest: DIAL_REST,
  pose,
  art: (part) => (
    <DialArt
      part={part}
      over={
        <>
          {SPECKS.map((i) => (
            <circle key={i} {...part(`speck${i}`)} r="2.4" className={styles.toneFill} />
          ))}
          {FINDINGS.map((i) => (
            <path
              key={i}
              {...part(`spark${i}`)}
              d="M-7 3L-10.5 0M0 0V-5M7 3L10.5 0"
              fill="none"
              className={styles.toneLine}
              strokeWidth="2.2"
            />
          ))}
          {SURFERS.map((r, k) => (
            <circle key={r} {...part(`surfer${k}`)} r={r} className={styles.toneFill} />
          ))}
        </>
      }
    />
  ),
});
