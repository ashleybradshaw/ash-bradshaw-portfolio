"use client";

import type { ReactNode } from "react";
import {
  lerp,
  move,
  paddlePath,
  scale,
  settle,
  smooth,
  strike,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { CropMarks, DotRing, Pin, cropPose } from "./parts";
import { createCapabilityIcon, type Part } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

export const QUARTERS = [0, 1, 2, 3];
/** Every blade's round tip is centred at this radius, so two tips share one hinge per corner. */
const FRAME = 70;
const ORBIT = 88;
const REAR = QUARTERS.flatMap((q) => [q * 90, q * 90 + 45]);
export const REAR_BLADE = paddlePath(15, 58, 2.6, 10);

/** Seconds. The loop rests on the rotor until WIND, and on the frame before FOLD. */
export const FRAME_TIMES = {
  loop: 7.4,
  wind: 0.9,
  throw: 1.75,
  unfold: 2.05,
  lock: 2.65,
  fold: 5,
} as const;

/** The dots turn against the blades and set off a beat later. */
export function orbitAngle(s: number) {
  const { wind, throw: thrown, fold } = FRAME_TIMES;
  return 8 * smooth(s, wind + 0.1, 0.8) - 98 * settle(s, thrown + 0.12) - 90 * smooth(s, fold + 0.45, 1.3);
}

export function orbitRadius(s: number) {
  const { unfold, fold } = FRAME_TIMES;
  return lerp(ORBIT, FRAME, settle(s, unfold + 0.4) - settle(s, fold + 0.3));
}

export function framePose(t: number): Pose {
  const { loop, wind, throw: thrown, unfold, lock, fold } = FRAME_TIMES;
  const s = t % loop;
  // Each loop carries on from the last half turn, so every blade keeps its own tint.
  const halfTurns = 180 * Math.floor(t / loop);
  const spin =
    halfTurns - 16 * smooth(s, wind, 0.8) + 106 * settle(s, thrown) + 90 * smooth(s, fold + 0.35, 1.3);
  const rear = 1 - smooth(s, unfold, 0.5) + smooth(s, fold + 0.6, 0.7);

  const parts: Pose = {
    rotor: { transform: turn(spin) },
    orbit: { transform: turn(orbitAngle(s) - halfTurns) },
    // Half a gap out of step, so the rear blades show between the front ones at rest.
    counter: { transform: turn(22.5 - spin * 0.5), opacity: rear },
    track: { opacity: rear },
    hub: { transform: scale(1 + 0.4 * strike(s, lock)) },
    ...cropPose(lerp(101, 91, settle(s, lock) - settle(s, fold + 0.2))),
  };

  for (const q of QUARTERS) {
    const lag = q * 0.05;
    // Uprights lead on the way out. Diagonals lead on the way back.
    const slide = settle(s, unfold + lag) - settle(s, fold + 0.16 + lag);
    const pivot = settle(s, unfold + 0.16 + lag) - settle(s, fold + lag);
    parts[`upright${q}`] = { transform: move(FRAME * slide, 0) };
    parts[`diagonal${q}`] = { transform: `${move(0, -FRAME * pivot)} ${turn(45 + 45 * pivot)}` };
    parts[`dot${q}`] = { transform: move(0, -orbitRadius(s)) };
  }
  return parts;
}

export function FrameArt({
  part,
  under,
  over,
}: {
  part: Part;
  under?: ReactNode;
  over?: ReactNode;
}) {
  return (
    <>
      <g {...part("track")}>
        <DotRing r={ORBIT} count={72} className={styles.toneLine} size={1.4} />
      </g>
      <CropMarks part={part} />
      <g {...part("counter")}>
        {REAR.map((angle) => (
          <path key={angle} transform={turn(angle)} className={styles.toneTint} d={REAR_BLADE} />
        ))}
      </g>
      {under}
      <g {...part("rotor")}>
        {QUARTERS.map((q) => (
          <g key={q} transform={turn(q * 90)}>
            <path
              {...part(`upright${q}`)}
              className={styles.sprayFill}
              d={paddlePath(13, FRAME + 9, 3, 9)}
            />
          </g>
        ))}
        {QUARTERS.map((q) => (
          <g key={q} transform={turn(q * 90)}>
            <path
              {...part(`diagonal${q}`)}
              className={styles.sprayMid}
              fillOpacity="0.86"
              d={paddlePath(14, FRAME + 7.5, 2.8, 7.5)}
            />
          </g>
        ))}
      </g>
      <g {...part("orbit")}>
        {QUARTERS.map((q) => (
          <g key={q} transform={turn(q * 90)}>
            <circle {...part(`dot${q}`)} r="4.2" className={styles.toneFill} />
          </g>
        ))}
      </g>
      {over}
      <g {...part("hub")}>
        <Pin ring={styles.sprayLine} r={10.5} />
      </g>
    </>
  );
}

export const FRAME_REST = 4.8;

/** B: the blades unfold into a hinged frame and the orbiting dots drop into its four gaps. */
export const RotorFrame = createCapabilityIcon({
  name: "RotorFrame",
  rest: FRAME_REST,
  pose: framePose,
  art: (part) => <FrameArt part={part} />,
});
