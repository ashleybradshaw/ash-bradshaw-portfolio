"use client";

import {
  lerp,
  move,
  settle,
  smooth,
  snap,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import {
  Hub,
  NODE,
  Node,
  ORBIT_REST,
  ORBIT_VIEWBOX,
  Orbit,
  STORY,
  Tuck,
  orbitPose,
  passes,
} from "./orbit";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./orbit.module.css";

const REACH = 19.6;
const SPOKE_START = 4.1;

/** Eight arms from the bottom clockwise, each with the way it strays when the wheel loses its balance. */
const ARMS = [15, -13, -17, 16, 12, -18, -12, 17].map((stray, i) => ({
  i,
  angle: 180 + i * 45,
  stray,
  blade: i % 2 === 0,
  filled: i % 4 === 1,
  /** How far a loose node drifts from the end of its spoke. */
  drift: i % 4 === 1 ? 4 : -5,
  found: passes((i + 0.35) / 8),
}));

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

function pose(t: number): Pose {
  const s = t % STORY.loop;
  const loose = smooth(s, STORY.stir, 0.8) - snap(s, STORY.land);
  const parts: Pose = {
    ...orbitPose(t),
    // Once round in 22 seconds, as the hub on the hero card does.
    wheel: { transform: turn((t * 360) / 22) },
  };

  for (const { i, stray, blade, drift, found } of ARMS) {
    const noise = smooth(s, STORY.stir + (i % 3) * 0.12, 0.9) - settle(s, found);
    parts[`arm${i}`] = { transform: turn(stray * noise) };
    if (blade) continue;
    const reach = REACH + drift * noise;
    parts[`node${i}`] = { transform: move(0, -reach) };
    parts[`spoke${i}`] = { draw: lerp(1, 0.3, Math.max(0, noise)) };
  }
  CORNERS.forEach(([x, y], k) => {
    parts[`crop${k}`] = { transform: move(x * 1.8 * loose, y * 1.8 * loose) };
  });
  return parts;
}

/** D: the core laps the wheel and swings each stray blade and node back into balance. */
export const RotorOrbit = createCapabilityIcon({
  name: "RotorOrbit",
  viewBox: ORBIT_VIEWBOX,
  rest: ORBIT_REST,
  pose,
  art: (part) => (
    <Orbit part={part}>
      {CORNERS.map(([x, y], k) => (
        <Tuck key={k} x={-4 * x} y={-4 * y}>
          <path
            {...part(`crop${k}`)}
            d={`M${27.5 * x} ${19.5 * y}V${27.5 * y}H${19.5 * x}`}
            className={styles.mid}
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </Tuck>
      ))}
      <g className={styles.collapseParts}>
        <g {...part("wheel")}>
          {ARMS.map(({ i, angle, blade, filled }) => (
            <g key={i} transform={turn(angle)}>
              <g {...part(`arm${i}`)}>
                {blade ? (
                  <path
                    d="M-0.8-4L-2.7-21.6H2.7L0.8-4Z"
                    className={`${styles.paper} ${styles.focal}`}
                  />
                ) : (
                  <>
                    <path
                      {...part(`spoke${i}`)}
                      d={`M0 ${-SPOKE_START}V${NODE - REACH}`}
                      pathLength={1}
                      strokeDasharray="1 1.2"
                      className={styles.mid}
                    />
                    <g {...part(`node${i}`)}>
                      <Node filled={filled} />
                    </g>
                  </>
                )}
              </g>
            </g>
          ))}
        </g>
      </g>
      <Hub part={part} />
    </Orbit>
  ),
});
