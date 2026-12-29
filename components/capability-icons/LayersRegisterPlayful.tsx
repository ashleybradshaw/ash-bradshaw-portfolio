"use client";

import {
  cos,
  lerp,
  move,
  scale,
  sin,
  smooth,
  spring,
  strike,
  turn,
  visit,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { PLATES, REGISTER, REGISTER_REST, RegisterArt, registerPose } from "./LayersRegister";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const { loop, lock } = REGISTER;
const HOP = 0.3;
const FIRST_LANDING = 2.3;
const TILE = 40;
const EDGES = [0, 90, 180, 270];
const MOONS = [2.8, 2, 1.5];

const landing = (i: number) => FIRST_LANDING + i * HOP;

/** Drops on to the first tile, then hops across the grid to the target on the last one. */
function hopper(s: number) {
  let x = -TILE;
  let y = -TILE - 34 * (1 - smooth(s, FIRST_LANDING - 0.25, 0.25));
  PLATES.forEach(({ grid }, i) => {
    if (i === 0) return;
    const p = smooth(s, landing(i - 1) + 0.04, HOP - 0.04);
    x = lerp(x, grid[0] * TILE, p);
    y = lerp(y, grid[1] * TILE, p) - 17 * sin(180 * p);
  });
  return move(x, y);
}

function pose(t: number): Pose {
  const s = t % loop;
  const parts = registerPose(t);

  parts.hopper = {
    transform: hopper(s),
    opacity: visit(s, FIRST_LANDING - 0.25, landing(3) - FIRST_LANDING + 0.27, 0.12),
  };
  PLATES.forEach((_, i) => {
    parts[`plate${i}`].transform += ` ${scale(1 - 0.09 * strike(s, landing(i)))}`;
  });
  EDGES.forEach((angle, i) => {
    parts[`puff${i}`] = {
      transform: `${turn(angle)} ${move(0, -58 - 12 * spring(s, lock + i * 0.04))}`,
      opacity: visit(s, lock + i * 0.04, 0.3),
    };
  });
  MOONS.forEach((_, k) => {
    const angle = -90 + 400 * smooth(s, lock + 0.1 + k * 0.05, 1);
    parts[`moon${k}`] = {
      transform: move(24 * cos(angle), 24 * sin(angle)),
      opacity: visit(s, lock + 0.1 + k * 0.05, 0.7, 0.3),
    };
  });
  return parts;
}

/** B1: a dot hops from tile to tile, each one gives as it lands, and the stack puffs shut. */
export const LayersRegisterPlayful = createCapabilityIcon({
  name: "LayersRegisterPlayful",
  rest: REGISTER_REST,
  pose,
  art: (part) => (
    <RegisterArt
      part={part}
      onFront={MOONS.map((r, k) => (
        <circle key={r} {...part(`moon${k}`)} r={r} className={styles.creamFill} />
      ))}
      over={
        <>
          {EDGES.map((angle, i) => (
            <path
              key={angle}
              {...part(`puff${i}`)}
              d="M-7 2L-9-2M0 0V-6M7 2L9-2"
              fill="none"
              className={i % 2 === 0 ? styles.toneLine : styles.sprayLine}
              strokeWidth="2.2"
            />
          ))}
          <circle
            {...part("hopper")}
            r="5"
            className={`${styles.toneFill} ${styles.creamLine}`}
            strokeWidth="1.6"
          />
        </>
      }
    />
  ),
});
