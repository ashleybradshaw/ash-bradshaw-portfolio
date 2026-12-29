"use client";

import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import {
  BUOY_BARS,
  FEEL,
  PINWHEEL_SPOKE_ORDER,
  PLANE_ORDER,
  REVEAL_MS,
  SIGNAL_BAR_COUNT,
  SIGNAL_BAR_ORDER,
  SIGNAL_START_X,
  SIGNAL_STEP,
  STATIC_T,
  TUNNEL_DISC_ORDER,
  arcPath,
  bloomScale,
  bloomTransform,
  clampDt,
  dampPerFrame,
  lerpPerFrame,
  pinwheelPose,
  planesPose,
  revealAmount,
  signalBarHalfHeight,
  signalTrace,
  staticSignalPose,
  stepSpring,
  tunnelPose,
  type CoreCapabilityIconKind,
} from "@/lib/coreCapabilityMotion";
import styles from "./CoreCapabilityIcon.module.css";

type CoreCapabilityIconProps = {
  kind: CoreCapabilityIconKind;
  className?: string;
  /** Hold the static pose, as reduced motion does. */
  still?: boolean;
};

type HoverState = {
  active: boolean;
  nx: number;
  ny: number;
  curX: number;
  curY: number;
  pluckBar: number;
  pluckEnergy: number;
  spinVel: number;
  spinBoost: number;
  bloomMs: number;
  detail: number;
  snap: number;
};

type BuoySim = { y: number; v: number };

const SPIN_MAX = 1.35;
const SPIN_NUDGE = 0.22;
const DOT_DASH = "1 6";
const GUIDE_DASH = "0.5 6";

function createHoverState(): HoverState {
  return {
    active: false,
    nx: 0.5,
    ny: 0.5,
    curX: 0,
    curY: 0,
    pluckBar: 8,
    pluckEnergy: 0,
    spinVel: 0,
    spinBoost: 0,
    bloomMs: -1,
    detail: 0,
    snap: 0,
  };
}

function setAttr(node: Element | null, name: string, value: string) {
  node?.setAttribute(name, value);
}

function query(svg: SVGSVGElement, selector: string) {
  return svg.querySelector(selector);
}

function queryAll(svg: SVGSVGElement, selector: string) {
  return Array.from(svg.querySelectorAll(selector));
}

function prefersReduceMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function restOpacity(node: Element) {
  const stored = node.getAttribute("data-rest-opacity");
  if (stored) return Number(stored);
  const current = node.getAttribute("opacity");
  const value = current ? Number(current) : 1;
  node.setAttribute("data-rest-opacity", String(value));
  return value;
}

function setAssembleOpacity(svg: SVGSVGElement, amount: number) {
  queryAll(svg, "[data-assemble]").forEach((node) => {
    setAttr(node, "opacity", (restOpacity(node) * amount).toFixed(3));
  });
}

function paintReveal(svg: SVGSVGElement, elapsedMs: number) {
  if (elapsedMs >= REVEAL_MS) {
    setAssembleOpacity(svg, 1);
    return;
  }

  queryAll(svg, "[data-assemble='guide']").forEach((node) => {
    setAttr(node, "opacity", (restOpacity(node) * revealAmount(elapsedMs, 0, 260)).toFixed(3));
  });

  queryAll(svg, "[data-assemble='part']").forEach((node) => {
    const order = Number(node.getAttribute("data-order") ?? "0");
    setAttr(
      node,
      "opacity",
      (restOpacity(node) * revealAmount(elapsedMs, 120 + order * 26, 180)).toFixed(3),
    );
  });

  queryAll(svg, "[data-assemble='focal']").forEach((node) => {
    setAttr(node, "opacity", (restOpacity(node) * revealAmount(elapsedMs, 500, 230)).toFixed(3));
  });
}

function paintHoverChrome(svg: SVGSVGElement, hover: HoverState, dt: number, simulate: boolean) {
  if (simulate) {
    if (hover.bloomMs >= 0) hover.bloomMs += dt * 1000;
    hover.detail = lerpPerFrame(hover.detail, hover.active ? 1 : 0, 0.16, dt);
    hover.snap = lerpPerFrame(hover.snap, hover.active ? 1 : 0, 0.18, dt);
  }
  const scale = bloomScale(hover.bloomMs);
  setAttr(query(svg, "[data-bloom]"), "transform", bloomTransform(scale));
  queryAll(svg, "[data-hover-detail]").forEach((node) => {
    setAttr(node, "opacity", (hover.detail * 0.72).toFixed(3));
  });
}

function paintSignal(
  svg: SVGSVGElement,
  ts: number,
  hover: HoverState,
  buoys: BuoySim[],
  dt: number,
  simulate: boolean,
) {
  const bars = queryAll(svg, "[data-bar]");
  const tops: number[] = [];
  const ribbonTop: string[] = [];
  const ribbonBot: string[] = [];

  for (let i = 0; i < SIGNAL_BAR_COUNT; i++) {
    const x = SIGNAL_START_X + i * SIGNAL_STEP;
    let pluck = 0;
    if (hover.pluckEnergy > 0.01) {
      const dist = Math.abs(i - hover.pluckBar);
      pluck =
        hover.pluckEnergy *
        Math.exp(-dist * 0.5) *
        Math.sin(ts * 12 - dist * 0.8) *
        18;
    }
    const halfH = signalBarHalfHeight(i, ts, pluck);
    const y1 = 120 - halfH;
    const y2 = 120 + halfH;
    tops.push(y1);
    setAttr(bars[i] ?? null, "y1", y1.toFixed(2));
    setAttr(bars[i] ?? null, "y2", y2.toFixed(2));
    ribbonTop.push(`${i === 0 ? "M" : "L"} ${x} ${(120 - halfH * 1.18).toFixed(1)}`);
    ribbonBot.unshift(`L ${x} ${(120 + halfH * 1.18).toFixed(1)}`);
  }

  setAttr(query(svg, "[data-ribbon]"), "d", `${ribbonTop.join(" ")} ${ribbonBot.join(" ")} Z`);

  if (simulate) {
    hover.pluckEnergy = dampPerFrame(hover.pluckEnergy, 0.94, dt);
    buoys.forEach((buoy, index) => {
      const next = stepSpring(
        buoy.y,
        buoy.v,
        tops[BUOY_BARS[index].idx],
        FEEL.spring,
        dt,
      );
      buoy.y = next.y;
      buoy.v = next.v;
    });
  }

  const buoyNodes = queryAll(svg, "[data-buoy]");
  buoys.forEach((buoy, index) => {
    setAttr(buoyNodes[index] ?? null, "transform", `translate(0, ${buoy.y.toFixed(2)})`);
  });

  const ticks = queryAll(svg, "[data-peak-tick]");
  BUOY_BARS.forEach((buoy, index) => {
    if (buoy.solid) return;
    const tick = ticks.shift();
    const x = SIGNAL_START_X + buoy.idx * SIGNAL_STEP;
    setAttr(tick ?? null, "transform", `translate(${x}, ${buoys[index].y.toFixed(2)})`);
  });

  const trace = signalTrace(
    ts,
    buoys.map((buoy) => buoy.y),
  );
  setAttr(query(svg, "[data-trace]"), "d", trace.d);
  const traceOpacity = Math.min(0.92, trace.opacity + hover.detail * 0.28);
  setAttr(query(svg, "[data-trace]"), "opacity", traceOpacity.toFixed(2));
}

function paintPinwheel(svg: SVGSVGElement, ts: number, hover: HoverState, dt: number, simulate: boolean) {
  if (simulate) {
    hover.spinBoost += hover.spinVel * dt * 60;
    hover.spinVel = dampPerFrame(hover.spinVel, 0.96, dt);
    if (Math.abs(hover.spinVel) < 0.002) hover.spinVel = 0;
  }
  const pose = pinwheelPose(ts, hover.spinBoost);
  const bloom = bloomScale(hover.bloomMs);
  setAttr(query(svg, "[data-wheel]"), "transform", pose.wheel);
  setAttr(query(svg, "[data-shadow-wheel]"), "transform", pose.shadow);
  const bracketScale = 1 + 0.028 * FEEL.amp * Math.sin(ts * 1.8);
  const pulled = bracketScale * (0.94 + 0.06 * bloom);
  setAttr(
    query(svg, "[data-brackets]"),
    "transform",
    `translate(120 120) scale(${pulled.toFixed(3)}) translate(-120 -120)`,
  );
  const sats = queryAll(svg, "[data-sat]");
  pose.satellites.forEach((sat, index) => {
    setAttr(sats[index] ?? null, "cx", sat.cx.toFixed(1));
    setAttr(sats[index] ?? null, "cy", sat.cy.toFixed(1));
  });
}

function paintPlanes(svg: SVGSVGElement, ts: number, hover: HoverState, dt: number, simulate: boolean) {
  if (simulate) {
    const targetX = hover.active ? (hover.nx - 0.5) * 16 : 0;
    const targetY = hover.active ? (hover.ny - 0.5) * 16 : 0;
    hover.curX = lerpPerFrame(hover.curX, targetX, 0.1, dt);
    hover.curY = lerpPerFrame(hover.curY, targetY, 0.1, dt);
  }
  const pose = planesPose(ts, hover.curX, hover.curY);
  const layers = queryAll(svg, "[data-plane]");
  pose.layers.forEach((layer, index) => {
    const dx = layer.dx * (1 - hover.snap * 0.72);
    const dy = layer.dy * (1 - hover.snap * 0.72);
    setAttr(
      layers[index] ?? null,
      "transform",
      `translate(${dx.toFixed(2)}, ${dy.toFixed(2)})`,
    );
  });
  setAttr(query(svg, "[data-pulse]"), "r", pose.pulseR.toFixed(1));
  setAttr(query(svg, "[data-pulse]"), "opacity", pose.pulseOpacity.toFixed(2));
}

function paintTunnel(svg: SVGSVGElement, ts: number, hover: HoverState, dt: number, simulate: boolean) {
  if (simulate) {
    const targetX = hover.active ? (hover.nx - 0.5) * 20 : 0;
    const targetY = hover.active ? (hover.ny - 0.5) * 20 : 0;
    hover.curX = lerpPerFrame(hover.curX, targetX, 0.08, dt);
    hover.curY = lerpPerFrame(hover.curY, targetY, 0.08, dt);
  }
  const pose = tunnelPose(ts, hover.curX, hover.curY);
  const bloom = bloomScale(hover.bloomMs);
  const discs = queryAll(svg, "[data-disc]");
  pose.discs.forEach((disc, index) => {
    const depth = index / 5;
    const pull = 1 - (1 - bloom) * (0.35 + depth * 0.65);
    const cx = 120 + (disc.cx - 120) * pull;
    const cy = 120 + (disc.cy - 120) * pull;
    setAttr(discs[index] ?? null, "cx", cx.toFixed(2));
    setAttr(discs[index] ?? null, "cy", cy.toFixed(2));
    setAttr(discs[index] ?? null, "r", ([84, 70, 56, 42, 29, 17][index] * (0.96 + 0.04 * bloom)).toFixed(2));
  });
  setAttr(query(svg, "[data-core]"), "cx", pose.core.cx.toFixed(2));
  setAttr(query(svg, "[data-core]"), "cy", pose.core.cy.toFixed(2));
  setAttr(
    query(svg, "[data-compass]"),
    "transform",
    `rotate(${pose.arcAngle.toFixed(2)} 120 120)`,
  );
  const ripple = query(svg, "[data-ripple]");
  setAttr(ripple, "cx", pose.ripple.cx.toFixed(1));
  setAttr(ripple, "cy", pose.ripple.cy.toFixed(1));
  setAttr(ripple, "r", pose.ripple.r.toFixed(1));
  setAttr(ripple, "opacity", pose.ripple.opacity.toFixed(2));
}

function paintIcon(
  kind: CoreCapabilityIconKind,
  svg: SVGSVGElement,
  ts: number,
  hover: HoverState,
  buoys: BuoySim[],
  dt: number,
  simulate: boolean,
) {
  paintHoverChrome(svg, hover, dt, simulate);
  if (kind === "signal") paintSignal(svg, ts, hover, buoys, dt, simulate);
  else if (kind === "pinwheel") paintPinwheel(svg, ts, hover, dt, simulate);
  else if (kind === "planes") paintPlanes(svg, ts, hover, dt, simulate);
  else paintTunnel(svg, ts, hover, dt, simulate);
}

function BrokenFrame({
  x,
  y,
  size,
  gap = 12,
}: {
  x: number;
  y: number;
  size: number;
  gap?: number;
}) {
  const mid = size / 2;
  return (
    <g className={styles.guideStroke} strokeWidth="1" fill="none" strokeLinecap="round" strokeDasharray={GUIDE_DASH}>
      <line x1={x} y1={y} x2={x + mid - gap} y2={y} />
      <line x1={x + mid + gap} y1={y} x2={x + size} y2={y} />
      <line x1={x + size} y1={y} x2={x + size} y2={y + mid - gap} />
      <line x1={x + size} y1={y + mid + gap} x2={x + size} y2={y + size} />
      <line x1={x + size} y1={y + size} x2={x + mid + gap} y2={y + size} />
      <line x1={x + mid - gap} y1={y + size} x2={x} y2={y + size} />
      <line x1={x} y1={y + size} x2={x} y2={y + mid + gap} />
      <line x1={x} y1={y + mid - gap} x2={x} y2={y} />
    </g>
  );
}

function SignalIcon({ uid }: { uid: string }) {
  const pose = staticSignalPose();
  return (
    <g data-bloom="" transform={bloomTransform(1)}>
      <defs>
        <linearGradient id={`cloudRib${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" className={styles.ribStart} />
          <stop offset="50%" className={styles.ribMid} />
          <stop offset="100%" className={styles.ribEnd} />
        </linearGradient>
      </defs>
      <g data-assemble="guide" className={styles.guideStroke} strokeWidth="1" fill="none" strokeLinecap="round">
        <line x1="24" y1="120" x2="108" y2="120" strokeDasharray={GUIDE_DASH} />
        <line x1="132" y1="120" x2="216" y2="120" strokeDasharray={GUIDE_DASH} />
        {Array.from({ length: SIGNAL_BAR_COUNT }, (_, i) => {
          const x = SIGNAL_START_X + i * SIGNAL_STEP;
          return (
            <g key={x}>
              <line x1={x} y1="38" x2={x} y2="86" opacity="0.65" strokeDasharray={GUIDE_DASH} />
              <line x1={x} y1="98" x2={x} y2="142" opacity="0.65" strokeDasharray={GUIDE_DASH} />
              <line x1={x} y1="154" x2={x} y2="202" opacity="0.65" strokeDasharray={GUIDE_DASH} />
              <line x1={x - 2} y1="38" x2={x + 2} y2="38" opacity="0.8" />
              <line x1={x - 2} y1="202" x2={x + 2} y2="202" opacity="0.8" />
            </g>
          );
        })}
      </g>
      <path
        data-assemble="part"
        data-order="2"
        data-ribbon=""
        d={pose.ribbon}
        fill={`url(#cloudRib${uid})`}
        className={styles.guideStrongStroke}
        strokeOpacity="0.28"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
      <path
        data-assemble="focal"
        data-trace=""
        d={pose.trace.d}
        fill="none"
        className={styles.accentStroke}
        strokeWidth="1.2"
        strokeDasharray={DOT_DASH}
        strokeLinecap="round"
        opacity={pose.trace.opacity.toFixed(2)}
      />
      <g>
        {pose.bars.map((bar, i) => {
          const x = SIGNAL_START_X + i * SIGNAL_STEP;
          const distFromPeak = Math.min(Math.abs(i - 4.5), Math.abs(i - 12.5));
          const strokeClass =
            distFromPeak < 1.8
              ? styles.inkStroke
              : distFromPeak < 3.6
                ? styles.graphiteStroke
                : styles.stoneStroke;
          return (
            <g key={x} data-assemble="part" data-order={SIGNAL_BAR_ORDER.indexOf(i)}>
              <line
                data-bar=""
                x1={x}
                x2={x}
                y1={bar.y1.toFixed(2)}
                y2={bar.y2.toFixed(2)}
                className={strokeClass}
                strokeWidth={distFromPeak < 1.8 ? 3.4 : 2.8}
                strokeLinecap="round"
              />
            </g>
          );
        })}
      </g>
      {BUOY_BARS.map((buoy, index) => {
        const x = SIGNAL_START_X + buoy.idx * SIGNAL_STEP;
        return (
          <g
            key={buoy.idx}
            data-assemble="focal"
            data-buoy=""
            transform={`translate(0, ${pose.buoyYs[index].toFixed(2)})`}
          >
            {buoy.solid ? (
              <circle cx={x} cy="0" r="4.2" className={styles.inkFill} />
            ) : (
              <>
                <circle
                  cx={x}
                  cy="0"
                  r="5.8"
                  className={`${styles.creamFill} ${styles.accentStroke}`}
                  strokeWidth="1.6"
                />
                <circle cx={x} cy="0" r="1.9" className={styles.inkFill} />
              </>
            )}
          </g>
        );
      })}
      {BUOY_BARS.filter((buoy) => !buoy.solid).map((buoy, index) => {
        const x = SIGNAL_START_X + buoy.idx * SIGNAL_STEP;
        return (
          <g
            key={`tick-${buoy.idx}`}
            data-hover-detail=""
            data-peak-tick=""
            opacity="0"
            transform={`translate(${x}, ${pose.buoyYs[index === 0 ? 0 : 3].toFixed(2)})`}
            className={styles.accentStroke}
            strokeWidth="1"
            strokeLinecap="round"
          >
            <line x1="-8" y1="0" x2="-4.5" y2="0" />
            <line x1="4.5" y1="0" x2="8" y2="0" />
            <line x1="0" y1="-8" x2="0" y2="-4.5" />
            <line x1="0" y1="4.5" x2="0" y2="8" />
          </g>
        );
      })}
    </g>
  );
}

function PinwheelIcon() {
  const pose = pinwheelPose(STATIC_T * FEEL.speed);
  return (
    <g data-bloom="" transform={bloomTransform(1)}>
      <g data-assemble="guide" fill="none" strokeWidth="1" strokeLinecap="round">
        <BrokenFrame x={40} y={40} size={160} />
        <line
          x1="48"
          y1="48"
          x2="108"
          y2="108"
          className={styles.guideStroke}
          strokeDasharray={GUIDE_DASH}
          opacity="0.6"
        />
        <line
          x1="132"
          y1="132"
          x2="192"
          y2="192"
          className={styles.guideStroke}
          strokeDasharray={GUIDE_DASH}
          opacity="0.6"
        />
        <line
          x1="192"
          y1="48"
          x2="132"
          y2="108"
          className={styles.guideStroke}
          strokeDasharray={GUIDE_DASH}
          opacity="0.6"
        />
        <line
          x1="108"
          y1="132"
          x2="48"
          y2="192"
          className={styles.guideStroke}
          strokeDasharray={GUIDE_DASH}
          opacity="0.6"
        />
        {[
          [ -78, -18],
          [18, 78],
          [102, 198],
          [198, 282],
        ].map(([start, end]) => (
          <path
            key={`${start}-${end}`}
            d={arcPath(120, 120, 80, start, end)}
            className={styles.guideStrongStroke}
            strokeDasharray={DOT_DASH}
          />
        ))}
        <line x1="120" y1="30" x2="120" y2="44" className={styles.stoneStroke} strokeWidth="1.3" />
        <line x1="120" y1="196" x2="120" y2="210" className={styles.stoneStroke} strokeWidth="1.3" />
        <line x1="30" y1="120" x2="44" y2="120" className={styles.stoneStroke} strokeWidth="1.3" />
        <line x1="196" y1="120" x2="210" y2="120" className={styles.stoneStroke} strokeWidth="1.3" />
      </g>
      <g
        data-assemble="focal"
        data-brackets=""
        className={styles.inkStroke}
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="square"
        transform={pose.brackets}
      >
        <path d="M 32 54 L 32 32 L 54 32" />
        <path d="M 186 32 L 208 32 L 208 54" />
        <path d="M 208 186 L 208 208 L 186 208" />
        <path d="M 54 208 L 32 208 L 32 186" />
      </g>
      <g data-shadow-wheel="" opacity="0.32" transform={pose.shadow}>
        {Array.from({ length: 8 }, (_, i) => (
          <polygon
            key={i}
            data-assemble="part"
            data-order={PINWHEEL_SPOKE_ORDER.indexOf(i)}
            points="117,108 123,108 126,38 114,38"
            className={styles.vellum32}
            transform={`rotate(${i * 45} 120 120)`}
          />
        ))}
      </g>
      <g data-wheel="" transform={pose.wheel}>
        {Array.from({ length: 8 }, (_, i) => (
          <polygon
            key={i}
            data-assemble="part"
            data-order={PINWHEEL_SPOKE_ORDER.indexOf(i)}
            points="117.6,108 122.4,108 125.5,42 114.5,42"
            className={i % 2 === 0 ? styles.inkFill : styles.stoneFill}
            transform={`rotate(${i * 45} 120 120)`}
          />
        ))}
      </g>
      <g data-assemble="focal">
        <circle
          data-sat=""
          cx={pose.satellites[0].cx.toFixed(1)}
          cy={pose.satellites[0].cy.toFixed(1)}
          r="3"
          className={styles.accentFill}
        />
        <circle
          data-sat=""
          cx={pose.satellites[1].cx.toFixed(1)}
          cy={pose.satellites[1].cy.toFixed(1)}
          r="3.5"
          className={`${styles.creamFill} ${styles.stoneStroke}`}
          strokeWidth="1.4"
        />
        <circle
          data-sat=""
          cx={pose.satellites[2].cx.toFixed(1)}
          cy={pose.satellites[2].cy.toFixed(1)}
          r="2.3"
          className={styles.vellum32}
        />
      </g>
      <g data-assemble="focal">
        <circle cx="120" cy="123.5" r="11.2" className={styles.shadowFill} />
        <circle
          cx="120"
          cy="120"
          r="10.5"
          className={`${styles.creamFill} ${styles.accentStroke}`}
          strokeWidth="2.2"
        />
        <circle cx="120" cy="120" r="3.2" className={styles.inkFill} />
      </g>
      <g data-hover-detail="" opacity="0" className={styles.accentStroke} strokeWidth="1.1" strokeLinecap="round">
        <line x1="120" y1="34" x2="120" y2="38" />
        <line x1="120" y1="202" x2="120" y2="206" />
        <line x1="34" y1="120" x2="38" y2="120" />
        <line x1="202" y1="120" x2="206" y2="120" />
      </g>
    </g>
  );
}

function PlanesIcon() {
  const pose = planesPose(STATIC_T * FEEL.speed);
  const layer = (index: number) =>
    `translate(${pose.layers[index].dx.toFixed(2)}, ${pose.layers[index].dy.toFixed(2)})`;
  return (
    <g data-bloom="" transform={bloomTransform(1)}>
      <g data-assemble="guide" className={styles.guideStroke} strokeWidth="1" fill="none" strokeLinecap="round">
        <BrokenFrame x={34} y={34} size={172} />
        <line x1="42" y1="42" x2="108" y2="108" strokeDasharray={GUIDE_DASH} opacity="0.65" />
        <line x1="132" y1="132" x2="198" y2="198" strokeDasharray={GUIDE_DASH} opacity="0.65" />
      </g>
      <g data-assemble="part" data-order={PLANE_ORDER.indexOf(0)} data-plane="" transform={layer(0)}>
        <rect
          x="52"
          y="52"
          width="92"
          height="92"
          rx="10"
          fill="none"
          className={styles.guideStrongStroke}
          strokeWidth="1.4"
          strokeDasharray={DOT_DASH}
          strokeLinecap="round"
        />
        <line x1="52" y1="98" x2="46" y2="98" className={styles.guideStrongStroke} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="98" y1="52" x2="98" y2="46" className={styles.guideStrongStroke} strokeWidth="1.2" strokeLinecap="round" />
      </g>
      <g data-assemble="part" data-order={PLANE_ORDER.indexOf(1)} data-plane="" transform={layer(1)}>
        <rect x="66" y="70" width="92" height="92" rx="10" className={styles.shadowFill} />
        <rect
          x="66"
          y="66"
          width="92"
          height="92"
          rx="10"
          className={`${styles.vellum14} ${styles.guideStrongStroke}`}
          fillOpacity="0.65"
          strokeWidth="1.2"
        />
      </g>
      <g data-assemble="part" data-order={PLANE_ORDER.indexOf(2)} data-plane="" transform={layer(2)}>
        <rect x="80" y="84" width="92" height="92" rx="10" className={styles.shadowFill} />
        <rect
          x="80"
          y="80"
          width="92"
          height="92"
          rx="10"
          className={`${styles.vellum22} ${styles.stoneStroke}`}
          fillOpacity="0.72"
          strokeWidth="1.2"
        />
        <path
          d="M88 92 h8 M92 88 v8"
          className={styles.stoneStroke}
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.6"
        />
      </g>
      <g data-assemble="focal" data-plane="" transform={layer(3)}>
        <rect x="94" y="98" width="92" height="92" rx="10" className={styles.shadowFill} />
        <rect x="94" y="94" width="92" height="92" rx="10" className={styles.creamFill} />
        <g className={styles.accentStroke} strokeWidth="1.6" fill="none" opacity="0.85" strokeLinecap="round">
          <path d="M105 117 V105 H117" />
          <path d="M163 105 H175 V117" />
          <path d="M175 163 V175 H163" />
          <path d="M117 175 H105 V163" />
        </g>
        <circle
          data-pulse=""
          cx="140"
          cy="140"
          r={pose.pulseR.toFixed(1)}
          fill="none"
          className={styles.accentStroke}
          strokeWidth="1.2"
          opacity={pose.pulseOpacity.toFixed(2)}
        />
        <circle
          cx="140"
          cy="140"
          r="8"
          className={`${styles.creamFill} ${styles.accentStroke}`}
          strokeWidth="1.8"
        />
        <circle cx="140" cy="140" r="2.8" className={styles.accentFill} />
      </g>
      <line
        data-hover-detail=""
        x1="46"
        y1="46"
        x2="194"
        y2="194"
        className={styles.accentStroke}
        strokeWidth="1"
        strokeDasharray={DOT_DASH}
        strokeLinecap="round"
        opacity="0"
      />
    </g>
  );
}

function TunnelIcon() {
  const pose = tunnelPose(STATIC_T * FEEL.speed);
  const fills = [
    styles.vellum14,
    styles.vellum22,
    styles.vellum32,
    styles.stoneFill,
    styles.graphiteFill,
    styles.inkFill,
  ];
  return (
    <g data-bloom="" transform={bloomTransform(1)}>
      <g data-assemble="guide" fill="none" strokeWidth="1" strokeLinecap="round">
        <BrokenFrame x={34} y={34} size={172} />
        <line x1="42" y1="42" x2="108" y2="108" className={styles.guideStroke} strokeDasharray={GUIDE_DASH} opacity="0.55" />
        <line x1="132" y1="132" x2="198" y2="198" className={styles.guideStroke} strokeDasharray={GUIDE_DASH} opacity="0.55" />
        <line x1="198" y1="42" x2="132" y2="108" className={styles.guideStroke} strokeDasharray={GUIDE_DASH} opacity="0.55" />
        <line x1="108" y1="132" x2="42" y2="198" className={styles.guideStroke} strokeDasharray={GUIDE_DASH} opacity="0.55" />
        <line x1="120" y1="24" x2="120" y2="36" className={styles.stoneStroke} strokeWidth="1.2" />
        <line x1="120" y1="204" x2="120" y2="216" className={styles.stoneStroke} strokeWidth="1.2" />
        <line x1="24" y1="120" x2="36" y2="120" className={styles.stoneStroke} strokeWidth="1.2" />
        <line x1="204" y1="120" x2="216" y2="120" className={styles.stoneStroke} strokeWidth="1.2" />
      </g>
      {pose.discs.map((disc, i) => (
        <circle
          key={i}
          data-assemble={i === 5 ? "focal" : "part"}
          data-order={i === 5 ? undefined : TUNNEL_DISC_ORDER.indexOf(i)}
          data-disc=""
          cx={disc.cx.toFixed(2)}
          cy={disc.cy.toFixed(2)}
          r={[84, 70, 56, 42, 29, 17][i]}
          className={fills[i]}
          opacity={i === 5 ? 1 : 0.88}
          data-rest-opacity={i === 5 ? "1" : "0.88"}
        />
      ))}
      <path
        data-assemble="focal"
        data-compass=""
        d="M 120 44 A 76 76 0 0 1 182 76"
        fill="none"
        className={styles.accentStroke}
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.45"
        transform={`rotate(${pose.arcAngle.toFixed(2)} 120 120)`}
      />
      <circle
        data-assemble="focal"
        data-ripple=""
        cx={pose.ripple.cx.toFixed(1)}
        cy={pose.ripple.cy.toFixed(1)}
        r={pose.ripple.r.toFixed(1)}
        fill="none"
        className={styles.accentStroke}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeDasharray={DOT_DASH}
        opacity={pose.ripple.opacity.toFixed(2)}
      />
      <circle
        data-assemble="focal"
        data-core=""
        cx={pose.core.cx.toFixed(2)}
        cy={pose.core.cy.toFixed(2)}
        r="3.4"
        className={styles.creamFill}
      />
      <g data-hover-detail="" opacity="0" fill="none" className={styles.accentStroke} strokeLinecap="round">
        {[
          [-82, -18],
          [18, 78],
          [102, 198],
          [198, 282],
        ].map(([start, end]) => (
          <path
            key={`${start}-${end}`}
            d={arcPath(120, 120, 92, start, end)}
            strokeWidth="1.05"
            strokeDasharray={DOT_DASH}
          />
        ))}
        <line x1="120" y1="22" x2="120" y2="28" strokeWidth="1.1" />
        <line x1="120" y1="212" x2="120" y2="218" strokeWidth="1.1" />
        <line x1="22" y1="120" x2="28" y2="120" strokeWidth="1.1" />
        <line x1="212" y1="120" x2="218" y2="120" strokeWidth="1.1" />
      </g>
    </g>
  );
}

export function CoreCapabilityIcon({ kind, className, still = false }: CoreCapabilityIconProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const reduceMotion = usePrefersReducedMotion() || still;
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg || prefersReduceMotion()) return;
    queryAll(svg, "[data-assemble]").forEach((node) => {
      restOpacity(node);
    });
    setAssembleOpacity(svg, 0);
  }, [kind]);

  useEffect(() => {
    const stage = stageRef.current;
    const svg = svgRef.current;
    if (!stage || !svg) return;

    const hover = createHoverState();
    const staticPose = staticSignalPose();
    const buoys: BuoySim[] = staticPose.buoyYs.map((y) => ({ y, v: 0 }));
    let simTime = STATIC_T;
    let raf = 0;
    let lastTs = 0;
    let visible = false;
    let tabVisible = document.visibilityState !== "hidden";
    let revealed = false;
    let revealMs = 0;
    let revealFallback = 0;

    const paintStatic = () => {
      hover.active = false;
      hover.curX = 0;
      hover.curY = 0;
      hover.pluckEnergy = 0;
      hover.spinVel = 0;
      hover.spinBoost = 0;
      hover.bloomMs = -1;
      hover.detail = 0;
      hover.snap = 0;
      const resetBuoys = staticSignalPose().buoyYs.map((y) => ({ y, v: 0 }));
      paintIcon(kind, svg, STATIC_T * FEEL.speed, hover, resetBuoys, 0, false);
      setAssembleOpacity(svg, 1);
    };

    const stop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      lastTs = 0;
    };

    const beginReveal = () => {
      if (revealed || reduceMotion) return;
      revealed = true;
      revealMs = 0;
      visible = true;
      start();
    };

    const tick = (now: number) => {
      raf = 0;
      if (reduceMotion || !visible || !tabVisible) return;
      const dt = lastTs === 0 ? 1 / 60 : clampDt((now - lastTs) / 1000);
      lastTs = now;
      simTime += dt;
      if (revealed && revealMs < REVEAL_MS) {
        revealMs += dt * 1000;
        paintReveal(svg, revealMs);
      } else if (revealed) {
        setAssembleOpacity(svg, 1);
      }
      paintIcon(kind, svg, simTime * FEEL.speed, hover, buoys, dt, true);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduceMotion || !visible || !tabVisible || raf) return;
      lastTs = 0;
      raf = requestAnimationFrame(tick);
    };

    if (reduceMotion || prefersReduceMotion()) {
      paintStatic();
      return;
    }

    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      hover.active = true;
      hover.bloomMs = 0;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = stage.getBoundingClientRect();
      hover.active = true;
      hover.nx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      hover.ny = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      if (kind === "signal") {
        hover.pluckBar = hover.nx * 16;
        hover.pluckEnergy = 0.85;
      } else if (kind === "pinwheel") {
        hover.spinVel = Math.min(SPIN_MAX, hover.spinVel + SPIN_NUDGE);
      }
    };

    const onPointerLeave = () => {
      hover.active = false;
    };

    const onVisibility = () => {
      tabVisible = document.visibilityState !== "hidden";
      if (tabVisible) start();
      else stop();
    };

    stage.addEventListener("pointerenter", onPointerEnter);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);

    const pauseObserver = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) start();
        else stop();
      },
      { rootMargin: "80px", threshold: 0.05 },
    );
    pauseObserver.observe(stage);

    const revealObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          beginReveal();
          revealObserver.disconnect();
        }
      },
      { threshold: 0.28 },
    );
    revealObserver.observe(stage);

    const rect = stage.getBoundingClientRect();
    const inView = rect.bottom > 0 && rect.top < window.innerHeight;
    if (inView) beginReveal();

    revealFallback = window.setTimeout(() => {
      if (reduceMotion) return;
      const now = stage.getBoundingClientRect();
      const currentlyInView = now.bottom > 0 && now.top < window.innerHeight;
      if (!currentlyInView) return;
      if (!revealed) {
        beginReveal();
        return;
      }
      if (revealMs === 0) {
        visible = true;
        start();
      }
    }, 1600);

    return () => {
      stop();
      window.clearTimeout(revealFallback);
      pauseObserver.disconnect();
      revealObserver.disconnect();
      stage.removeEventListener("pointerenter", onPointerEnter);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [kind, reduceMotion]);

  return (
    <div
      ref={stageRef}
      className={`${styles.stage}${className ? ` ${className}` : ""}`}
      data-capability-icon={kind}
    >
      <svg
        ref={svgRef}
        className={styles.svg}
        viewBox="0 0 240 240"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        {kind === "signal" ? <SignalIcon uid={uid} /> : null}
        {kind === "pinwheel" ? <PinwheelIcon /> : null}
        {kind === "planes" ? <PlanesIcon /> : null}
        {kind === "tunnel" ? <TunnelIcon /> : null}
      </svg>
    </div>
  );
}
