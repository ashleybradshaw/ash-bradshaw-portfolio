"use client";

import type { ReactNode } from "react";
import {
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
import { CropMarks, cropPose } from "./parts";
import { createCapabilityIcon, type Part } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const CARD = 72;
const SPACING = 40;

/** Seconds. The loop rests on the stack until SQUEEZE, on the grid, and on the card before RELAX. */
export const REGISTER = {
  loop: 7.8,
  squeeze: 0.8,
  deal: 1.25,
  stack: 3.35,
  click: 0.14,
  lock: 3.85,
  relax: 6,
} as const;

/**
 * Back to front. Each plate has a place in the loose stack, a tile in the grid,
 * and a resting offset and size once everything is in register.
 */
export const PLATES = [
  { stack: -27, grid: [-1, -1], tilt: -24, settle: 0, size: 1.5 },
  { stack: -9, grid: [1, -1], tilt: 24, settle: 6, size: 1.2 },
  { stack: 9, grid: [-1, 1], tilt: -24, settle: -0.5, size: 1.2 },
  { stack: 27, grid: [1, 1], tilt: 24, settle: -7, size: 1.2 },
] as const;

const FRONT = PLATES.length - 1;

/** Where a plate is, and how far it has grown into register. */
function plateAt(i: number, s: number) {
  const { squeeze, deal, stack: stacked, click, relax } = REGISTER;
  const { stack, grid, settle: rest } = PLATES[i];
  // The front plate leads the deal. The back plate leads the stack.
  const dealt = settle(s, deal + (FRONT - i) * 0.13);
  const landed = (i === FRONT ? settle : snap)(s, stacked + i * click);
  const loosened = settle(s, relax + (FRONT - i) * 0.1);
  const press = 1 - 0.14 * (smooth(s, squeeze, 0.4) - smooth(s, deal, 0.3));
  const loose = stack * press * (1 - dealt + loosened);
  const spread = SPACING * (dealt - landed);
  const home = landed - loosened;
  return {
    x: loose + grid[0] * spread,
    y: loose + grid[1] * spread + rest * home,
    home,
  };
}

export function registerPose(t: number): Pose {
  const { loop, deal, lock, relax } = REGISTER;
  const s = t % loop;
  const locked = settle(s, lock) - settle(s, relax);

  const parts: Pose = {
    ...cropPose(lerp(92, 68, locked)),
    detail: { opacity: 1 - smooth(s, lock - 0.3) + smooth(s, relax + 0.3) },
  };
  PLATES.forEach(({ tilt, size }, i) => {
    const { x, y, home } = plateAt(i, s);
    const swing = sin(180 * smooth(s, deal + (FRONT - i) * 0.13, 0.55));
    parts[`plate${i}`] = {
      transform: `${move(x, y)} ${turn(tilt * swing)} ${scale(lerp(1, size, home))}`,
    };
  });

  // The target hangs back a little when its plate moves off, then catches up.
  const now = plateAt(FRONT, s);
  const before = plateAt(FRONT, Math.max(0, s - 0.05));
  parts.focus = {
    transform: `${move((before.x - now.x) * 0.45, (before.y - now.y) * 0.45)} ${scale(
      0.85 + 0.3 * (spring(s, lock) - smooth(s, relax)),
    )}`,
  };
  return parts;
}

const plate = { x: -CARD / 2, y: -CARD / 2, width: CARD, height: CARD, rx: 13 };

export function RegisterArt({
  part,
  under,
  onFront,
  over,
}: {
  part: Part;
  under?: ReactNode;
  onFront?: ReactNode;
  over?: ReactNode;
}) {
  return (
    <>
      <path className={styles.guide} d="M0-92V-78M0 78V92M-92 0H-78M78 0H92" />
      <CropMarks part={part} arm={15} />
      {under}
      <g {...part("plate0")}>
        <rect {...plate} className={styles.toneTint} fillOpacity="0.6" />
      </g>
      <g {...part("plate1")}>
        <rect {...plate} className={styles.spraySoft} fillOpacity="0.92" />
      </g>
      <g {...part("plate2")}>
        <rect {...plate} className={styles.sprayMid} fillOpacity="0.92" />
        <g {...part("detail")}>
          <path d="M-6 0H6M0-6V6" className={styles.creamLine} strokeWidth="2.2" />
        </g>
      </g>
      <g {...part("plate3")}>
        <rect {...plate} className={styles.sprayFill} fillOpacity="0.95" />
        {onFront}
        <g {...part("focus")}>
          <circle r="14.5" fill="none" className={styles.creamLine} strokeWidth="1.6" strokeOpacity="0.5" />
          <circle r="8.5" fill="none" className={styles.creamLine} strokeWidth="2.4" />
          <circle r="3.2" className={styles.creamFill} />
        </g>
      </g>
      {over}
    </>
  );
}

export const REGISTER_REST = 5.7;

/** B: loose plates deal out to a grid, then click into register as one card. */
export const LayersRegister = createCapabilityIcon({
  name: "LayersRegister",
  rest: REGISTER_REST,
  pose: registerPose,
  art: (part) => <RegisterArt part={part} />,
});
