"use client";

import type { ReactNode } from "react";
import {
  cos,
  lerp,
  move,
  natural,
  scale,
  settle,
  sin,
  smooth,
  snap,
  spring,
  strike,
  turn,
  visit,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { Bar, DotRing, Pin, barPose } from "./parts";
import { createCapabilityIcon, type Part } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

const COUNT = 16;
const BARS = Array.from({ length: COUNT }, (_, i) => i);
/** Half a turn apart, so they face each other once the row closes into a dial. */
const FINDINGS = [4, 12];
const RADIUS = 60;
const LINE_STEP = 11.6;
const DIAL_STEP = (RADIUS * Math.PI * 2) / COUNT;
const MIDDLE = (COUNT - 1) / 2;

/** Seconds. The loop rests on the waveform from REGROW to RIPPLE, and on the dial before RELEASE. */
const DIAL = {
  loop: 8.7,
  ripple: 0.9,
  curl: 2.3,
  meet: 3.7,
  lock: 3.85,
  release: 5.9,
  open: 6.15,
  regrow: 7.2,
} as const;

/** How far a bar is from the nearest finding. Noise nearest a finding goes first. */
const rank = (i: number) => Math.min(...FINDINGS.map((finding) => Math.abs(i - finding)));

const envelope = (i: number) =>
  Math.max(Math.exp(-(((i - 4) / 2.7) ** 2)), 0.62 * Math.exp(-(((i - 12) / 3) ** 2)));

/** 0 in a row, 1 in a circle. The middle of the row leads and its ends follow. */
function bendAt(i: number, s: number) {
  const lag = (0.3 * Math.abs(i - MIDDLE)) / MIDDLE;
  return smooth(s, DIAL.curl + lag, 1.1) - smooth(s, DIAL.open + 0.3 - lag, 1.1);
}

/** Bends the row into a circle around its middle, keeping the bars evenly spaced. */
function bendRow(i: number, bend: number) {
  const along = i - MIDDLE;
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

function barHeight(i: number, s: number) {
  const { ripple, curl, meet, lock, release, regrow } = DIAL;
  const rippling = smooth(s, ripple, 0.5) - smooth(s, curl - 0.2, 0.6);
  const wave = 0.86 + 0.15 * rippling * natural(s - ripple - i * 0.13, 1.4);
  const swell =
    1 - 0.7 * smooth(s, curl - 0.2, 0.6) + 0.2 * spring(s, meet) + 0.5 * settle(s, regrow);
  const finding = FINDINGS.includes(i);
  const quiet = finding
    ? snap(s, lock) - smooth(s, release, 0.7)
    : settle(s, lock + rank(i) * 0.08) - smooth(s, release + 0.1 + rank(i) * 0.05, 0.7);
  return lerp(6 + 62 * envelope(i) * wave * swell, finding ? 15 : 5, quiet);
}

function dialPose(t: number): Pose {
  const { loop, curl, meet, lock, release, open } = DIAL;
  const s = t % loop;
  const closed = bendAt(MIDDLE, s);

  const parts: Pose = {
    dial: { transform: turn(10 * strike(s, meet)) },
    baseline: { opacity: 1 - closed },
    orbit: { opacity: closed, transform: turn(-60 * smooth(s, curl, 2.4) - 60 * smooth(s, release, 2)) },
    focus: { transform: scale(Math.max(0, spring(s, lock + 0.25) - smooth(s, release, 0.35))) },
    link: {
      transform: `${turn(bendRow(FINDINGS[0], 1).angle)} ${scale(1, settle(s, lock + 0.1) - smooth(s, release, 0.4))}`,
    },
  };

  // Each soft swell behind the row becomes one ring of the dial face.
  const faces = [
    { x: -40, rx: 40, ry: 54, ring: 43 },
    { x: 52, rx: 38, ry: 35, ring: 27 },
  ];
  faces.forEach(({ x, rx, ry, ring }, i) => {
    const lag = 0.1 + i * 0.16;
    const g = settle(s, curl + 0.4 + lag) - smooth(s, open + lag, 1);
    parts[`face${i}`] = {
      transform: `${move(lerp(x, 0, g), 0)} ${scale(lerp(rx, ring, g), lerp(ry, ring, g))}`,
    };
  });

  for (const i of BARS) {
    const { x, y, angle } = bendRow(i, bendAt(i, s));
    const half = barHeight(i, s);
    parts[`bar${i}`] = { transform: `${move(x, y)} ${turn(angle)}` };
    Object.assign(parts, barPose(`rod${i}`, 0, half));
    if (FINDINGS.includes(i)) parts[`pin${i}`] = { transform: move(0, -half) };
  }
  return parts;
}

function DialArt({ part, children }: { part: Part; children: ReactNode }) {
  return (
    <>
      <g {...part("baseline")}>
        <path className={styles.guide} d="M-104 0H104" />
      </g>
      <circle {...part("face0")} r="1" className={styles.toneTint} fillOpacity="0.6" />
      <circle {...part("face1")} r="1" className={styles.spraySoft} fillOpacity="0.5" />
      <g {...part("orbit")}>
        <DotRing r={35} count={32} className={styles.toneLine} />
      </g>
      <g {...part("dial")}>
        <g {...part("link")}>
          <path d="M0-41V41" className={styles.sprayLine} strokeWidth="2.2" />
        </g>
        {BARS.map((i) => {
          const finding = FINDINGS.includes(i);
          const noise = envelope(i) > 0.5 ? styles.sprayMid : styles.spraySoft;
          return (
            <g key={i} {...part(`bar${i}`)}>
              <Bar
                part={part}
                name={`rod${i}`}
                width={finding ? 5 : 4.2}
                className={finding ? styles.sprayFill : noise}
              />
              {finding ? (
                <g {...part(`pin${i}`)}>
                  <Pin ring={styles.sprayLine} r={6.4} />
                </g>
              ) : null}
            </g>
          );
        })}
      </g>
      {children}
      <g {...part("focus")}>
        <circle r="12" className={`${styles.creamFill} ${styles.sprayLine}`} strokeWidth="2.6" />
        <circle r="4.2" className={styles.sprayFill} />
      </g>
    </>
  );
}

/** The surfer and two smaller dots that trail it. */
const SURFERS = [3.6, 2.8, 2.2];
const SPECKS = [0, 2, 6, 8, 10, 14];

const { loop, ripple, curl, lock } = DIAL;
const LANDING = lock + 0.25;

/** Rides the wave, hops the first pin, leaves from the second, circles and lands in the middle. */
function surf(s: number) {
  const along = lerp(0, FINDINGS[1], smooth(s, ripple, curl - ripple - 0.1));
  const hop = 13 * Math.max(...FINDINGS.map((pin) => Math.exp(-((along - pin) ** 2))));
  const x = (along - 7.5) * LINE_STEP;
  const y = -barHeight(along, Math.min(s, curl - 0.2)) - 9 - hop;

  const flight = smooth(s, curl - 0.1, 0.9);
  const angle = -50 + 400 * smooth(s, curl, LANDING - curl);
  const radius = 17 * (1 - smooth(s, LANDING - 0.4));
  return move(
    lerp(x, radius * cos(angle), flight),
    lerp(y, radius * sin(angle), flight) - 14 * sin(180 * flight),
  );
}

function pose(t: number): Pose {
  const s = t % loop;
  const parts = dialPose(t);

  SURFERS.forEach((_, k) => {
    const late = s - k * 0.075;
    parts[`surfer${k}`] = {
      transform: surf(late),
      opacity: visit(late, ripple + 0.05, LANDING - ripple - 0.25, 0.2),
    };
  });
  for (const i of SPECKS) {
    const at = lock + rank(i) * 0.08;
    parts[`speck${i}`] = {
      transform: `${parts[`bar${i}`].transform} ${move(0, -18 - 16 * smooth(s, at, 0.7))}`,
      opacity: visit(s, at, 0.2, 0.5),
    };
  }
  for (const i of FINDINGS) {
    parts[`spark${i}`] = {
      transform: `${parts[`bar${i}`].transform} ${move(0, -22 - 7 * spring(s, lock))}`,
      opacity: visit(s, lock, 0.35),
    };
  }
  return parts;
}

/** B1: a dot surfs the wave, circles as the dial closes and lands as its centre. */
export const NoiseToFindings = createCapabilityIcon({
  name: "NoiseToFindings",
  rest: 5.6,
  hoverRate: 1.6,
  pose,
  art: (part) => (
    <DialArt part={part}>
      {SPECKS.map((i) => (
        <circle key={i} {...part(`speck${i}`)} r="2.4" className={styles.toneFill} />
      ))}
      {FINDINGS.map((i) => (
        <path
          key={i}
          {...part(`spark${i}`)}
          d="M-7 3L-10.5 0M0 0V-5M7 3L10.5 0"
          fill="none"
          className={styles.toneLine}
          strokeWidth="2.2"
        />
      ))}
      {SURFERS.map((r, k) => (
        <circle key={r} {...part(`surfer${k}`)} r={r} className={styles.toneFill} />
      ))}
    </DialArt>
  ),
});
