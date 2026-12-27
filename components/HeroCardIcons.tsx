import type { ReactNode } from "react";
import styles from "./HeroCards.module.css";

const STROKE = 1.15;

function IconFrame({ children }: { children: ReactNode }) {
  return (
    <svg
      className={styles.iconSvg}
      viewBox="0 0 62 62"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

function DottedOrbit() {
  return (
    <g className={styles.collapseReticle}>
      <g className={styles.spin24}>
        <circle
          className={styles.iconReticle}
          cx="31"
          cy="31"
          r="28.4"
          stroke="currentColor"
          strokeWidth={STROKE}
          strokeDasharray="1.5 3.5"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

/** Card 1: wireframe sphere with crop reticle. */
export function WhoIAmIcon() {
  return (
    <IconFrame>
      <DottedOrbit />
      <g className={`${styles.cropNw} ${styles.iconMid}`}>
        <path
          d="M3.5 11.5V3.5H11.5"
          stroke="currentColor"
          strokeWidth={STROKE}
          strokeLinecap="square"
        />
      </g>
      <g className={`${styles.cropNe} ${styles.iconMid}`}>
        <path
          d="M50.5 3.5H58.5V11.5"
          stroke="currentColor"
          strokeWidth={STROKE}
          strokeLinecap="square"
        />
      </g>
      <g className={`${styles.cropSe} ${styles.iconMid}`}>
        <path
          d="M58.5 50.5V58.5H50.5"
          stroke="currentColor"
          strokeWidth={STROKE}
          strokeLinecap="square"
        />
      </g>
      <g className={`${styles.cropSw} ${styles.iconMid}`}>
        <path
          d="M11.5 58.5H3.5V50.5"
          stroke="currentColor"
          strokeWidth={STROKE}
          strokeLinecap="square"
        />
      </g>
      <g className={styles.collapseSphere}>
        <circle
          className={styles.iconMid}
          cx="31"
          cy="31"
          r="14.2"
          stroke="currentColor"
          strokeWidth={STROKE}
        />
        <g className={styles.spin20}>
          <ellipse
            className={styles.iconMid}
            cx="31"
            cy="31"
            rx="14.2"
            ry="5.4"
            stroke="currentColor"
            strokeWidth={STROKE}
            transform="rotate(-22 31 31)"
          />
          <ellipse
            className={styles.iconFocal}
            cx="31"
            cy="31"
            rx="5.4"
            ry="14.2"
            stroke="currentColor"
            strokeWidth={STROKE}
            transform="rotate(68 31 31)"
          />
          <circle
            className={styles.iconFocal}
            cx="43.4"
            cy="24.6"
            r="1.35"
            fill="currentColor"
          />
        </g>
      </g>
    </IconFrame>
  );
}

/** Card 2: precision compass sweep. Needle stays in dark ink via currentColor. */
export function RightNowIcon() {
  return (
    <IconFrame>
      <DottedOrbit />
      <path
        className={styles.iconReticle}
        d="M31 6.6V9.4M31 52.6V55.4M6.6 31H9.4M52.6 31H55.4"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
      <g className={styles.collapseArcs}>
        <g className={`${styles.spin24Reverse} ${styles.iconMid}`}>
          <circle
            cx="31"
            cy="31"
            r="21.8"
            stroke="currentColor"
            strokeWidth={STROKE}
            strokeDasharray="18 10 8 14 22 12"
            strokeLinecap="round"
          />
          <circle
            cx="31"
            cy="31"
            r="16.4"
            stroke="currentColor"
            strokeWidth={STROKE}
            strokeDasharray="12 9 16 8 10 11"
            strokeLinecap="round"
          />
        </g>
      </g>
      <g className={styles.collapseNeedle}>
        <g className={`${styles.spin18} ${styles.iconFocal}`}>
          <line
            x1="31"
            y1="31"
            x2="45.8"
            y2="16.6"
            stroke="currentColor"
            strokeWidth={STROKE}
            strokeLinecap="round"
          />
          <circle cx="45.8" cy="16.6" r="1.5" fill="currentColor" />
        </g>
      </g>
      <circle
        className={styles.iconFocal}
        cx="31"
        cy="31"
        r="4.1"
        stroke="currentColor"
        strokeWidth={STROKE}
      />
      <circle
        className={styles.iconFocal}
        cx="31"
        cy="31"
        r="1.55"
        stroke="currentColor"
        strokeWidth={STROKE}
      />
    </IconFrame>
  );
}

/** Card 3: concentric orbitals with an orbiting wireframe planet. */
export function CorePhilosophyIcon() {
  return (
    <IconFrame>
      <DottedOrbit />
      <g className={styles.collapseRings}>
        <g className={`${styles.spin22} ${styles.iconMid}`}>
          <circle
            cx="31"
            cy="31"
            r="20.6"
            stroke="currentColor"
            strokeWidth={STROKE}
            strokeDasharray="28 14 10 18"
            strokeLinecap="round"
          />
          <circle
            cx="31"
            cy="31"
            r="15.6"
            stroke="currentColor"
            strokeWidth={STROKE}
            strokeDasharray="3.2 4.4"
            strokeLinecap="round"
          />
          <circle
            cx="31"
            cy="31"
            r="13.2"
            stroke="currentColor"
            strokeWidth={STROKE}
            strokeDasharray="22 16 8 12"
            strokeLinecap="round"
          />
        </g>
      </g>
      <circle
        className={styles.iconFocal}
        cx="31"
        cy="31"
        r="1.35"
        fill="currentColor"
      />
      <g className={styles.collapsePlanet}>
        <g className={`${styles.spin18} ${styles.iconFocal}`}>
          <g transform="translate(31 10.4)">
            <circle
              cx="0"
              cy="0"
              r="4.3"
              stroke="currentColor"
              strokeWidth={STROKE}
            />
            <ellipse
              cx="0"
              cy="0"
              rx="6.1"
              ry="2.15"
              stroke="currentColor"
              strokeWidth={STROKE}
              transform="rotate(-24)"
            />
            <circle cx="1.45" cy="-1.35" r="0.7" fill="currentColor" />
          </g>
        </g>
      </g>
    </IconFrame>
  );
}

const HUB_NODES = [0, 1, 2, 3, 4, 5].map((index) => {
  const angle = ((-90 + index * 60) * Math.PI) / 180;
  return {
    x: 31 + 19.6 * Math.cos(angle),
    y: 31 + 19.6 * Math.sin(angle),
    x1: 31 + 6.2 * Math.cos(angle),
    y1: 31 + 6.2 * Math.sin(angle),
    highlight: index === 0 || index === 3,
  };
});

/** Card 4: six-spoke system hub. */
export function CaseStudyIcon() {
  return (
    <IconFrame>
      <DottedOrbit />
      <circle
        className={styles.iconFocal}
        cx="31"
        cy="31"
        r="6.2"
        stroke="currentColor"
        strokeWidth={STROKE}
      />
      <circle
        className={styles.iconFocal}
        cx="31"
        cy="31"
        r="2.5"
        stroke="currentColor"
        strokeWidth={STROKE}
      />
      <g className={styles.collapseHub}>
        <g className={styles.spin22}>
          {HUB_NODES.map((node) => (
            <g key={`${node.x}-${node.y}`}>
              <line
                className={styles.iconMid}
                x1={node.x1}
                y1={node.y1}
                x2={node.x}
                y2={node.y}
                stroke="currentColor"
                strokeWidth={STROKE}
                strokeLinecap="round"
              />
              <circle
                className={node.highlight ? styles.iconFocal : styles.iconMid}
                cx={node.x}
                cy={node.y}
                r="2.15"
                fill={node.highlight ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth={STROKE}
              />
            </g>
          ))}
        </g>
      </g>
    </IconFrame>
  );
}

export function HeroCardIcon({ id }: { id: string }) {
  switch (id) {
    case "who-i-am":
      return <WhoIAmIcon />;
    case "where-i-am":
      return <RightNowIcon />;
    case "core-philosophy":
      return <CorePhilosophyIcon />;
    case "case-study":
      return <CaseStudyIcon />;
    default:
      return <WhoIAmIcon />;
  }
}
