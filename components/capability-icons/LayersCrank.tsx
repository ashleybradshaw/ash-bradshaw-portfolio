"use client";

import {
  cos,
  gearPath,
  move,
  sin,
  snap,
  spring,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { Pin, Plate } from "./parts";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const CARD = 88;
const HALF = CARD / 2;
/** Centre of the front card, and of the wheel that drives the stack. */
const FRONT = 22;
const GHOST = -24;

const MODULE = 2.2;
const WHEEL_TEETH = 24;
const PINION_TEETH = 8;
const RATIO = WHEEL_TEETH / PINION_TEETH;
const GEAR_DISTANCE = ((WHEEL_TEETH + PINION_TEETH) * MODULE) / 2;
const PINION = FRONT + GEAR_DISTANCE * cos(45);

const CRANK = 15;
const ROD = 92;
/** Distance along the diagonal from the back card's centre to its pin. */
const PIN_INSET = 46;
/** Direction the back card slides: up and to the left. */
const SLIDE = 225;

const PHRASE = 2.4;

/** Two short ticks and one long throw. Three phrases make a full turn. */
function wheelAngle(t: number) {
  const phrase = Math.floor(t / PHRASE);
  const s = t - phrase * PHRASE;
  return 120 * phrase + 20 * snap(s) + 20 * snap(s, 0.4) + 80 * spring(s, 0.8);
}

/** Slider crank: how far along the diagonal the rod holds the back card's pin. */
function linkage(t: number) {
  const angle = wheelAngle(t) - 120 + SLIDE;
  const offset = angle - SLIDE;
  const reach = CRANK * cos(offset) + Math.sqrt(ROD ** 2 - (CRANK * sin(offset)) ** 2);
  return { angle, reach, slide: -(reach - PIN_INSET) * cos(45) };
}

function pose(t: number): Pose {
  const { angle, reach, slide } = linkage(t);
  const crankX = CRANK * cos(angle);
  const crankY = CRANK * sin(angle);
  const pin = reach * cos(SLIDE);
  const rod = (Math.atan2(pin - crankY, pin - crankX) * 180) / Math.PI;
  // The middle card takes half the travel and arrives a moment later.
  const middle = linkage(t - 0.1).slide / 2;

  return {
    back: { transform: move(FRONT + slide, FRONT + slide) },
    middle: { transform: move(FRONT + middle, FRONT + middle) },
    wheel: { transform: `${move(FRONT, FRONT)} ${turn(angle)}` },
    pinion: {
      // Offset by half a tooth so its gaps receive the wheel's teeth.
      transform: `${move(PINION, PINION)} ${turn(SLIDE + 180 / PINION_TEETH - (angle - 45) * RATIO)}`,
    },
    rod: { transform: `${move(FRONT + crankX, FRONT + crankY)} ${turn(rod)}` },
    pin: { transform: move(FRONT + pin, FRONT + pin) },
  };
}

const card = { size: CARD, radius: 10 };

/** A: a fast pinion turns a slow wheel, and its rod slides the cards apart and back. */
export const LayersCrank = createCapabilityIcon({
  name: "LayersCrank",
  rest: PHRASE - 0.1,
  pose,
  art: (part) => (
    <>
      <path className={styles.guide} d="M-92-92L92 92M-92-12V-92H-12M12 92H92V12" />
      <rect
        x={GHOST - HALF}
        y={GHOST - HALF}
        width={CARD}
        height={CARD}
        rx="10"
        fill="none"
        className={styles.toneLine}
        strokeWidth="1.4"
        strokeDasharray="0.5 6"
      />
      <g {...part("back")}>
        <Plate {...card} face={styles.toneTint} edge={styles.toneFill} line={styles.toneLine} />
      </g>
      <g {...part("middle")}>
        <Plate {...card} face={styles.sprayTint} edge={styles.sprayFill} line={styles.sprayLine} />
      </g>
      <g transform={move(FRONT, FRONT)}>
        <Plate {...card} face={styles.creamFill} edge={styles.inkFill} line={styles.inkLine} />
        <path
          d="M23-34H34V-23M-34 23V34H-23"
          fill="none"
          className={styles.inkLine}
          strokeWidth="1.8"
        />
      </g>
      <g {...part("wheel")}>
        <path d={gearPath(WHEEL_TEETH, MODULE)} className={styles.inkFill} />
        <circle r="20.5" className={styles.creamFill} />
        <path d={`M0 0H${CRANK}`} className={styles.inkLine} strokeWidth="5" />
      </g>
      <g {...part("pinion")}>
        <path d={gearPath(PINION_TEETH, MODULE)} className={styles.toneFill} />
        <circle r="2.6" className={styles.creamFill} />
      </g>
      <g {...part("rod")}>
        <path d={`M0 0H${ROD}`} className={styles.sprayLine} strokeWidth="3.2" />
        <circle r="4.4" className={styles.sprayFill} />
      </g>
      <circle cx={FRONT} cy={FRONT} r="3.4" className={styles.creamFill} />
      <g {...part("pin")}>
        <Pin ring={styles.sprayLine} r={6} />
      </g>
    </>
  ),
});
