"use client";

import { cos, move, natural, sin, turn, type Pose } from "@/lib/capabilityIconMotion";
import { DotRing } from "./parts";
import { DISCS, IRIS_REST, IrisArt, irisPose } from "./LensIris";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

/** The change runs slower here, so the drift underneath stays the main event. */
const PACE = 0.78;
/** Degrees per second for the slowest layer. The others run at whole multiples of it. */
const DRIVE = 5;

function pose(t: number): Pose {
  const parts = irisPose(t * PACE);

  parts.rosette.transform = `${turn(t * DRIVE)} ${parts.rosette.transform}`;
  parts.track.transform = turn(-t * DRIVE * 2);
  parts.bezel = { transform: turn(-t * DRIVE * 3), opacity: 0.45 + 0.25 * natural(t, 7) };

  // Nested eccentrics: each disc circles a little wider and later than the one behind it.
  DISCS.forEach((_, i) => {
    const angle = t * DRIVE * 8 - i * 34;
    const throwOut = i * 0.95;
    const part = parts[`disc${i}`];
    part.transform = `${move(throwOut * cos(angle), throwOut * sin(angle))} ${part.transform}`;
    part.opacity = 0.8 + 0.2 * natural(t - i * 0.9);
  });
  const lead = t * DRIVE * 9;
  parts.pupil.transform = `${move(2.4 * cos(lead), 2.4 * sin(lead))} ${parts.pupil.transform}`;
  return parts;
}

/** B2: nested discs circle off centre at their own pace and tints ripple inwards. */
export const LensIrisMicro = createCapabilityIcon({
  name: "LensIrisMicro",
  rest: IRIS_REST / PACE,
  pose,
  art: (part) => (
    <IrisArt
      part={part}
      over={
        <g {...part("bezel")}>
          <DotRing r={50} count={36} className={styles.creamLine} size={1.8} />
        </g>
      }
    />
  ),
});
