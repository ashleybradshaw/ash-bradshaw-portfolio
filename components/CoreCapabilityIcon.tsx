"use client";

import { useEffect, useId, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import {
  BUOY_BARS,
  FEEL,
  SIGNAL_BAR_COUNT,
  SIGNAL_START_X,
  SIGNAL_STEP,
  STATIC_T,
  clampDt,
  dampPerFrame,
  lerpPerFrame,
  pinwheelPose,
  planesPose,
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
};

type BuoySim = { y: number; v: number };

const SPIN_MAX = 1.35;
const SPIN_NUDGE = 0.22;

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

  const trace = signalTrace(
    ts,
    buoys.map((buoy) => buoy.y),
  );
  setAttr(query(svg, "[data-trace]"), "d", trace.d);
  setAttr(query(svg, "[data-trace]"), "opacity", trace.opacity.toFixed(2));
}

function paintPinwheel(svg: SVGSVGElement, ts: number, hover: HoverState, dt: number, simulate: boolean) {
  if (simulate) {
    hover.spinBoost += hover.spinVel * dt * 60;
    hover.spinVel = dampPerFrame(hover.spinVel, 0.96, dt);
    if (Math.abs(hover.spinVel) < 0.002) hover.spinVel = 0;
  }
  const pose = pinwheelPose(ts, hover.spinBoost);
  setAttr(query(svg, "[data-wheel]"), "transform", pose.wheel);
  setAttr(query(svg, "[data-shadow-wheel]"), "transform", pose.shadow);
  setAttr(query(svg, "[data-brackets]"), "transform", pose.brackets);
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
    setAttr(
      layers[index] ?? null,
      "transform",
      `translate(${layer.dx.toFixed(2)}, ${layer.dy.toFixed(2)})`,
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
  const discs = queryAll(svg, "[data-disc]");
  pose.discs.forEach((disc, index) => {
    setAttr(discs[index] ?? null, "cx", disc.cx.toFixed(2));
    setAttr(discs[index] ?? null, "cy", disc.cy.toFixed(2));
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
  if (kind === "signal") paintSignal(svg, ts, hover, buoys, dt, simulate);
  else if (kind === "pinwheel") paintPinwheel(svg, ts, hover, dt, simulate);
  else if (kind === "planes") paintPlanes(svg, ts, hover, dt, simulate);
  else paintTunnel(svg, ts, hover, dt, simulate);
}

function SignalIcon({ uid }: { uid: string }) {
  const pose = staticSignalPose();
  return (
    <>
      <defs>
        <linearGradient id={`cloudRib${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" className={styles.ribStart} />
          <stop offset="50%" className={styles.ribMid} />
          <stop offset="100%" className={styles.ribEnd} />
        </linearGradient>
      </defs>
      <g className={styles.guideStroke} strokeWidth="1" fill="none">
        <line x1="24" y1="120" x2="216" y2="120" strokeDasharray="3 4" />
        {Array.from({ length: SIGNAL_BAR_COUNT }, (_, i) => {
          const x = SIGNAL_START_X + i * SIGNAL_STEP;
          return (
            <g key={x}>
              <line x1={x} y1="38" x2={x} y2="202" opacity="0.65" />
              <line x1={x - 2} y1="38" x2={x + 2} y2="38" opacity="0.8" />
              <line x1={x - 2} y1="202" x2={x + 2} y2="202" opacity="0.8" />
            </g>
          );
        })}
      </g>
      <path
        data-ribbon=""
        d={pose.ribbon}
        fill={`url(#cloudRib${uid})`}
        className={styles.guideStrongStroke}
        strokeOpacity="0.28"
        strokeWidth="0.8"
      />
      <path
        data-trace=""
        d={pose.trace.d}
        fill="none"
        className={styles.accentStroke}
        strokeWidth="1.2"
        strokeDasharray="2.5 3.5"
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
            <line
              key={x}
              data-bar=""
              x1={x}
              x2={x}
              y1={bar.y1.toFixed(2)}
              y2={bar.y2.toFixed(2)}
              className={strokeClass}
              strokeWidth={distFromPeak < 1.8 ? 3.4 : 2.8}
              strokeLinecap="round"
            />
          );
        })}
      </g>
      {BUOY_BARS.map((buoy, index) => {
        const x = SIGNAL_START_X + buoy.idx * SIGNAL_STEP;
        return (
          <g
            key={buoy.idx}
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
    </>
  );
}

function PinwheelIcon() {
  const pose = pinwheelPose(STATIC_T * FEEL.speed);
  return (
    <>
      <g fill="none" strokeWidth="1">
        <rect
          x="40"
          y="40"
          width="160"
          height="160"
          className={styles.guideStroke}
          strokeDasharray="3 4"
        />
        <line
          x1="40"
          y1="40"
          x2="200"
          y2="200"
          className={styles.guideStroke}
          strokeDasharray="3 4"
          opacity="0.6"
        />
        <line
          x1="200"
          y1="40"
          x2="40"
          y2="200"
          className={styles.guideStroke}
          strokeDasharray="3 4"
          opacity="0.6"
        />
        <circle
          cx="120"
          cy="120"
          r="80"
          className={styles.guideStrongStroke}
          strokeDasharray="4 4"
        />
        <line x1="120" y1="30" x2="120" y2="44" className={styles.stoneStroke} strokeWidth="1.3" />
        <line x1="120" y1="196" x2="120" y2="210" className={styles.stoneStroke} strokeWidth="1.3" />
        <line x1="30" y1="120" x2="44" y2="120" className={styles.stoneStroke} strokeWidth="1.3" />
        <line x1="196" y1="120" x2="210" y2="120" className={styles.stoneStroke} strokeWidth="1.3" />
      </g>
      <g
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
            points="117.6,108 122.4,108 125.5,42 114.5,42"
            className={i % 2 === 0 ? styles.inkFill : styles.stoneFill}
            transform={`rotate(${i * 45} 120 120)`}
          />
        ))}
      </g>
      <g>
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
      <circle cx="120" cy="123.5" r="11.2" className={styles.shadowFill} />
      <circle
        cx="120"
        cy="120"
        r="10.5"
        className={`${styles.creamFill} ${styles.accentStroke}`}
        strokeWidth="2.2"
      />
      <circle cx="120" cy="120" r="3.2" className={styles.inkFill} />
    </>
  );
}

function PlanesIcon() {
  const pose = planesPose(STATIC_T * FEEL.speed);
  const layer = (index: number) =>
    `translate(${pose.layers[index].dx.toFixed(2)}, ${pose.layers[index].dy.toFixed(2)})`;
  return (
    <>
      <g className={styles.guideStroke} strokeWidth="1" fill="none">
        <rect x="34" y="34" width="172" height="172" strokeDasharray="3 4" />
        <line x1="34" y1="34" x2="206" y2="206" strokeDasharray="3 4" opacity="0.65" />
      </g>
      <g data-plane="" transform={layer(0)}>
        <rect
          x="52"
          y="52"
          width="92"
          height="92"
          rx="10"
          fill="none"
          className={styles.guideStrongStroke}
          strokeWidth="1.4"
          strokeDasharray="4 3"
        />
        <line x1="52" y1="98" x2="46" y2="98" className={styles.guideStrongStroke} strokeWidth="1.2" />
        <line x1="98" y1="52" x2="98" y2="46" className={styles.guideStrongStroke} strokeWidth="1.2" />
      </g>
      <g data-plane="" transform={layer(1)}>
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
      <g data-plane="" transform={layer(2)}>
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
          opacity="0.6"
        />
      </g>
      <g data-plane="" transform={layer(3)}>
        <rect x="94" y="98" width="92" height="92" rx="10" className={styles.shadowFill} />
        <rect x="94" y="94" width="92" height="92" rx="10" className={styles.creamFill} />
        <g className={styles.accentStroke} strokeWidth="1.6" fill="none" opacity="0.85">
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
    </>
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
    <>
      <g fill="none" strokeWidth="1">
        <rect
          x="34"
          y="34"
          width="172"
          height="172"
          className={styles.guideStroke}
          strokeDasharray="3 4"
        />
        <line
          x1="34"
          y1="34"
          x2="206"
          y2="206"
          className={styles.guideStroke}
          strokeDasharray="3 4"
          opacity="0.55"
        />
        <line
          x1="206"
          y1="34"
          x2="34"
          y2="206"
          className={styles.guideStroke}
          strokeDasharray="3 4"
          opacity="0.55"
        />
        <line x1="120" y1="24" x2="120" y2="36" className={styles.stoneStroke} strokeWidth="1.2" />
        <line x1="120" y1="204" x2="120" y2="216" className={styles.stoneStroke} strokeWidth="1.2" />
        <line x1="24" y1="120" x2="36" y2="120" className={styles.stoneStroke} strokeWidth="1.2" />
        <line x1="204" y1="120" x2="216" y2="120" className={styles.stoneStroke} strokeWidth="1.2" />
      </g>
      {pose.discs.map((disc, i) => (
        <circle
          key={i}
          data-disc=""
          cx={disc.cx.toFixed(2)}
          cy={disc.cy.toFixed(2)}
          r={[84, 70, 56, 42, 29, 17][i]}
          className={fills[i]}
          opacity={i === 5 ? 1 : 0.88}
        />
      ))}
      <path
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
        data-ripple=""
        cx={pose.ripple.cx.toFixed(1)}
        cy={pose.ripple.cy.toFixed(1)}
        r={pose.ripple.r.toFixed(1)}
        fill="none"
        className={styles.accentStroke}
        strokeWidth="1.2"
        opacity={pose.ripple.opacity.toFixed(2)}
      />
      <circle
        data-core=""
        cx={pose.core.cx.toFixed(2)}
        cy={pose.core.cy.toFixed(2)}
        r="3.4"
        className={styles.creamFill}
      />
    </>
  );
}

export function CoreCapabilityIcon({ kind, className }: CoreCapabilityIconProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const reduceMotion = usePrefersReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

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

    const paintStatic = () => {
      hover.active = false;
      hover.curX = 0;
      hover.curY = 0;
      hover.pluckEnergy = 0;
      hover.spinVel = 0;
      hover.spinBoost = 0;
      const resetBuoys = staticSignalPose().buoyYs.map((y) => ({ y, v: 0 }));
      paintIcon(kind, svg, STATIC_T * FEEL.speed, hover, resetBuoys, 0, false);
    };

    const stop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      lastTs = 0;
    };

    const tick = (now: number) => {
      raf = 0;
      if (reduceMotion || !visible || !tabVisible) return;
      const dt = lastTs === 0 ? 1 / 60 : clampDt((now - lastTs) / 1000);
      lastTs = now;
      simTime += dt;
      paintIcon(kind, svg, simTime * FEEL.speed, hover, buoys, dt, true);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduceMotion || !visible || !tabVisible || raf) return;
      lastTs = 0;
      raf = requestAnimationFrame(tick);
    };

    if (reduceMotion) {
      paintStatic();
      return;
    }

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

    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) start();
        else stop();
      },
      { rootMargin: "80px", threshold: 0.05 },
    );
    observer.observe(stage);

    return () => {
      stop();
      observer.disconnect();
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
