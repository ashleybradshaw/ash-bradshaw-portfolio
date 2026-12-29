/**
 * Motion tokens for the Core Capabilities icons in review.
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

/** When `smooth` reaches `p`, as a share of its duration. */
export const smoothAt = (p: number) => 0.5 - Math.sin(Math.asin(1 - 2 * p) / 3);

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

export type PartPose = {
  transform?: string;
  opacity?: number;
  /** How much of a drawn line shows, from 0 to 1. */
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
