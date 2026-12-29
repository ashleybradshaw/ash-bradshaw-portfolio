"use client";

import {
  cos,
  move,
  natural,
  sin,
  strike,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { DotRing, Pin } from "./parts";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

/** Each disc is half the size of the one it rolls inside. */
const RING = 84;
const DISC = RING / 2;
const PUPIL = DISC / 2;

const LOOP = 8;
const QUARTER = LOOP / 4;
/** Crosshair ticks in the order the pins reach them: right, bottom, left, top. */
const TICKS = [0, 1, 2, 3];

function pose(t: number): Pose {
  // The disc hurries into each tick and lingers between them.
  const roll = (t / LOOP) * 360 + 9 * natural(t, QUARTER);
  const reached = Math.floor(t / QUARTER);

  const parts: Pose = {
    disc: { transform: `${move(DISC * cos(roll), DISC * sin(roll))} ${turn(-roll)}` },
    pupil: { transform: `${move(PUPIL * cos(roll), PUPIL * sin(roll))} ${turn(-roll * 3)}` },
    pinAcross: { transform: move(RING * cos(roll), 0) },
    pinDown: { transform: move(0, RING * sin(roll)) },
  };
  for (const tick of TICKS) {
    const struck = tick === ((reached % 4) + 4) % 4;
    parts[`tick${tick}`] = {
      transform: move(struck ? 10 * strike(t - reached * QUARTER) : 0, 0),
    };
  }
  return parts;
}

/** A: a disc rolls round a ring twice its size, so its pins travel in straight lines. */
export const LensCouple = createCapabilityIcon({
  name: "LensCouple",
  rest: LOOP * 0.625,
  pose,
  art: (part) => (
    <>
      <circle r={RING} className={styles.stoneTint} />
      <path className={styles.guide} d="M-84 0H84M0-84V84" />
      <DotRing r={RING} count={48} className={styles.stoneLine} size={2} />
      {TICKS.map((tick) => (
        <g key={tick} transform={turn(tick * 90)}>
          <g {...part(`tick${tick}`)}>
            <path
              d="M94 0H104"
              className={tick % 2 === 0 ? styles.sprayLine : styles.toneLine}
              strokeWidth="3"
            />
          </g>
        </g>
      ))}
      <g {...part("disc")}>
        <circle r={DISC} className={styles.toneTint} />
        <DotRing r={DISC} count={24} className={styles.inkLine} size={2} />
        <path d={`M${-DISC} 0H${DISC}`} className={styles.stoneLine} strokeWidth="2.6" />
      </g>
      <g {...part("pupil")}>
        <circle r={PUPIL} className={styles.inkFill} />
        <circle cx="11" r="3.6" className={styles.creamFill} />
      </g>
      <g {...part("pinAcross")}>
        <Pin ring={styles.sprayLine} r={5.6} />
      </g>
      <g {...part("pinDown")}>
        <Pin ring={styles.toneLine} r={5.6} />
      </g>
    </>
  ),
});
