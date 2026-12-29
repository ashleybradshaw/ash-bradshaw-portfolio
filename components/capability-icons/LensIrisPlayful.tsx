"use client";

import {
  cos,
  lerp,
  move,
  scale,
  sin,
  smooth,
  snap,
  spring,
  turn,
  visit,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { IRIS, IRIS_REST, IrisArt, irisPose } from "./LensIris";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const { loop, focus, lock, open } = IRIS;
/** A leader and its carriages, largest first. */
const TRAIN = [4, 3.2, 2.7, 2.2, 1.8];
const SPARKS = [45, 135, 225, 315];
const DEPART = focus + 0.1;
const ARRIVE = lock + 1;

const trainAngle = (s: number) => -150 + 420 * smooth(s, DEPART, ARRIVE - DEPART);
/** Squeezed out from the middle of the rosette on to the dotted track. */
const trainRadius = (s: number) => lerp(66, 92, spring(s, DEPART));

function pose(t: number): Pose {
  const s = t % loop;
  const parts = irisPose(t);

  TRAIN.forEach((_, k) => {
    const late = s - k * 0.055;
    parts[`train${k}`] = {
      transform: `${turn(trainAngle(late))} ${move(trainRadius(late), 0)}`,
      opacity: visit(late, DEPART, ARRIVE - DEPART - 0.35, 0.3),
    };
  });

  // The eye follows the leader round, then blinks once and looks straight ahead.
  const watching = smooth(s, lock, 0.2) - spring(s, ARRIVE - 0.15);
  const blink = snap(s, ARRIVE + 0.05) - smooth(s, ARRIVE + 0.17, 0.2);
  const gaze = trainAngle(s);
  parts.glint.transform = `${move(6 * watching * cos(gaze), 6 * watching * sin(gaze))} ${parts.glint.transform}`;
  parts.pupil.transform += ` ${scale(1, 1 - 0.88 * blink)}`;

  SPARKS.forEach((angle, i) => {
    const at = open + 0.25 + i * 0.05;
    parts[`spark${i}`] = {
      transform: `${turn(angle)} ${move(lerp(88, 104, spring(s, at)), 0)}`,
      opacity: visit(s, at, 0.2, 0.5),
    };
  });
  return parts;
}

/** B1: a train of beads laps the track, the eye follows it, then blinks and settles. */
export const LensIrisPlayful = createCapabilityIcon({
  name: "LensIrisPlayful",
  rest: IRIS_REST,
  pose,
  art: (part) => (
    <IrisArt
      part={part}
      over={
        <>
          {SPARKS.map((angle, i) => (
            <circle key={angle} {...part(`spark${i}`)} r="2.6" className={styles.toneFill} />
          ))}
          {TRAIN.map((r, k) => (
            <circle
              key={r}
              {...part(`train${k}`)}
              r={r}
              className={k === 0 ? styles.sprayFill : styles.toneFill}
            />
          ))}
        </>
      }
    />
  ),
});
