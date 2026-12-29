import {
  arcPath,
  gearPath,
  move,
  scale,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import type { Part } from "./createCapabilityIcon";
import styles from "./drafting.module.css";

type Named = { part: Part; name: string };

const ARROW = "M0 0L-9-2.8V2.8Z";
const SIDES = [-1, 1];

/**
 * A line that can be drawn on and wiped off through `draw`. A path made of several
 * strokes of equal length draws them all at once.
 */
export function Drawn({
  part,
  name,
  d,
  strokes = 1,
  className,
}: Named & { d: string; strokes?: number; className: string }) {
  return (
    <path {...part(name)} d={d} pathLength={strokes} strokeDasharray="1 1.1" className={className} />
  );
}

/** A dimension line with arrowheads. `reach` is how far its extension lines run back to the part. */
export function Dimension({ part, name, reach }: Named & { reach: number }) {
  return (
    <g {...part(name)}>
      <path {...part(`${name}-shaft`)} d="M-1 0H1" className={styles.live} />
      {SIDES.map((side) => (
        <g key={side} {...part(`${name}-end${side}`)}>
          <path d={`M0 ${-reach}V5`} className={`${styles.hair} ${styles.fine}`} />
          <path d={ARROW} transform={scale(side, 1)} className={styles.liveFill} />
        </g>
      ))}
    </g>
  );
}

/** Measures `half` either side of a point. It fades out when there is no room for its arrowheads. */
export function dimensionPose(name: string, at: string, half: number, show: number): Pose {
  return {
    [name]: { transform: at, opacity: show * Math.min(1, Math.max(0, (half - 9) / 5)) },
    [`${name}-shaft`]: { transform: scale(half, 1) },
    [`${name}-end-1`]: { transform: move(-half, 0) },
    [`${name}-end1`]: { transform: move(half, 0) },
  };
}

/** An angle arc that opens clockwise from twelve o'clock, led by an arrowhead. */
export function Sweep({ part, name, r, range }: Named & { r: number; range: number }) {
  return (
    <g {...part(name)}>
      <Drawn part={part} name={`${name}-arc`} d={arcPath(r, 0, range)} className={styles.live} />
      <g {...part(`${name}-tip`)}>
        <path d={ARROW} transform={move(0, -r)} className={styles.liveFill} />
      </g>
    </g>
  );
}

export function sweepPose(name: string, at: string, p: number, range: number, show: number): Pose {
  return {
    [name]: { transform: at, opacity: show },
    [`${name}-arc`]: { draw: p },
    [`${name}-tip`]: { transform: turn(range * p) },
  };
}

/** Radial ticks all the way round, drawn as one dashed circle. */
export function TickRing({
  r,
  count,
  length,
  className,
}: {
  r: number;
  count: number;
  length: number;
  className: string;
}) {
  const width = count / (2 * Math.PI * r);
  return (
    <circle
      r={r}
      className={className}
      style={{ strokeWidth: length }}
      pathLength={count}
      strokeDasharray={`${width.toFixed(3)} ${(1 - width).toFixed(3)}`}
      strokeDashoffset={(width / 2).toFixed(3)}
    />
  );
}

/**
 * A spoked gear. Its teeth give way to a plain rim when the icon is small.
 * Gears that follow are drawn lighter than the one that drives.
 */
export function Gear({
  teeth,
  module,
  className = styles.stone,
}: {
  teeth: number;
  module: number;
  className?: string;
}) {
  const r = (teeth * module) / 2;
  const spoke = r * 0.62;
  return (
    <>
      <path
        d={gearPath(teeth, module)}
        className={`${styles.paper} ${className} ${styles.fine}`}
      />
      <circle r={r - module} className={`${styles.paper} ${className}`} />
      <path d={`M${-spoke} 0H${spoke}M0 ${-spoke}V${spoke}`} className={`${styles.hair} ${styles.fine}`} />
    </>
  );
}

/** The point everything is measured from. */
export function Datum({ r = 8 }: { r?: number }) {
  return (
    <>
      <circle r={r} className={`${styles.paper} ${styles.heavy}`} />
      <circle r={r * 0.4} className={styles.liveFill} />
    </>
  );
}

/**
 * A folding rule pointing up from the centre, its tip cut at 45 degrees. Two rules with
 * opposite `half` widths meet as a mitred corner.
 */
export function rulePath(inner: number, outer: number, half: number) {
  const w = Math.abs(half);
  return `M${-w} ${-inner}V${-(outer - half)}L${w} ${-(outer + half)}V${-inner}Z`;
}
