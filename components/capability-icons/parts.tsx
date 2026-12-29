import { move, scale, type Pose } from "@/lib/capabilityIconMotion";
import type { Part } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

/**
 * A round-ended bar whose length changes without squashing its ends: the shaft
 * scales and the two caps slide.
 */
export function Bar({
  part,
  name,
  width,
  className,
}: {
  part: Part;
  name: string;
  width: number;
  className: string;
}) {
  return (
    <g className={className}>
      <rect {...part(`${name}-shaft`)} x={-width / 2} y="-1" width={width} height="2" />
      <circle {...part(`${name}-top`)} r={width / 2} />
      <circle {...part(`${name}-foot`)} r={width / 2} />
    </g>
  );
}

export function barPose(name: string, x: number, half: number): Pose {
  return {
    [`${name}-shaft`]: { transform: `${move(x, 0)} ${scale(1, half)}` },
    [`${name}-top`]: { transform: move(x, -half) },
    [`${name}-foot`]: { transform: move(x, half) },
  };
}

/** The ring pin from the current waveform, reused wherever two parts connect. */
export function Pin({ ring, r = 5.6 }: { ring: string; r?: number }) {
  return (
    <>
      <circle r={r} className={`${styles.creamFill} ${ring}`} strokeWidth="1.9" />
      <circle r={r * 0.36} className={styles.inkFill} />
    </>
  );
}

/** A card seen from slightly above: a tinted face with a solid edge under it. */
export function Plate({
  size,
  radius,
  face,
  edge,
  line,
}: {
  size: number;
  radius: number;
  face: string;
  edge: string;
  line: string;
}) {
  const box = { x: -size / 2, width: size, height: size, rx: radius };
  return (
    <>
      <rect {...box} y={-size / 2 + 4} className={edge} />
      <rect {...box} y={-size / 2} className={`${face} ${line}`} strokeWidth="1.4" />
    </>
  );
}

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

/** Four crop marks. Each corner is its own part, so the frame can close without scaling its stroke. */
export function CropMarks({ part, arm = 17 }: { part: Part; arm?: number }) {
  return CORNERS.map(([x, y], i) => (
    <path
      key={i}
      {...part(`crop${i}`)}
      d={`M0 ${-y * arm}V0H${-x * arm}`}
      fill="none"
      className={styles.inkLine}
      strokeWidth="2"
    />
  ));
}

export function cropPose(half: number): Pose {
  return Object.fromEntries(
    CORNERS.map(([x, y], i) => [`crop${i}`, { transform: move(x * half, y * half) }]),
  );
}

/** Evenly spaced dots on a circle. The first sits at three o'clock. */
export function DotRing({
  r,
  count,
  className,
  size = 1.6,
}: {
  r: number;
  count: number;
  className: string;
  size?: number;
}) {
  return (
    <circle
      r={r}
      fill="none"
      className={className}
      strokeWidth={size}
      pathLength={count}
      strokeDasharray="0.001 0.999"
    />
  );
}
