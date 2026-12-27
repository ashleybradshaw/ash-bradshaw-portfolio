/** Shared pose math for the Core Capabilities motion icons. */

export const STATIC_T = 2.35;
export const FEEL = { speed: 1, amp: 1, spring: 0.16 } as const;
export const SIGNAL_START_X = 32;
export const SIGNAL_STEP = 11;
export const SIGNAL_BAR_COUNT = 17;
export const BUOY_BARS = [
  { idx: 4, solid: false },
  { idx: 6, solid: true },
  { idx: 11, solid: true },
  { idx: 13, solid: false },
] as const;

export type CoreCapabilityIconKind = "signal" | "pinwheel" | "planes" | "tunnel";

export const CORE_CAPABILITY_ICON_KINDS: readonly CoreCapabilityIconKind[] = [
  "signal",
  "pinwheel",
  "planes",
  "tunnel",
];

export function clampDt(dt: number) {
  if (!Number.isFinite(dt) || dt <= 0) return 0;
  return Math.min(0.05, dt);
}

export function dampPerFrame(value: number, factor: number, dt: number) {
  return value * factor ** (dt * 60);
}

export function lerpPerFrame(
  current: number,
  target: number,
  amount: number,
  dt: number,
) {
  const alpha = 1 - (1 - amount) ** (dt * 60);
  return current + (target - current) * alpha;
}

export function stepSpring(
  y: number,
  v: number,
  target: number,
  spring: number,
  dt: number,
) {
  const frames = dt * 60;
  const force = (target - y) * spring;
  const nextV = (v + force * frames) * 0.78 ** frames;
  return { y: y + nextV * frames, v: nextV };
}

export function signalBarHalfHeight(index: number, ts: number, pluck = 0) {
  const e1 = Math.exp(-(((index - 4.5) / 2.9) ** 2));
  const e2 = Math.exp(-(((index - 12.5) / 2.9) ** 2));
  const env = Math.max(e1, e2);
  const wave =
    0.68 +
    0.24 * Math.sin(ts * 2.1 + index * 0.55) +
    0.14 * Math.cos(ts * 1.35 - index * 0.35);
  return Math.max(5, (14 + env * 58) * wave * FEEL.amp + pluck);
}

export function signalBarTops(ts: number) {
  return Array.from({ length: SIGNAL_BAR_COUNT }, (_, index) => {
    return 120 - signalBarHalfHeight(index, ts);
  });
}

export function signalRibbonPath(ts: number) {
  const top: string[] = [];
  const bot: string[] = [];
  for (let i = 0; i < SIGNAL_BAR_COUNT; i++) {
    const x = SIGNAL_START_X + i * SIGNAL_STEP;
    const halfH = signalBarHalfHeight(i, ts);
    top.push(`${i === 0 ? "M" : "L"} ${x} ${(120 - halfH * 1.18).toFixed(1)}`);
    bot.unshift(`L ${x} ${(120 + halfH * 1.18).toFixed(1)}`);
  }
  return `${top.join(" ")} ${bot.join(" ")} Z`;
}

export function signalTrace(ts: number, buoyYs: number[]) {
  const x1 = SIGNAL_START_X + BUOY_BARS[0].idx * SIGNAL_STEP;
  const y1 = buoyYs[0];
  const x2 = SIGNAL_START_X + BUOY_BARS[3].idx * SIGNAL_STEP;
  const y2 = buoyYs[3];
  const midX = (x1 + x2) / 2;
  const midY = Math.min(y1, y2) - 26;
  return {
    d: `M ${x1} ${y1.toFixed(1)} Q ${midX} ${midY.toFixed(1)} ${x2} ${y2.toFixed(1)}`,
    opacity: 0.22 + 0.25 * (0.5 + 0.5 * Math.sin(ts * 1.4)),
  };
}

export function pinwheelPose(ts: number, spinBoost = 0) {
  const angle = (ts * 16 + Math.sin(ts * 1.4) * 14 * FEEL.amp + spinBoost) % 360;
  const breathe = 1 + 0.045 * FEEL.amp * Math.sin(ts * 2.0);
  const shadowAngle = (-ts * 7.5 + spinBoost * 0.35) % 360;
  const shadowScale = 1.07 + 0.03 * Math.cos(ts * 1.5);
  const bracketScale = 1 + 0.028 * FEEL.amp * Math.sin(ts * 1.8);
  const satellites = [
    { a: ts * 0.55, r: 3 },
    { a: -ts * 0.38 + 1.8, r: 3.5 },
    { a: ts * 0.28 + 3.9, r: 2.3 },
  ].map((sat) => ({
    cx: 120 + 80 * Math.cos(sat.a),
    cy: 120 + 80 * Math.sin(sat.a),
    r: sat.r,
  }));

  return {
    wheel: `translate(120 120) rotate(${angle.toFixed(2)}) scale(${breathe.toFixed(3)}) translate(-120 -120)`,
    shadow: `translate(120 123) rotate(${shadowAngle.toFixed(2)}) scale(${shadowScale.toFixed(3)}) translate(-120 -120)`,
    brackets: `translate(120 120) scale(${bracketScale.toFixed(3)}) translate(-120 -120)`,
    satellites,
  };
}

export function planesPose(ts: number, hoverX = 0, hoverY = 0) {
  const cycle = (ts * 0.55) % (Math.PI * 2);
  const snap = Math.max(0, Math.min(1, 0.55 + 0.55 * Math.sin(cycle)));
  const spread = 0.25 + 0.75 * snap * FEEL.amp;
  const factors = [-1.4, -0.45, 0.45, 1.35];
  const layers = factors.map((factor) => ({
    dx: factor * (spread - 0.85) * 9 + hoverX * factor * 0.65,
    dy: factor * (spread - 0.85) * 9 + hoverY * factor * 0.65,
  }));
  const pulse = (ts * 0.65) % 1;
  return {
    layers,
    pulseR: 8 + pulse * 18,
    pulseOpacity: (1 - pulse) * 0.65,
  };
}

export function tunnelPose(ts: number, hoverX = 0, hoverY = 0) {
  const discs = [84, 70, 56, 42, 29, 17].map((_, i) => {
    const depth = i / 5;
    const orbit = depth * 15 * FEEL.amp;
    const ox =
      Math.sin(ts * 1.15 - i * 0.35) * orbit + hoverX * depth * 0.9;
    const oy =
      Math.cos(ts * 0.92 - i * 0.32) * orbit * 0.9 + hoverY * depth * 0.9;
    return { cx: 120 + ox, cy: 120 + oy };
  });
  const core = discs[5];
  const rip = (ts * 0.52) % 1;
  return {
    discs,
    core,
    arcAngle: (ts * 14) % 360,
    ripple: {
      cx: 120 + (core.cx - 120) * rip,
      cy: 120 + (core.cy - 120) * rip,
      r: 76 * (1 - rip) + 6 * rip,
      opacity: Math.sin(rip * Math.PI) * 0.45,
    },
  };
}

export function staticSignalPose(t = STATIC_T) {
  const ts = t * FEEL.speed;
  const tops = signalBarTops(ts);
  const buoyYs = BUOY_BARS.map((buoy) => tops[buoy.idx]);
  return {
    ts,
    tops,
    bars: tops.map((y1) => ({ y1, y2: 240 - y1 })),
    ribbon: signalRibbonPath(ts),
    buoyYs,
    trace: signalTrace(ts, buoyYs),
  };
}

export const REVEAL_MS = 750;
export const BLOOM_IN_MS = 128;
export const BLOOM_OUT_MS = 280;
export const BLOOM_SCALE = 0.93;

/** Deterministic scramble so SSR and hydration share the same assembly order. */
export const SIGNAL_BAR_ORDER = [8, 3, 12, 1, 15, 6, 10, 0, 16, 4, 13, 2, 9, 7, 14, 5, 11];
export const PINWHEEL_SPOKE_ORDER = [2, 5, 0, 7, 3, 1, 6, 4];
export const PLANE_ORDER = [2, 0, 3, 1];
export const TUNNEL_DISC_ORDER = [3, 0, 5, 2, 4, 1];

export function cubicOut(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return 1 - (1 - x) ** 3;
}

export function revealAmount(elapsedMs: number, delayMs: number, durationMs: number) {
  if (elapsedMs <= delayMs) return 0;
  return cubicOut((elapsedMs - delayMs) / durationMs);
}

export function bloomScale(elapsedMs: number) {
  if (elapsedMs < 0) return 1;
  if (elapsedMs <= BLOOM_IN_MS) {
    const t = elapsedMs / BLOOM_IN_MS;
    return 1 - (1 - BLOOM_SCALE) * t * t;
  }
  const t = Math.min(1, (elapsedMs - BLOOM_IN_MS) / BLOOM_OUT_MS);
  return BLOOM_SCALE + (1 - BLOOM_SCALE) * cubicOut(t);
}

export function bloomTransform(scale: number) {
  return `translate(120 120) scale(${scale.toFixed(3)}) translate(-120 -120)`;
}

export function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

export function arcPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
) {
  const start = polar(cx, cy, r, startDeg);
  const end = polar(cx, cy, r, endDeg);
  const delta = ((endDeg - startDeg) % 360 + 360) % 360;
  const large = delta > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}
