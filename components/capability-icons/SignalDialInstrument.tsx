"use client";

import {
  clicks,
  engage,
  lerp,
  linear,
  move,
  ringPath,
  scale,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { BARS, FINDINGS, RADIUS, bendRow, envelope } from "./SignalDial";
import { Datum, Drawn, Gear, TickRing } from "./drafting";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./drafting.module.css";

/** Seconds. Rests on the waveform until WIND, and on the dial until UNWIND. */
const TIMES = { loop: 9.4, wind: 0.8, check: 2.75, unwind: 7 };
const WIND_CLICKS = 8;
const STEP = 360 / BARS.length;
const FIRST = bendRow(BARS[0], 1).angle;
/** Once round every bar, then on to the first finding. */
const CHECK_CLICKS = BARS.length + FINDINGS[0];
const CHECK_EVERY = 0.12;
const TOTAL_CLICKS = WIND_CLICKS * 2 + CHECK_CLICKS;

function pose(t: number): Pose {
  const { loop, wind, check, unwind } = TIMES;
  const s = t % loop;
  const wound = clicks(s, wind, 0.2, WIND_CLICKS);
  const checked = clicks(s, check, CHECK_EVERY, CHECK_CLICKS);
  const unwound = clicks(s, unwind, 0.16, WIND_CLICKS);
  const drive = Math.floor(t / loop) * TOTAL_CLICKS + wound + checked + unwound;
  const bend = (wound - unwound) / WIND_CLICKS;
  const found = check + CHECK_CLICKS * CHECK_EVERY;
  const shown = linear(s, check - 0.2, 0.15) - linear(s, unwind, 0.15);

  const parts: Pose = {
    // One tick of the bezel and a quarter turn of its pinion for every click.
    bezel: { transform: turn(drive * 7.5) },
    pinion: { transform: `${move(0, 87)} ${turn(drive * 90)}` },
    dial: { draw: Math.min(1, checked / BARS.length) + linear(s, unwind, 0.45) },
    hand: { transform: turn(FIRST + STEP * checked), opacity: shown },
    tail: { transform: scale(1, engage(s, found + 0.1)) },
    focus: { opacity: shown },
  };

  for (const i of BARS) {
    const { x, y, angle } = bendRow(i, bend, bend ** 2);
    const quiet = engage(s, check + i * CHECK_EVERY) - unwound / WIND_CLICKS;
    const wave = 6 + 56 * envelope(i) * (1 - 0.66 * bend);
    const half = lerp(wave, FINDINGS.includes(i) ? 15 : 3, quiet);
    parts[`bar${i}`] = { transform: `${move(x, y)} ${turn(angle)} ${scale(1, half)}` };
  }
  return parts;
}

/** C2: the waveform winds on to a dial, and a hand checks each bar until two findings hold. */
export const SignalDialInstrument = createCapabilityIcon({
  name: "SignalDialInstrument",
  rest: 6.2,
  pose,
  art: (part) => (
    <g className={styles.sheet}>
      <circle r="107" className={styles.medium} />
      <g {...part("bezel")}>
        <g className={styles.fine}>
          <TickRing r={104} count={48} length={5} className={styles.hair} />
        </g>
        <TickRing r={102.5} count={12} length={8} className={styles.stone} />
      </g>
      <path d="M0-97L-4-88H4Z" className={styles.liveFill} />
      <g {...part("pinion")}>
        <Gear teeth={12} module={1.6} />
      </g>
      <Drawn part={part} name="dial" d={ringPath(RADIUS, FIRST)} className={styles.medium} />
      {BARS.map((i) => {
        const finding = FINDINGS.includes(i);
        const width = finding ? 6 : 3.4;
        return (
          <rect
            key={i}
            {...part(`bar${i}`)}
            x={-width / 2}
            y="-1"
            width={width}
            height="2"
            className={envelope(i) > 0.4 ? styles.inkFill : styles.stoneFill}
          />
        );
      })}
      <g {...part("hand")}>
        <path d="M0 0V-42" className={styles.live} />
        <path d="M0-44L-3.4-34H3.4Z" className={styles.liveFill} />
        <path {...part("tail")} d="M0 0V44" className={styles.live} />
      </g>
      <g {...part("focus")}>
        <Datum />
      </g>
    </g>
  ),
});
