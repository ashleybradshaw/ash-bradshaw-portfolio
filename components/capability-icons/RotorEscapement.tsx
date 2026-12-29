"use client";

import {
  cos,
  move,
  natural,
  sin,
  smooth,
  spring,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { arcPath } from "@/lib/coreCapabilityMotion";
import { CropMarks, Pin, cropPose } from "./parts";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const BLADES = Array.from({ length: 8 }, (_, i) => i * 45);
const RADIUS = 58;
/** Two and a half blades apart, so the pallets take turns to catch. */
const PALLET_ANGLE = 56.25;
const PIVOT_Y = -94;
/** Tangent geometry: from here a pallet swings straight in and out of the wheel. */
const WHEEL_Y = PIVOT_Y + RADIUS / cos(PALLET_ANGLE);
const BOB_Y = 84;

const SWING = 5.5;
const PERIOD = 2.4;
const BEAT = PERIOD / 2;
/** Half a blade tip plus half a pallet, so a caught blade rests against its face. */
const CONTACT = 8;

const palletX = (r: number) => r * sin(PALLET_ANGLE);
const palletY = (r: number) => WHEEL_Y - r * cos(PALLET_ANGLE);

function pose(t: number): Pose {
  const beat = Math.floor(t / BEAT);
  const since = t - beat * BEAT;
  // The blade cannot pass the pallet, so spring overshoot becomes recoil.
  const drop = 1 - Math.abs(1 - spring(since));
  const wheel = PALLET_ANGLE - 45 - CONTACT + 22.5 * (beat - 1 + drop);
  const counter = -11.25 * (beat - 1 + smooth(since, 0.1, 0.8));
  const swing = turn(SWING * natural(t, PERIOD), 0, PIVOT_Y);

  return {
    pendulum: { transform: swing },
    anchor: { transform: swing },
    wheel: { transform: `${move(0, WHEEL_Y)} ${turn(wheel)}` },
    counter: { transform: `${move(0, WHEEL_Y)} ${turn(counter)}` },
    ...cropPose(94),
  };
}

/** A: a pendulum rocks the anchor and each swing lets one blade through. */
export const RotorEscapement = createCapabilityIcon({
  name: "RotorEscapement",
  rest: PERIOD * 0.25,
  pose,
  art: (part) => (
    <>
      <CropMarks part={part} />
      <path
        className={styles.guide}
        d={`${arcPath(0, WHEEL_Y, 67, -8, 66)}${arcPath(0, WHEEL_Y, 67, 114, 188)}`}
      />
      <path className={styles.guide} d={arcPath(0, PIVOT_Y, BOB_Y - PIVOT_Y, 80, 100)} />
      <g {...part("counter")}>
        {BLADES.map((angle) => (
          <path
            key={angle}
            transform={turn(angle)}
            className={styles.toneTint}
            d="M-3-10L-6-50H6L3-10Z"
          />
        ))}
      </g>
      <g {...part("pendulum")}>
        <path d={`M0 ${PIVOT_Y}V${BOB_Y}`} className={styles.stoneLine} strokeWidth="1.8" />
        <circle cy={BOB_Y} r="7.6" className={styles.sprayFill} />
        <circle cy={BOB_Y} r="2.6" className={styles.creamFill} />
      </g>
      <g {...part("wheel")}>
        {BLADES.map((angle, i) => (
          <path
            key={angle}
            transform={turn(angle)}
            className={i % 2 === 0 ? styles.inkFill : styles.toneFill}
            d={`M-2.2-11L-4.5-${RADIUS}H4.5L2.2-11Z`}
          />
        ))}
      </g>
      <g transform={move(0, WHEEL_Y)}>
        <Pin ring={styles.inkLine} r={9.6} />
      </g>
      <g {...part("anchor")} fill="none">
        <path
          className={styles.inkLine}
          strokeWidth="2.8"
          d={`M${-palletX(68)} ${palletY(68)}Q-46-76 0 ${PIVOT_Y}Q46-76 ${palletX(68)} ${palletY(68)}`}
        />
        {[-1, 1].map((side) => (
          <path
            key={side}
            className={styles.sprayLine}
            strokeWidth="6"
            strokeLinecap="butt"
            d={`M${side * palletX(70)} ${palletY(70)}L${side * palletX(RADIUS + 1)} ${palletY(RADIUS + 1)}`}
          />
        ))}
      </g>
      <g transform={move(0, PIVOT_Y)}>
        <Pin ring={styles.inkLine} r={5.4} />
      </g>
    </>
  ),
});
