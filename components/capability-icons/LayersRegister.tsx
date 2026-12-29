"use client";

import {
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
import { CropMarks, Plate, cropPose } from "./parts";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const CARD = 72;
const HALF = CARD / 2;
const SPACING = 40;

const LOOP = 8.4;
const DEAL = 2.4;
const STACK = 4;
const CLICK = 0.13;
const RELAX = 6.6;

/**
 * Back to front. Each plate has a place in the loose stack, a tile in the grid,
 * and a resting offset and size once everything is in register.
 */
const PLATES = [
  { stack: -27, grid: [-1, -1], tilt: -24, settle: 0, size: 1.5 },
  { stack: -9, grid: [1, -1], tilt: 24, settle: 2, size: 1.2 },
  { stack: 9, grid: [-1, 1], tilt: -24, settle: -3, size: 1.2 },
  { stack: 27, grid: [1, 1], tilt: 24, settle: -6, size: 1.2 },
] as const;

function pose(t: number): Pose {
  const s = t % LOOP;
  const relax = smooth(s, RELAX, 1.1);
  const locked = snap(s, STACK + CLICK * 3) - relax;
  const drift = 1 + 0.12 * natural(s, DEAL * 2) * (1 - smooth(s, DEAL - 0.4));

  const parts: Pose = {
    ...cropPose(lerp(92, 66, locked)),
    focus: { transform: scale(0.8 + 0.35 * (spring(s, STACK + CLICK * 3) - relax)) },
    detail: { opacity: 1 - locked },
  };

  PLATES.forEach(({ stack, grid, tilt, settle, size }, i) => {
    const dealt = spring(s, DEAL + i * 0.1);
    const home = snap(s, STACK + i * CLICK) - relax;
    const loose = stack * drift * (1 - dealt + relax);
    const spread = SPACING * (dealt - snap(s, STACK + i * CLICK)) * (1 - relax);
    parts[`plate${i}`] = {
      transform: [
        move(loose + grid[0] * spread, loose + grid[1] * spread + settle * home),
        turn(tilt * sin(180 * smooth(s, DEAL + i * 0.1, 0.5))),
        scale(lerp(1, size, home)),
      ].join(" "),
    };
  });
  return parts;
}

const card = { size: CARD, radius: 8 };
const box = { x: -HALF, y: -HALF, width: CARD, height: CARD, rx: card.radius };

/** B: loose plates deal out to a grid, then click into register as one card. */
export const LayersRegister = createCapabilityIcon({
  name: "LayersRegister",
  rest: 5.8,
  pose,
  art: (part) => (
    <>
      <path className={styles.guide} d="M0-92V-78M0 78V92M-92 0H-78M78 0H92" />
      <CropMarks part={part} arm={15} />
      <g {...part("plate0")}>
        <rect {...box} fill="none" className={styles.toneLine} strokeWidth="1.4" strokeDasharray="0.5 5" />
      </g>
      <g {...part("plate1")}>
        <Plate {...card} face={styles.toneTint} edge={styles.toneFill} line={styles.toneLine} />
      </g>
      <g {...part("plate2")}>
        <Plate {...card} face={styles.sprayTint} edge={styles.sprayFill} line={styles.sprayLine} />
        <g {...part("detail")}>
          <path d="M-6 0H6M0-6V6" className={styles.sprayLine} strokeWidth="1.8" />
        </g>
      </g>
      <g {...part("plate3")}>
        <rect {...box} className={`${styles.creamFill} ${styles.inkLine}`} strokeWidth="1.6" />
        <g {...part("focus")}>
          <circle r="14" fill="none" className={styles.toneLine} strokeWidth="1.6" />
          <circle r="8" fill="none" className={styles.inkLine} strokeWidth="2.2" />
          <circle r="3" className={styles.sprayFill} />
        </g>
      </g>
    </>
  ),
});
