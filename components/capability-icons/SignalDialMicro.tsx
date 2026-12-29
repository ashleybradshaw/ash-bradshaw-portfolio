"use client";

import { move, natural, turn, type Pose } from "@/lib/capabilityIconMotion";
import { DotRing } from "./parts";
import { BARS, DIAL, DIAL_REST, DialArt, FINDINGS, bendAt, dialPose } from "./SignalDial";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

/** The change runs slower here, so the drift underneath stays the main event. */
const PACE = 0.78;

function pose(t: number): Pose {
  const closed = bendAt(7.5, (t * PACE) % DIAL.loop);
  const parts = dialPose(t * PACE, (i) => 1.7 * natural(t - i * 0.32, 4.6));

  parts.dial.transform = `${turn(4 * closed * natural(t, 9))} ${parts.dial.transform}`;
  parts.orbit.transform = turn(-t * 8);
  parts.bezel = { transform: turn(t * 4), opacity: closed };

  const drift = [move(3 * natural(t, 7), 2 * natural(t + 2, 5.4)), move(-2.6 * natural(t, 5.4), 2.4 * natural(t, 8))];
  drift.forEach((offset, i) => {
    const transform = `${offset} ${parts[`face${i}`].transform}`;
    parts[`face${i}`] = { transform };
    parts[`glow${i}`] = { transform, opacity: 0.5 + 0.5 * natural(t + i * 2.5, 7) };
  });

  // Light runs along the bars as a change of tint.
  for (const i of BARS) {
    if (!FINDINGS.includes(i)) parts[`bar${i}`].opacity = 0.74 + 0.26 * natural(t - i * 0.4, 5);
  }
  return parts;
}

/** B2: bars, face and rings all drift at their own speeds while the dial slowly forms. */
export const SignalDialMicro = createCapabilityIcon({
  name: "SignalDialMicro",
  rest: DIAL_REST / PACE,
  pose,
  art: (part) => (
    <DialArt
      part={part}
      under={
        <>
          <circle {...part("glow0")} r="1" className={styles.spraySoft} fillOpacity="0.4" />
          <circle {...part("glow1")} r="1" className={styles.toneFill} fillOpacity="0.3" />
          <g {...part("bezel")}>
            <DotRing r={49} count={48} className={styles.sprayLine} size={1.4} />
          </g>
        </>
      }
    />
  ),
});
