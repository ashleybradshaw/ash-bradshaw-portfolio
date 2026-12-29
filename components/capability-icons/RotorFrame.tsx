"use client";

import {
  lerp,
  move,
  scale,
  smooth,
  snap,
  spring,
  strike,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { CropMarks, DotRing, Pin, cropPose } from "./parts";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const QUARTERS = [0, 1, 2, 3];
const FRAME = 74;
const ORBIT = 88;

const LOOP = 8;
const WIND = 3;
const UNFOLD = 3.7;
const LOCK = 4.5;
const FOLD = 6.4;

function pose(t: number): Pose {
  const s = t % LOOP;
  // Drift, wind back, then throw. The turns add up to 360 so the loop has no seam.
  const spin =
    30 * smooth(s, 0, WIND) -
    16 * smooth(s, WIND, 0.45) +
    166 * smooth(s, 3.4, 0.7) +
    180 * smooth(s, FOLD, 1.5);
  const orbit = -45 * smooth(s, 0, WIND) - 135 * smooth(s, WIND, 1.3) - 180 * smooth(s, FOLD, 1.5);
  const locked = snap(s, LOCK) - smooth(s, FOLD, 0.6);

  const parts: Pose = {
    rotor: { transform: turn(spin) },
    orbit: { transform: turn(orbit) },
    counter: { transform: turn(-spin * 0.5), opacity: 1 - smooth(s, 3.4, 0.4) + smooth(s, 7, 0.8) },
    track: { opacity: 1 - smooth(s, 3.4, 0.4) + smooth(s, 7, 0.8) },
    hub: { transform: scale(1 + 0.5 * strike(s, LOCK)) },
    ...cropPose(lerp(102, 92, locked)),
  };

  for (const q of QUARTERS) {
    const open = spring(s, UNFOLD + q * 0.04) - smooth(s, FOLD, 1);
    // An upright blade slides across to become a side. A diagonal one pivots to meet it.
    parts[`upright${q}`] = { transform: move(FRAME * open, open) };
    parts[`diagonal${q}`] = {
      transform: `${move(-3 * open, -FRAME * open)} ${turn(45 + 45 * open)}`,
    };
    parts[`dot${q}`] = { transform: move(0, -lerp(ORBIT, FRAME, locked)) };
  }
  return parts;
}

/** B: the blades unfold into a frame and the orbiting dots drop into its four gaps. */
export const RotorFrame = createCapabilityIcon({
  name: "RotorFrame",
  rest: 5.8,
  pose,
  art: (part) => (
    <>
      <path
        className={styles.guide}
        d="M-74-74H-12M12-74H74V-12M74 12V74H12M-12 74H-74V12M-74-12V-74"
      />
      <g {...part("track")}>
        <DotRing r={ORBIT} count={72} className={styles.toneLine} size={1.2} />
      </g>
      <CropMarks part={part} />
      <g {...part("counter")}>
        {QUARTERS.flatMap((q) => [q * 90, q * 90 + 45]).map((angle) => (
          <path
            key={angle}
            transform={turn(angle)}
            className={styles.toneTint}
            d="M-3-12L-5.5-60H5.5L3-12Z"
          />
        ))}
      </g>
      <g {...part("rotor")}>
        {QUARTERS.map((q) => (
          <g key={q} transform={turn(q * 90)}>
            <g {...part(`diagonal${q}`)}>
              <path className={styles.sprayFill} d="M-2.3-15L-5-70H5L2.3-15Z" />
            </g>
            <g {...part(`upright${q}`)}>
              <path className={styles.inkFill} d="M-2.3-13L-5-80H5L2.3-13Z" />
            </g>
          </g>
        ))}
      </g>
      <g {...part("orbit")}>
        {QUARTERS.map((q) => (
          <g key={q} transform={turn(q * 90)}>
            <g {...part(`dot${q}`)}>
              <circle r="4" className={styles.toneFill} />
            </g>
          </g>
        ))}
      </g>
      <g {...part("hub")}>
        <Pin ring={styles.inkLine} r={10.5} />
      </g>
    </>
  ),
});
