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

const SPRING_DECAY = MOTION.spring.damping / 2;
const SPRING_FREQUENCY = Math.sqrt(MOTION.spring.stiffness - SPRING_DECAY ** 2);

export function spring(t: number, at = 0) {
  const s = t - at;
  if (s <= 0) return 0;
  const swing =
    Math.cos(SPRING_FREQUENCY * s) +
    (SPRING_DECAY / SPRING_FREQUENCY) * Math.sin(SPRING_FREQUENCY * s);
  return 1 - Math.exp(-SPRING_DECAY * s) * swing;
}

export function snap(t: number, at = 0) {
  return 1 - (1 - clamp01((t - at) / MOTION.snap)) ** 5;
}

/** A struck part: kicked away fast, then sprung back past rest to 0. */
export function strike(t: number, at = 0) {
  return snap(t, at) - spring(t, at);
}

/* Geometry. Artwork is drawn around 0,0, the centre of a -120 to 120 viewBox. */

export type PartPose = { transform?: string; opacity?: number };
export type Pose = Record<string, PartPose>;

const round = (value: number) => Number(value.toFixed(2));

export const move = (x: number, y: number) => `translate(${round(x)} ${round(y)})`;

export const turn = (deg: number, x = 0, y = 0) =>
  `rotate(${round(deg % 360)} ${round(x)} ${round(y)})`;

export const scale = (x: number, y = x) => `scale(${x.toFixed(4)} ${y.toFixed(4)})`;

export const cos = (deg: number) => Math.cos(deg * RAD);
export const sin = (deg: number) => Math.sin(deg * RAD);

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
