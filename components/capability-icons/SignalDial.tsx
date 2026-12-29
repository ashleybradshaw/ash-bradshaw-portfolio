"use client";

import {
  cos,
  lerp,
  move,
  natural,
  scale,
  sin,
  smooth,
  snap,
  spring,
  strike,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { Bar, DotRing, Pin, barPose } from "./parts";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const COUNT = 16;
const BARS = Array.from({ length: COUNT }, (_, i) => i);
/** Half a turn apart, so they face each other once the row closes into a dial. */
const FINDINGS = [4, 12];
const RADIUS = 60;
const LINE_STEP = 11.6;
const DIAL_STEP = (RADIUS * Math.PI * 2) / COUNT;

const LOOP = 9;
const CLOSE = 4.2;
const RESOLVE = 5.3;
const OPEN = 7.2;

const envelope = (i: number) =>
  Math.max(Math.exp(-(((i - 4) / 2.7) ** 2)), 0.62 * Math.exp(-(((i - 12) / 3) ** 2)));

/** Bends the row into a circle around its middle, keeping the bars evenly spaced. */
function bendRow(i: number, bend: number) {
  const along = i - (COUNT - 1) / 2;
  const step = lerp(LINE_STEP, DIAL_STEP, bend);
  const angle = along * bend * (360 / COUNT);
  if (bend < 0.001) return { x: along * step, y: 0, angle };
  const radius = step / ((bend * Math.PI * 2) / COUNT);
  return {
    x: radius * sin(angle),
    y: radius * (1 - cos(angle)) - RADIUS * bend,
    angle,
  };
}

function pose(t: number): Pose {
  const s = t % LOOP;
  const bend = smooth(s, 3, 1.2) - smooth(s, OPEN, 1.2);
  const resolved = snap(s, RESOLVE) - smooth(s, OPEN, 0.8);
  const swell = 1 - 0.75 * smooth(s, 2.7, 0.5) + 0.28 * spring(s, CLOSE) + 0.47 * spring(s, 8.1);

  const parts: Pose = {
    dial: { transform: turn(12 * strike(s, CLOSE)) },
    baseline: { opacity: 1 - bend },
    orbit: { opacity: bend, transform: turn(-t * 6) },
    focus: { transform: scale(spring(s, RESOLVE) - smooth(s, OPEN, 0.5)) },
    link: { transform: `${turn(bendRow(FINDINGS[0], 1).angle)} ${scale(1, resolved)}` },
  };

  for (const i of BARS) {
    const { x, y, angle } = bendRow(i, bend);
    const wave = 0.8 + 0.14 * natural(t - i * 0.24, 3) + 0.08 * natural(t + i * 0.3, 4.4);
    const calm = FINDINGS.includes(i) ? 15 : 5;
    const half = lerp(6 + 62 * envelope(i) * wave * swell, calm, resolved);
    parts[`bar${i}`] = { transform: `${move(x, y)} ${turn(angle)}` };
    Object.assign(parts, barPose(`rod${i}`, 0, half));
    if (FINDINGS.includes(i)) parts[`pin${i}`] = { transform: move(0, -half) };
  }
  return parts;
}

/** B: the waveform curls into a dial, then the noise drops away to leave two findings. */
export const SignalDial = createCapabilityIcon({
  name: "SignalDial",
  rest: 6.6,
  pose,
  art: (part) => (
    <>
      <g {...part("baseline")}>
        <path className={styles.guide} d="M-104 0H104" />
      </g>
      <g {...part("orbit")}>
        <DotRing r={36} count={32} className={styles.toneLine} />
      </g>
      <g {...part("dial")}>
        <g {...part("link")}>
          <path d="M0-41V41" className={styles.sprayLine} strokeWidth="1.8" />
        </g>
        {BARS.map((i) => {
          const finding = FINDINGS.includes(i);
          const peak = envelope(i) > 0.5;
          return (
            <g key={i} {...part(`bar${i}`)}>
              <Bar
                part={part}
                name={`rod${i}`}
                width={finding ? 4.2 : 3.4}
                className={finding ? styles.sprayFill : peak ? styles.inkFill : styles.toneFill}
              />
              {finding ? (
                <g {...part(`pin${i}`)}>
                  <Pin ring={styles.sprayLine} r={6.2} />
                </g>
              ) : null}
            </g>
          );
        })}
      </g>
      <g {...part("focus")}>
        <circle r="12" className={`${styles.creamFill} ${styles.inkLine}`} strokeWidth="2.4" />
        <circle r="4" className={styles.sprayFill} />
      </g>
    </>
  ),
});
