/**
 * Motion tokens for the Core Capabilities icon options.
 *
 * Every move is a pure function of time in seconds, so a pose can be drawn at
 * any moment: live, slowed down, replayed, or held still for reduced motion.
 * Moves return 0 to 1 progress and are added together to build a timeline.
 */

export const MOTION = {
  /** Slow drift and breathing: seconds per breath. */
  natural: 6,
  /** The house 400ms ease-in-out. Longer travel uses a longer duration. */
  smooth: 0.4,
  /** Overshoot of about 17%, settled in roughly 600ms. */
  spring: { stiffness: 180, damping: 13 },
  /** The softer spring for follow-through. Overshoot of about 7%. */
  settle: { stiffness: 120, damping: 14 },
  /** A detent, for the drawn icons. Overshoot under 2%, settled in about 150ms. */
  detent: { stiffness: 1600, damping: 64 },
  /** The house 120ms press, on the house ease-out curve. */
  snap: 0.12,
} as const;

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export const lerp = (from: number, to: number, p: number) => from + (to - from) * p;

/** Swings between -1 and 1. */
export function natural(t: number, period: number = MOTION.natural) {
  return Math.sin((t / period) * TAU);
}

export function smooth(t: number, at = 0, duration: number = MOTION.smooth) {
  const p = clamp01((t - at) / duration);
  return p * p * (3 - 2 * p);
}

export function spring(
  t: number,
  at = 0,
  { stiffness, damping }: { stiffness: number; damping: number } = MOTION.spring,
) {
  const s = t - at;
  if (s <= 0) return 0;
  const decay = damping / 2;
  const frequency = Math.sqrt(stiffness - decay ** 2);
  const swing = Math.cos(frequency * s) + (decay / frequency) * Math.sin(frequency * s);
  return 1 - Math.exp(-decay * s) * swing;
}

export const settle = (t: number, at = 0) => spring(t, at, MOTION.settle);

export function snap(t: number, at = 0) {
  return 1 - (1 - clamp01((t - at) / MOTION.snap)) ** 5;
}

/** A struck part: kicked away fast, then sprung back past rest to 0. */
export function strike(t: number, at = 0) {
  return snap(t, at) - spring(t, at);
}

/** A satellite's visit: it snaps into view, stays a moment, then dissolves. */
export function visit(t: number, at: number, stay: number, fade: number = MOTION.smooth) {
  return snap(t, at) - smooth(t, at + stay, fade);
}

/* Measured motion, for the blueprint and instrument icons. */

export const linear = (t: number, at = 0, duration: number = MOTION.smooth) =>
  clamp01((t - at) / duration);

const RAMP = 0.2;

/** Machine travel: a short ramp up, constant speed, then a short ramp down. */
export function travel(t: number, at: number, duration: number) {
  const p = linear(t, at, duration);
  const speed = 1 / (1 - RAMP);
  if (p < RAMP) return (speed * p ** 2) / (2 * RAMP);
  if (p > 1 - RAMP) return 1 - (speed * (1 - p) ** 2) / (2 * RAMP);
  return speed * (p - RAMP / 2);
}

/** Drops into a detent. */
export const engage = (t: number, at = 0) => spring(t, at, MOTION.detent);

/** Indexed travel. Counts from 0 to `count`, one click at a time. */
export function clicks(t: number, at: number, every: number, count: number) {
  let total = 0;
  for (let k = 0; k < count; k++) total += engage(t, at + k * every);
  return total;
}

/** A construction line for `draw`: drawn on from `at`, then wiped off the same way from `clear`. */
export const trace = (t: number, at: number, clear: number, duration = 0.7) =>
  linear(t, at, duration) + linear(t, clear, 0.45);

/** A mark that is only there while something is being measured. */
export const present = (t: number, at: number, until: number) =>
  linear(t, at, 0.15) - linear(t, until, 0.25);

/* Geometry. Artwork is drawn around 0,0, the centre of a -120 to 120 viewBox. */

export type PartPose = {
  transform?: string;
  opacity?: number;
  /** How much of a drawn line shows: 0 is undrawn, 1 is complete, 2 is wiped away again. */
  draw?: number;
};
export type Pose = Record<string, PartPose>;

const round = (value: number) => Number(value.toFixed(2));

export const move = (x: number, y: number) => `translate(${round(x)} ${round(y)})`;

export const turn = (deg: number, x = 0, y = 0) =>
  `rotate(${round(deg % 360)} ${round(x)} ${round(y)})`;

export const scale = (x: number, y = x) => `scale(${x.toFixed(4)} ${y.toFixed(4)})`;

export const cos = (deg: number) => Math.cos(deg * RAD);
export const sin = (deg: number) => Math.sin(deg * RAD);

/**
 * A paddle pointing up from the centre: two round ends joined by their tangents.
 * `root` and `tip` are the radii of those ends.
 */
export function paddlePath(inner: number, outer: number, root: number, tip: number) {
  const rootY = -(inner + root);
  const tipY = -(outer - tip);
  const slope = (tip - root) / (rootY - tipY);
  const spread = Math.sqrt(1 - slope ** 2);
  const at = (side: number, y: number, r: number) =>
    `${round(side * r * spread)} ${round(y + r * slope)}`;
  return [
    `M${at(-1, rootY, root)}L${at(-1, tipY, tip)}`,
    `A${tip} ${tip} 0 1 1 ${at(1, tipY, tip)}`,
    `L${at(1, rootY, root)}`,
    `A${root} ${root} 0 0 1 ${at(-1, rootY, root)}Z`,
  ].join("");
}

/** A point on a circle, in degrees clockwise from twelve o'clock. */
const onDial = (r: number, deg: number) => `${round(r * sin(deg))} ${round(-r * cos(deg))}`;

/** An exact arc, in degrees clockwise from twelve o'clock. */
export function arcPath(r: number, from: number, to: number) {
  const large = to - from > 180 ? 1 : 0;
  return `M${onDial(r, from)}A${r} ${r} 0 ${large} 1 ${onDial(r, to)}`;
}

/** A full circle that starts and ends at `from`, so it can be drawn on from there. */
export const ringPath = (r: number, from = 0) =>
  `${arcPath(r, from, from + 180)}A${r} ${r} 0 0 1 ${onDial(r, from)}`;

/** Radial ticks from `from` to `to`, both included. */
export function dialTicks(inner: number, outer: number, from: number, to: number, count: number) {
  return Array.from({ length: count }, (_, k) => {
    const angle = from + ((to - from) * k) / (count - 1);
    return `M${onDial(inner, angle)}L${onDial(outer, angle)}`;
  }).join("");
}

/** Closed gear outline. Gears that share a module mesh when their pitch circles touch. */
export function gearPath(teeth: number, module: number) {
  const pitch = 360 / teeth;
  const radius = (teeth * module) / 2;
  const root = radius - module * 1.1;
  const tip = radius + module * 0.9;
  const points = Array.from({ length: teeth }, (_, k) =>
    [
      [root, -0.34],
      [tip, -0.15],
      [tip, 0.15],
      [root, 0.34],
    ].map(([r, offset]) => {
      const angle = (k + offset) * pitch;
      return `${round(r * cos(angle))} ${round(r * sin(angle))}`;
    }),
  ).flat();
  return `M${points.join("L")}Z`;
}
