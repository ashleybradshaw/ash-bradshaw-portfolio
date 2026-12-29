"use client";

import { natural, turn, type Pose } from "@/lib/capabilityIconMotion";
import { DotRing } from "./parts";
import { FRAME_REST, FrameArt, QUARTERS, REAR_BLADE, framePose } from "./RotorFrame";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

/** The change runs slower here, so the drift underneath stays the main event. */
const PACE = 0.78;
/** Degrees per second for the rear wheel. The ring in front of it runs three times as fast. */
const DRIVE = 6;

function pose(t: number): Pose {
  const parts = framePose(t * PACE);
  const wheel = turn(-t * DRIVE);

  parts.counter = { transform: wheel, opacity: 1 };
  parts.glow = { transform: wheel, opacity: 0.5 + 0.5 * natural(t, 7) };
  parts.ring = { transform: turn(t * DRIVE * 3) };
  parts.rotor.transform = `${turn(1.8 * natural(t, 8))} ${parts.rotor.transform}`;
  parts.orbit.transform = `${turn(-1.8 * natural(t, 6))} ${parts.orbit.transform}`;
  for (const q of QUARTERS) {
    parts[`upright${q}`].opacity = 0.9 + 0.1 * natural(t - q * 1.5);
    parts[`diagonal${q}`].opacity = 0.8 + 0.2 * natural(t - q * 1.5 - 0.75);
  }
  return parts;
}

/** B2: a pale wheel keeps turning behind the frame while tints pass from blade to blade. */
export const RotorFrameMicro = createCapabilityIcon({
  name: "RotorFrameMicro",
  rest: FRAME_REST / PACE,
  pose,
  art: (part) => (
    <FrameArt
      part={part}
      under={
        <>
          <g {...part("glow")}>
            {QUARTERS.map((q) => (
              <path key={q} transform={turn(q * 90)} className={styles.spraySoft} d={REAR_BLADE} />
            ))}
          </g>
          <g {...part("ring")}>
            <DotRing r={26} count={18} className={styles.sprayLine} size={2} />
          </g>
        </>
      }
    />
  ),
});
