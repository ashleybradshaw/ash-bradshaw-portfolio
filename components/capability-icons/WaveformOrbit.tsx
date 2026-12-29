"use client";

import {
  lerp,
  move,
  natural,
  scale,
  settle,
  smooth,
  spring,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { Bar, barPose } from "./parts";
import {
  Hub,
  Node,
  ORBIT,
  ORBIT_REST,
  ORBIT_VIEWBOX,
  Orbit,
  STORY,
  lapAngle,
  onOrbit,
  orbitPose,
  passes,
  type Point,
} from "./orbit";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./orbit.module.css";

const PEAK = 16.2;
const PEAKS = [
  { x: -PEAK, height: 14.5 },
  { x: PEAK, height: 11 },
];
const isPeak = (x: number) => Math.abs(x) === PEAK;

/** The clean signal: two peaks, one either side of the hub. */
const signal = (x: number) =>
  2 + Math.max(...PEAKS.map((peak) => peak.height * Math.exp(-(((x - peak.x) / 5.2) ** 2))));

const sides = (offsets: number[]) => [...offsets.map((x) => -x).reverse(), ...offsets];

const CLEAR_OF_HUB = 8.8;

/** Round the bottom of the orbit, and along the crest of the signal over the top. */
function route(p: number): Point {
  const { x, y } = onOrbit(lapAngle(p));
  if (y >= 0) return { x, y };
  const inside = smooth(ORBIT - Math.abs(x), 0, 4);
  return { x, y: -inside * Math.max(CLEAR_OF_HUB, signal(x) + 4.6) };
}

/** The route in short steps, with the distance covered so far, so the core keeps an even pace. */
const STEPS = 360;
const TRACK = [{ ...route(0), distance: 0 }];
for (let i = 1; i <= STEPS; i++) {
  const from = TRACK[i - 1];
  const to = route(i / STEPS);
  TRACK.push({ ...to, distance: from.distance + Math.hypot(to.x - from.x, to.y - from.y) });
}
const LENGTH = TRACK[STEPS].distance;

function along(p: number): Point {
  const distance = p * LENGTH;
  const next = Math.max(1, TRACK.findIndex((step) => step.distance >= distance));
  const from = TRACK[next - 1];
  const to = TRACK[next];
  const part = (distance - from.distance) / (to.distance - from.distance);
  return { x: lerp(from.x, to.x, part), y: lerp(from.y, to.y, part) };
}

/** The moment the core passes over a bar, on its way from left to right. */
const passesBar = (x: number) =>
  passes(TRACK.slice(STEPS / 4).find((step) => step.x >= x)!.distance / LENGTH);

const bar = (x: number, i: number) => ({ x, i, clean: signal(x), found: passesBar(x) });
const BARS = sides([8.2, 12.2, 16.2, 20.2, 24.2]).map(bar);
/** These fill the gaps only while there is noise. */
const NOISE = sides([10.2, 14.2, 18.2, 22.2]).map(bar);

/** Noise spreads outwards from the hub, and each bar settles once the core has passed over it. */
const noiseAt = (s: number, x: number, found: number) =>
  smooth(s, STORY.stir + Math.abs(x) * 0.025, 0.7) - settle(s, found);

const scramble = (t: number, i: number) =>
  6 + 2.6 * natural(t + i * 1.7, 1.3) + 2.2 * natural(t + i * 0.9, 0.83 + (i % 3) * 0.14);

function pose(t: number): Pose {
  const s = t % STORY.loop;
  // At rest the two peaks trade height, so one rises as the other falls.
  const sway = 0.05 * natural(t);
  const parts = orbitPose(t, { path: along });

  for (const { x, i, clean, found } of BARS) {
    const steady = clean * (1 - Math.sign(x) * sway);
    const half = lerp(steady, scramble(t, i), noiseAt(s, x, found));
    Object.assign(parts, barPose(`bar${i}`, x, half));

    if (!isPeak(x)) continue;
    const shown = 1 - smooth(s, STORY.stir + 0.2) + spring(s, found);
    parts[`peak${i}`] = {
      transform: `${move(x, -half)} ${scale(shown)}`,
      opacity: Math.min(1, shown * 3),
    };
  }
  for (const { x, i, found } of NOISE) {
    const noise = Math.max(0, noiseAt(s, x, found));
    Object.assign(parts, barPose(`noise${i}`, x, scramble(t, i + 5) * noise));
    parts[`gap${i}`] = { opacity: Math.min(1, noise * 2) };
  }
  return parts;
}

/** D: the core rides the crest of the noise and leaves a clean signal with two findings. */
export const WaveformOrbit = createCapabilityIcon({
  name: "WaveformOrbit",
  viewBox: ORBIT_VIEWBOX,
  rest: ORBIT_REST,
  pose,
  art: (part) => (
    <Orbit part={part}>
      <g className={styles.collapseParts}>
        {NOISE.map(({ i }) => (
          <g key={i} {...part(`gap${i}`)}>
            <Bar part={part} name={`noise${i}`} width={1.15} className={styles.midFill} />
          </g>
        ))}
        {BARS.map(({ x, i }) => (
          <Bar
            key={i}
            part={part}
            name={`bar${i}`}
            width={1.15}
            className={isPeak(x) ? styles.focalFill : styles.midFill}
          />
        ))}
        {BARS.filter(({ x }) => isPeak(x)).map(({ x, i }) => (
          <g key={i} {...part(`peak${i}`)}>
            <Node filled={x > 0} />
          </g>
        ))}
      </g>
      <Hub part={part} />
    </Orbit>
  ),
});
