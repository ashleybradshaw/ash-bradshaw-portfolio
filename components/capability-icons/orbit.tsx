import type { CSSProperties, ReactNode } from "react";
import {
  cos,
  lerp,
  move,
  scale,
  sin,
  smooth,
  smoothAt,
  strike,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import type { Part } from "./createCapabilityIcon";
import styles from "./orbit.module.css";

/** The hero card icons' grid. Artwork is drawn around its centre. */
export const ORBIT_VIEWBOX = "0 0 62 62";
export const ORBIT = 28.4;
export const NODE = 2.15;
const HUB = 4.1;
const CORE = 1.55;

/**
 * Seconds. Every icon tells the same story: the parts drift out of order, the core leaves
 * the hub and laps the orbit, each part falls into place as it passes, and it comes home.
 */
export const STORY = {
  loop: 10,
  stir: 1,
  leave: 1.5,
  lap: 1.9,
  lapFor: 3.6,
  home: 5.1,
  land: 5.8,
} as const;

export const ORBIT_REST = 0.4;

export const lapAt = (s: number) => smooth(s, STORY.lap, STORY.lapFor);

/** The moment the core passes a point that is `p` of the way round, from 0 to 1. */
export const passes = (p: number) => STORY.lap + STORY.lapFor * smoothAt(p);

/** The lap starts and ends at the bottom and runs clockwise. */
export const lapAngle = (p: number) => 90 + 360 * p;

/** 0 while the core is in the hub, 1 while it is out on its lap. */
export const awayAt = (s: number) => smooth(s, STORY.leave, 0.8) - smooth(s, STORY.home, 0.7);

export type Point = { x: number; y: number };
type Route = {
  hub?: (s: number) => Point;
  /** Where the core is when it is `p` of the way round, from 0 to 1. */
  path?: (p: number) => Point;
};

const CENTRE = { x: 0, y: 0 };
export const onOrbit = (angle: number, r = ORBIT) => ({ x: r * cos(angle), y: r * sin(angle) });

/** Two small dots trail the core, and only show while it is moving. */
const TRAIL = [
  { r: 1.05, lag: 0.12 },
  { r: 0.75, lag: 0.22 },
];

/** The dashed orbit, the hub, and the core that travels between them. */
export function orbitPose(
  t: number,
  { hub = () => CENTRE, path = (p) => onOrbit(lapAngle(p)) }: Route = {},
): Pose {
  const s = t % STORY.loop;
  const at = (moment: number) => {
    const from = hub(moment);
    const to = path(lapAt(moment));
    const away = awayAt(moment);
    return move(lerp(from.x, to.x, away), lerp(from.y, to.y, away));
  };
  const home = hub(s);

  const parts: Pose = {
    // Turns once in 24 seconds like the hero cards, and is drawn along by the core.
    orbit: { transform: turn(t * 15 + 90 * (Math.floor(t / STORY.loop) + lapAt(s))) },
    hub: { transform: `${move(home.x, home.y)} ${scale(1 + 0.16 * strike(s, STORY.land - 0.1))}` },
    core: { transform: at(s) },
  };
  TRAIL.forEach(({ lag }, i) => {
    const late = s - lag;
    parts[`trail${i}`] = {
      transform: at(Math.max(0, late)),
      opacity: smooth(late, STORY.leave + 0.3) - smooth(s, STORY.home, 0.4),
    };
  });
  return parts;
}

/** The hub sits outside the collapsing parts, so the centre stays crisp on hover. */
export function Orbit({ part, children }: { part: Part; children: ReactNode }) {
  return (
    <g className={styles.drawing} transform={move(31, 31)}>
      <g className={styles.collapseReticle}>
        <g {...part("orbit")}>
          <circle r={ORBIT} className={styles.reticle} strokeDasharray="1.5 3.5" />
        </g>
      </g>
      {children}
    </g>
  );
}

export function Hub({ part }: { part: Part }) {
  return (
    <>
      <g {...part("hub")}>
        <circle r={HUB} className={`${styles.paper} ${styles.focal}`} />
      </g>
      {TRAIL.map(({ r }, i) => (
        <circle key={r} {...part(`trail${i}`)} r={r} className={styles.midFill} />
      ))}
      <circle {...part("core")} r={CORE} className={`${styles.paper} ${styles.focal}`} />
    </>
  );
}

/** A node dot. Filled ones mark what matters. */
export function Node({ filled = false }: { filled?: boolean }) {
  return (
    <circle
      r={NODE}
      className={
        filled ? `${styles.focalFill} ${styles.focal}` : `${styles.paper} ${styles.mid}`
      }
    />
  );
}

/** Slides its contents by a set amount on hover. */
export function Tuck({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  const style = { "--tuck-x": `${x}px`, "--tuck-y": `${y}px` } as CSSProperties;
  return (
    <g className={styles.tuck} style={style}>
      {children}
    </g>
  );
}
