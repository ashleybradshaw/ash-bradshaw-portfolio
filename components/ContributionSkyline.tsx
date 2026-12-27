"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { ContributionDay } from "@/lib/githubContributions";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { focusRingCream } from "@/components/field-notes/FieldNoteShared";

/**
 * GitHub contribution skyline for the Activity card.
 *
 * A 2D heat map that morphs into a 3D isometric skyline, drawn with Canvas 2D.
 * Built on the approach of the MIT licensed "Contribution Skyline" by
 * Kedhareswer Naidu (21st.dev): prop driven data, an animation loop that only
 * runs while something is moving, a rise that starts when the stage scrolls
 * into view, polygon hit testing, keyboard walking and touch safe scrolling.
 * Dressed in the site's cream card and Spray colours.
 */

type View = "2d" | "3d";
type RGB = [number, number, number];

const DAY_MS = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const BASE_YAW = Math.PI / 4;
const BASE_ELEV = (34 * Math.PI) / 180;
const YAW_RANGE: [number, number] = [(8 * Math.PI) / 180, (82 * Math.PI) / 180];
const ELEV_RANGE: [number, number] = [(18 * Math.PI) / 180, (62 * Math.PI) / 180];

const RISE_MS = 1100;
const MORPH_MS = 800;
const DEPTH_MIN = 0.35;
/** Freehand orbit: radians per pixel dragged. */
const DRAG_YAW = 0.0045;
const DRAG_PITCH = 0.0035;
/** Breathing room inside the stage border in 2D, desktop and narrow stages. */
const PAD_2D = 20;
const PAD_2D_NARROW = 10;
/** Top room in 2D above the grid: month label height, label gap, and the outer pad. */
const TOP_2D = 38;
const TOP_2D_NARROW = 29;
/** Gap in px from the month label baseline to the top row, and from weekday labels to the first column. */
const LABEL_GAP_2D = 9;
const WEEKDAY_GAP_2D = 7;
const DEPTH_MAX = 1.6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function utc(date: string) {
  return new Date(date + "T00:00:00Z");
}

function tooltipDate(date: string) {
  const d = utc(date);
  return WEEKDAYS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear();
}

function longDate(date: string) {
  const d = utc(date);
  return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear();
}

function contributionWord(n: number) {
  return n === 1 ? "contribution" : "contributions";
}

type Cell = {
  date: string;
  count: number;
  level: number;
  week: number;
  day: number;
  real: boolean;
};

/** Places days on a Sunday start grid, padding the first and last weeks. */
function buildCells(days: readonly ContributionDay[]) {
  const cells: Cell[] = [];
  if (days.length === 0) return { cells, weeks: 0, max: 0 };
  const first = utc(days[0].date);
  const lead = first.getUTCDay();
  for (let i = lead; i > 0; i--) {
    const d = new Date(first.getTime() - i * DAY_MS).toISOString().slice(0, 10);
    cells.push({ date: d, count: 0, level: 0, week: 0, day: lead - i, real: false });
  }
  for (const day of days) {
    const index = cells.length;
    cells.push({
      date: day.date,
      count: day.count,
      level: clamp(day.level, 0, 4),
      week: Math.floor(index / 7),
      day: index % 7,
      real: true,
    });
  }
  const lastDay = cells[cells.length - 1].day;
  for (let d = lastDay + 1; d < 7; d++) {
    cells.push({ date: "", count: 0, level: 0, week: Math.floor(cells.length / 7), day: d, real: false });
  }
  let max = 0;
  for (const c of cells) if (c.real && c.count > max) max = c.count;
  return { cells, weeks: Math.ceil(cells.length / 7), max };
}

function barHeight(count: number, max: number, depth: number) {
  if (count <= 0 || max <= 0) return 0.1;
  return (0.35 + Math.pow(count / max, 0.8) * 3.4) * depth;
}

/* Colour helpers ------------------------------------------------------- */

let probe: CanvasRenderingContext2D | null = null;

/** Resolves any CSS colour (hex, rgb, color-mix) to RGB through a 1px canvas. */
function toRGB(value: string, fallback: RGB): RGB {
  if (!probe) {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    probe = c.getContext("2d", { willReadFrequently: true });
  }
  if (!probe || !value) return fallback;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "rgba(0,0,0,0)";
  probe.fillStyle = value;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return d[3] < 8 ? fallback : [d[0], d[1], d[2]];
}

function luminance([r, g, b]: RGB) {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow(s + 0.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(a: RGB, b: RGB) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const mix = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (c: RGB, alpha = 1) =>
  "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + alpha.toFixed(3) + ")";

type Palette = {
  empty: RGB;
  levels: RGB[];
  label: RGB;
  ink: RGB;
  key: string;
};

/**
 * Reads the card colours. Level 0 is a quiet cream cell. Levels 1 to 4 step
 * toward the Spray colour tuned for cream. If that colour is too light to
 * separate from the empty cell, the ramp falls back to the dark ink.
 */
function readPalette(el: HTMLElement): Palette {
  const root = getComputedStyle(document.documentElement);
  const own = getComputedStyle(el);
  const cream1 = toRGB(root.getPropertyValue("--color-cream-1").trim(), [255, 249, 230]);
  const cream3 = toRGB(root.getPropertyValue("--color-cream-3").trim(), [225, 219, 200]);
  const ink = toRGB(root.getPropertyValue("--color-text-dark").trim(), [23, 21, 18]);
  const label = toRGB(root.getPropertyValue("--color-taupe-ink").trim(), [110, 104, 85]);
  let accent = toRGB(root.getPropertyValue("--hero-on-cream").trim(), ink);
  const empty = mix(cream3, cream1, 0.3);
  if (contrast(accent, empty) < 2.4) accent = ink;
  const panel = toRGB(own.backgroundColor, cream1);
  const levels = [empty, mix(empty, accent, 0.36), mix(empty, accent, 0.58), mix(empty, accent, 0.8), accent];
  return { empty, levels, label, ink, key: css(accent) + css(panel) };
}

/* Geometry ------------------------------------------------------------- */

type Cam = { cs: number; sn: number; se: number; ce: number };

function camera(m: number, yawOff: number, elevOff: number): Cam {
  const yaw = clamp(lerp(0, BASE_YAW + yawOff, m), 0, YAW_RANGE[1]);
  const elev = lerp(Math.PI / 2, clamp(BASE_ELEV + elevOff, ELEV_RANGE[0], ELEV_RANGE[1]), m);
  return { cs: Math.cos(yaw), sn: Math.sin(yaw), se: Math.sin(elev), ce: Math.cos(elev) };
}

function project(cam: Cam, x: number, z: number, y: number): [number, number] {
  return [x * cam.cs - z * cam.sn, (x * cam.sn + z * cam.cs) * cam.se - y * cam.ce];
}

function inQuad(p: Float32Array, o: number, px: number, py: number) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const ax = p[o + i * 2];
    const ay = p[o + i * 2 + 1];
    const bx = p[o + ((i + 1) % 4) * 2];
    const by = p[o + ((i + 1) % 4) * 2 + 1];
    const cross = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    if (Math.abs(cross) < 1e-9) continue;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return sign !== 0;
}

function quadPath(ctx: CanvasRenderingContext2D, p: Float32Array, o: number, r: number) {
  ctx.beginPath();
  if (r < 0.3) {
    ctx.moveTo(p[o], p[o + 1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(p[o + i * 2], p[o + i * 2 + 1]);
  } else {
    ctx.moveTo((p[o + 6] + p[o]) / 2, (p[o + 7] + p[o + 1]) / 2);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      ctx.arcTo(p[o + i * 2], p[o + i * 2 + 1], p[o + j * 2], p[o + j * 2 + 1], r);
    }
  }
  ctx.closePath();
}

/* Component ------------------------------------------------------------ */

export type SkylineStats = {
  longestStreak: number;
  currentStreak: number;
  busiest: { count: number; label: string } | null;
  activeDays: number;
};

type Props = {
  days: readonly ContributionDay[];
  total: number;
  idPrefix: string;
  stats: SkylineStats;
  githubHref: string;
};

const chipLabelClass =
  "font-sans text-[11px] max-lg:text-[12px] font-normal uppercase leading-4 tracking-[0.04em] text-taupe-ink";
const metaClass =
  "font-sans text-[12px] font-normal leading-4 tracking-[0.02em] text-taupe-ink";
const githubLinkClass =
  "inline-flex min-h-11 w-fit shrink-0 items-center whitespace-nowrap rounded-[4px] font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.04em] text-taupe-ink underline decoration-1 underline-offset-4 transition-colors duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-text-dark " +
  focusRingCream;

const toolGroup =
  "relative inline-flex items-center rounded-[4px] border border-cream-3 bg-cream-2 p-0.5";
const toolButton =
  "relative inline-flex h-7 min-w-8 cursor-pointer items-center justify-center rounded-[4px] px-2 font-sans text-[11px] max-lg:text-[12px] font-bold uppercase leading-4 tracking-[0.04em] transition-colors duration-[400ms] " +
  "before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-[''] " +
  "disabled:cursor-default disabled:opacity-40 " +
  focusRingCream;

function dayWord(n: number) {
  return n === 1 ? "day" : "days";
}

export function ContributionSkyline({ days, total, idPrefix, stats, githubHref }: Props) {
  const reduceMotion = usePrefersReducedMotion();
  const reactId = useId();

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  // Server and first client render stay on 2D so hydration matches. After
  // mount, 768px and up switch to 3D unless the visitor chose a view.
  const [view, setView] = useState<View>("2d");
  const [depth, setDepth] = useState(1);
  const [announce, setAnnounce] = useState("");
  const [ready, setReady] = useState(false);
  const userChoseView = useRef(false);

  const model = useRef(buildCells(days));

  // Engine state lives in refs so animation never triggers React renders.
  const engine = useRef<null | {
    setView: (v: View) => void;
    reset: () => void;
    setDepth: (d: number) => void;
    select: (i: number, pin: boolean) => void;
    setReduce: (r: boolean) => void;
  }>(null);

  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => {
      if (userChoseView.current) return;
      const next: View = mq.matches ? "3d" : "2d";
      setView(next);
      engine.current?.setView(next);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const describe = useCallback((i: number) => {
    const c = model.current.cells[i];
    if (!c || !c.real) return "";
    return (c.count ? c.count + " " + contributionWord(c.count) : "No contributions") + " on " + tooltipDate(c.date);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const tip = tipRef.current;
    if (!stage || !canvas || !tip) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { cells, weeks, max } = model.current;
    const n = cells.length;
    if (n === 0) return;

    let reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let dpr = 1;
    let narrow = false;
    let labelW = 0;
    let height2d = 0;
    let height3d = 0;
    let lastCssHeight = -1;

    // Animated values.
    let target = window.matchMedia("(min-width: 768px)").matches ? 1 : 0;
    let morph = 0;
    let entered = false;
    let riseStart = -1;
    let rise = 0;
    let yawTarget = 0;
    let elevTarget = 0;
    let yaw = 0;
    let elev = 0;
    let depthTarget = 1;
    let depthNow = 1;
    let visible = true;

    const heights = new Float32Array(n);
    const lift = new Float32Array(n);
    const polys = new Float32Array(n * 24);
    const faces = new Uint8Array(n);
    const order = Array.from({ length: n }, (_, i) => i);

    let hover = -1;
    let pinned = -1;
    let keyFocus = -1;
    let shown = -1;

    let palette = readPalette(stage);
    let paletteTarget = palette;
    let paletteFrom: RGB[] = [];
    let paletteMix = 1;

    const fontFamily = getComputedStyle(stage).fontFamily || "sans-serif";

    const months: { week: number; label: string }[] = [];
    let lastMonth = -1;
    for (let w = 0; w < weeks; w++) {
      const c = cells[w * 7];
      const firstReal = cells.slice(w * 7, w * 7 + 7).find((x) => x.real);
      const ref = firstReal ?? c;
      if (!ref || !ref.date) continue;
      const m = utc(ref.date).getUTCMonth();
      if (m !== lastMonth) {
        months.push({ week: w, label: MONTHS[m] });
        lastMonth = m;
      }
    }
    if (months.length > 1 && months[1].week - months[0].week < 3) months.shift();

    let raf = 0;
    let lastTime = 0;

    const activeIndex = () => (pinned >= 0 ? pinned : hover >= 0 ? hover : keyFocus);

    /* Layout: measure stage width and pick heights for 2D and 3D. */
    const extent = (cam: Cam, m: number, useRise: boolean) => {
      const size = lerp(0.8, 0.9, m);
      const inset = (1 - size) / 2;
      let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
      const add = (x: number, z: number, y: number) => {
        const [px, py] = project(cam, x, z, y);
        if (px < minx) minx = px;
        if (px > maxx) maxx = px;
        if (py < miny) miny = py;
        if (py > maxy) maxy = py;
      };
      for (let i = 0; i < n; i++) {
        const x0 = cells[i].week + inset;
        const z0 = cells[i].day + inset;
        const h = useRise ? heights[i] : barHeight(cells[i].count, max, DEPTH_MAX * 0.75);
        add(x0, z0, h);
        add(x0 + size, z0, h);
        add(x0, z0 + size, h);
        add(x0 + size, z0 + size, 0);
        add(x0, z0 + size, 0);
        add(x0 + size, z0, 0);
      }
      // Room in front for 3D month labels.
      add(0, 7 + 1.9 * m, 0);
      add(weeks, 7 + 1.9 * m, 0);
      add(weeks + 0.6, 7, 0);
      return { minx, maxx, miny, maxy };
    };

    const layout = () => {
      const w = Math.round(stage.clientWidth);
      if (!w) return;
      width = w;
      narrow = w < 520;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.font = "500 10px " + fontFamily;
      labelW = narrow ? 0 : 30;

      const padX = narrow ? 6 : 10;
      const pad2 = narrow ? PAD_2D_NARROW : PAD_2D;
      const e2 = extent(camera(0, 0, 0), 0, false);
      // Top room holds the month labels above the grid, bottom room matches it.
      const top2 = narrow ? TOP_2D_NARROW : TOP_2D;
      // Size cells to the width inside the pads, and let the stage grow if the height would pinch them.
      const spanX2 = e2.maxx - e2.minx - 0.7;
      const cellW = (width - pad2 * 2 - labelW) / spanX2;
      const gridH2 = (e2.maxy - e2.miny) * cellW;
      height2d = Math.round(gridH2 + top2 + pad2);

      const e3 = extent(camera(1, 0, 0), 1, false);
      const avail3 = width - padX * 2;
      const natural = ((e3.maxy - e3.miny) / (e3.maxx - e3.minx)) * avail3;
      const cap = narrow ? width * 1.05 : Math.min(width * 0.5, 470);
      height3d = Math.round(clamp(natural + 36, Math.min(natural + 36, narrow ? 260 : 330), cap + 36));

      canvas.width = Math.round(width * dpr);
      canvas.style.width = width + "px";
      lastCssHeight = -1;
      kick();
    };

    const draw = () => {
      if (!width) return;
      const m = easeInOut(morph);
      const cam = camera(m, yaw, elev);
      const cssHeight = lerp(height2d, height3d, m);
      if (Math.abs(cssHeight - lastCssHeight) > 0.2) {
        stage.style.height = cssHeight.toFixed(1) + "px";
        canvas.height = Math.round(cssHeight * dpr);
        canvas.style.height = cssHeight.toFixed(1) + "px";
        lastCssHeight = cssHeight;
      }
      const H = cssHeight;

      const e = extent(cam, m, true);
      const padX = narrow ? 6 : 10;
      const pad2 = narrow ? PAD_2D_NARROW : PAD_2D;
      const top = lerp(narrow ? TOP_2D_NARROW : TOP_2D, narrow ? 18 : 28, m);
      const bottom = lerp(pad2, narrow ? 12 : 18, m);
      const left = lerp(pad2, padX, m) + labelW * (1 - m);
      const right = width - lerp(pad2, padX, m);
      // In 2D the extent carries 0.7 of a week of empty room on the right (kept for 3D labels); ignore it so the right pad matches the left.
      const spanX = e.maxx - e.minx - 0.7 * (1 - m);
      const sx = (right - left) / Math.max(1e-6, spanX);
      const sy = (H - top - bottom) / Math.max(1e-6, e.maxy - e.miny);
      const scale = Math.min(sx, sy);
      const ox = left + (right - left - spanX * scale) / 2 - e.minx * scale;
      const oy = top + (H - top - bottom - (e.maxy - e.miny) * scale) / 2 - e.miny * scale;
      const px = (x: number, z: number) => ox + (x * cam.cs - z * cam.sn) * scale;
      const py = (x: number, z: number, y: number) => oy + ((x * cam.sn + z * cam.cs) * cam.se - y * cam.ce) * scale;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, H);

      order.sort(
        (a, b) =>
          (cells[a].week + 0.5) * cam.sn + (cells[a].day + 0.5) * cam.cs -
          ((cells[b].week + 0.5) * cam.sn + (cells[b].day + 0.5) * cam.cs),
      );

      const size = lerp(0.8, 0.9, m);
      const inset = (1 - size) / 2;
      const radius = lerp(0.16, 0.03, m) * scale;
      const flatEdge = (1 - m) * 0.55;
      const act = activeIndex();
      const lv = paletteTarget.levels;

      for (const i of order) {
        const c = cells[i];
        if (!c.real) continue;
        const x0 = c.week + inset;
        const z0 = c.day + inset;
        const x1 = x0 + size;
        const z1 = z0 + size;
        const h = heights[i] + lift[i] * 0.55 * m;
        const o = i * 24;
        const P = polys;
        // Top face.
        P[o] = px(x0, z0); P[o + 1] = py(x0, z0, h);
        P[o + 2] = px(x1, z0); P[o + 3] = py(x1, z0, h);
        P[o + 4] = px(x1, z1); P[o + 5] = py(x1, z1, h);
        P[o + 6] = px(x0, z1); P[o + 7] = py(x0, z1, h);
        // Side facing +z (front left in iso).
        P[o + 8] = P[o + 6]; P[o + 9] = P[o + 7];
        P[o + 10] = P[o + 4]; P[o + 11] = P[o + 5];
        P[o + 12] = px(x1, z1); P[o + 13] = py(x1, z1, 0);
        P[o + 14] = px(x0, z1); P[o + 15] = py(x0, z1, 0);
        // Side facing +x (front right in iso).
        P[o + 16] = P[o + 2]; P[o + 17] = P[o + 3];
        P[o + 18] = px(x1, z0); P[o + 19] = py(x1, z0, 0);
        P[o + 20] = P[o + 12]; P[o + 21] = P[o + 13];
        P[o + 22] = P[o + 4]; P[o + 23] = P[o + 5];

        const sideH = h * cam.ce * scale;
        let f = 0;
        if (sideH > 0.4 && size * cam.cs * scale > 0.4) f |= 1;
        if (sideH > 0.4 && size * cam.sn * scale > 0.4) f |= 2;
        faces[i] = f;

        let col = lv[c.level] ?? lv[0];
        const isActive = i === act;
        if (act >= 0 && !isActive) col = mix(col, paletteTarget.empty, 0.18);
        if (isActive) col = mix(col, paletteTarget.ink, 0.12);

        if (f & 1) {
          quadPath(ctx, P, o + 8, 0);
          ctx.fillStyle = css(mix(col, paletteTarget.ink, c.level === 0 ? 0.1 : 0.2));
          ctx.fill();
        }
        if (f & 2) {
          quadPath(ctx, P, o + 16, 0);
          ctx.fillStyle = css(mix(col, paletteTarget.ink, c.level === 0 ? 0.18 : 0.38));
          ctx.fill();
        }
        quadPath(ctx, P, o, radius);
        ctx.fillStyle = css(col);
        ctx.fill();
        if (flatEdge > 0.01 && c.level === 0) {
          ctx.strokeStyle = css(paletteTarget.ink, flatEdge * 0.12);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        if (isActive) {
          ctx.strokeStyle = css(paletteTarget.ink, 0.95);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // Labels.
      ctx.font = "500 " + (narrow ? 9 : 10) + "px " + fontFamily;
      const flatLabels = 1 - smooth(0, 0.4, m);
      const isoLabels = smooth(0.62, 1, m);
      if (flatLabels > 0.004) {
        ctx.fillStyle = css(paletteTarget.label, flatLabels);
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        let end = -Infinity;
        const drawnMonths: string[] = [];
        const drawnXs: number[] = [];
        for (let i = 0; i < months.length; i++) {
          // Narrow 2D: every other month by index, so labels stay evenly spaced.
          if (narrow && i % 2 === 1) continue;
          const mo = months[i];
          const x = px(mo.week + inset, -0.3);
          const wpx = ctx.measureText(mo.label).width;
          if (narrow) {
            if (x + wpx > width) continue;
          } else if (x < end || x + wpx > width) {
            continue;
          }
          ctx.fillText(mo.label, x, lerp(py(0, inset, 0) - LABEL_GAP_2D, py(mo.week + inset, -0.3, 0) - 6, m));
          drawnMonths.push(mo.label);
          drawnXs.push(x);
          end = x + wpx + 8;
        }
        if (m < 0.05) {
          stage.dataset.skylineMonthLabels = drawnMonths.join(",");
          stage.dataset.skylineMonthXs = drawnXs.map((n) => n.toFixed(1)).join(",");
        }
        if (!narrow) {
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          for (const [row, text] of [[1, "Mon"], [3, "Wed"], [5, "Fri"]] as const) {
            ctx.fillText(text, px(inset, row + 0.5) - WEEKDAY_GAP_2D, py(0, row + 0.5, 0));
          }
        }
      }
      if (isoLabels > 0.004) {
        ctx.fillStyle = css(paletteTarget.label, isoLabels);
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        let end = -Infinity;
        for (const mo of months) {
          const x = px(mo.week + 0.5, 7.35);
          const wpx = ctx.measureText(mo.label).width;
          if (x < end || x + wpx > width) continue;
          ctx.fillText(mo.label, x, py(mo.week + 0.5, 7.35, 0) + 3);
          end = x + wpx + 10;
        }
        if (!narrow) {
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          for (const [row, text] of [[1, "Mon"], [3, "Wed"], [5, "Fri"]] as const) {
            ctx.fillText(text, px(-0.35, row + 0.5) - 4, py(-0.35, row + 0.5, 0));
          }
        }
      }

      // Tooltip anchored above the active bar, kept inside the stage.
      if (shown !== act) {
        shown = act;
        if (act >= 0 && cells[act].real) {
          const c = cells[act];
          tip.hidden = false;
          tip.replaceChildren();
          const strong = document.createElement("span");
          strong.className = "font-bold";
          strong.textContent = tooltipDate(c.date);
          const row = document.createElement("span");
          row.className = "flex items-center justify-between gap-4";
          const k = document.createElement("span");
          k.textContent = "Contributions";
          const v = document.createElement("span");
          v.className = "font-bold";
          v.textContent = String(c.count);
          row.append(k, v);
          tip.append(strong, row);
        } else {
          tip.hidden = true;
        }
      }
      if (act >= 0 && cells[act].real) {
        const c = cells[act];
        const h = heights[act] + lift[act] * 0.55 * m;
        const cx = px(c.week + 0.5, c.day + 0.5);
        const topY = Math.min(
          py(c.week + inset, c.day + inset, h),
          py(c.week + inset + size, c.day + inset, h),
          py(c.week + inset, c.day + inset + size, h),
        );
        const tw = tip.offsetWidth;
        const th = tip.offsetHeight;
        const tx = clamp(cx - tw / 2, 2, Math.max(2, width - tw - 2));
        let ty = topY - th - 10;
        if (ty < 2) ty = Math.min(H - th - 2, py(c.week + 0.5, c.day + 0.5, 0) + 12);
        tip.style.transform = "translate(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px)";
      }
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = lastTime ? Math.min(50, now - lastTime) : 16;
      lastTime = now;
      let moving = false;

      if (entered && rise < 1) {
        if (reduce) rise = 1;
        else rise = clamp((now - riseStart) / RISE_MS, 0, 1);
        if (rise < 1) moving = true;
      }

      if (morph !== target) {
        if (reduce) morph = target;
        else {
          const step = dt / MORPH_MS;
          morph = target > morph ? Math.min(target, morph + step) : Math.max(target, morph - step);
        }
        if (morph !== target) moving = true;
      }

      const k = reduce ? 1 : 1 - Math.exp(-dt / 90);
      yaw += (yawTarget - yaw) * k;
      elev += (elevTarget - elev) * k;
      if (Math.abs(yawTarget - yaw) > 1e-4 || Math.abs(elevTarget - elev) > 1e-4) moving = true;
      else {
        yaw = yawTarget;
        elev = elevTarget;
      }
      depthNow += (depthTarget - depthNow) * (reduce ? 1 : 1 - Math.exp(-dt / 80));
      if (Math.abs(depthTarget - depthNow) > 1e-3) moving = true;
      else depthNow = depthTarget;

      if (paletteMix < 1) {
        paletteMix = reduce ? 1 : Math.min(1, paletteMix + dt / 400);
        const t = easeInOut(paletteMix);
        paletteTarget = {
          ...palette,
          empty: mix(paletteFrom[0], palette.empty, t),
          levels: palette.levels.map((c, i) => mix(paletteFrom[i + 1] ?? c, c, t)),
        };
        if (paletteMix < 1) moving = true;
      }

      const kl = reduce ? 1 : 1 - Math.exp(-dt / 60);
      const act = activeIndex();
      for (let i = 0; i < n; i++) {
        const c = cells[i];
        const delay = (c.week / Math.max(1, weeks)) * 0.45 + (c.day / 7) * 0.08;
        const local = entered ? easeOut((rise - delay) / 0.47) : 0;
        const full = barHeight(c.count, max, depthNow);
        const flat = c.count === 0 ? 0.02 : 0.04;
        const want = lerp(flat, full, easeInOut(morph)) * (reduce ? (entered ? 1 : 0) : local);
        heights[i] = want;
        const wantLift = i === act ? 1 : 0;
        lift[i] += (wantLift - lift[i]) * kl;
        if (Math.abs(wantLift - lift[i]) > 0.003) moving = true;
        else lift[i] = wantLift;
      }

      draw();
      if (moving && visible) raf = requestAnimationFrame(tick);
      else lastTime = 0;
    };

    function kick() {
      if (!raf && visible) {
        lastTime = 0;
        raf = requestAnimationFrame(tick);
      }
    }

    const refresh = () => kick();

    /* Hit testing: front to back, top face then visible sides. */
    const hit = (x: number, y: number) => {
      for (let k = order.length - 1; k >= 0; k--) {
        const i = order[k];
        if (!cells[i].real) continue;
        const o = i * 24;
        if (
          inQuad(polys, o, x, y) ||
          (faces[i] & 1 && inQuad(polys, o + 8, x, y)) ||
          (faces[i] & 2 && inQuad(polys, o + 16, x, y))
        )
          return i;
      }
      return -1;
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };

    let drag: null | { id: number; x: number; y: number; yaw: number; elev: number; moved: boolean; mouse: boolean } = null;

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        yaw: yawTarget,
        elev: elevTarget,
        moved: false,
        mouse: e.pointerType === "mouse",
      };
      if (target === 1) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Pointer capture is best effort.
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      if (drag && drag.id === e.pointerId && target === 1 && morph > 0.5) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (drag.moved || Math.hypot(dx, dy) > 4) {
          drag.moved = true;
          yawTarget = clamp(drag.yaw + dx * DRAG_YAW, YAW_RANGE[0] - BASE_YAW, YAW_RANGE[1] - BASE_YAW);
          if (drag.mouse) {
            elevTarget = clamp(drag.elev + dy * DRAG_PITCH, ELEV_RANGE[0] - BASE_ELEV, ELEV_RANGE[1] - BASE_ELEV);
          }
          if (reduce) {
            yaw = yawTarget;
            elev = elevTarget;
          }
          hover = -1;
          canvas.style.cursor = "grabbing";
          refresh();
          return;
        }
      }
      if (e.pointerType !== "mouse") return;
      const [x, y] = local(e);
      const i = hit(x, y);
      if (i !== hover) {
        hover = i;
        refresh();
      }
      canvas.style.cursor = target === 1 ? "grab" : i >= 0 ? "pointer" : "default";
    };

    const onUp = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const moved = drag.moved;
      drag = null;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      canvas.style.cursor = target === 1 ? "grab" : "default";
      if (moved) {
        // Let the weighted orbit settle after release.
        refresh();
        return;
      }
      const [x, y] = local(e);
      const i = hit(x, y);
      pinned = i === pinned ? -1 : i;
      if (e.pointerType !== "mouse") hover = -1;
      keyFocus = -1;
      refresh();
    };

    const onCancel = (e: PointerEvent) => {
      if (drag && drag.id !== e.pointerId) return;
      drag = null;
      canvas.style.cursor = target === 1 ? "grab" : "default";
      refresh();
    };
    const onLeave = () => {
      if (!drag && hover !== -1) {
        hover = -1;
        refresh();
      }
    };
    const clearSelection = () => {
      pinned = -1;
      hover = -1;
      keyFocus = -1;
      setAnnounce("");
    };

    const resetIso = () => {
      target = 1;
      yawTarget = 0;
      elevTarget = 0;
      depthTarget = 1;
      clearSelection();
      canvas.style.touchAction = "pan-y";
      setDepth(1);
      refresh();
    };

    const onDbl = () => {
      if (target !== 1) return;
      resetIso();
    };

    const realIndices = () => cells.map((c, i) => (c.real ? i : -1)).filter((i) => i >= 0);

    const onKey = (e: KeyboardEvent) => {
      const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Escape", "Enter", " "];
      if (!keys.includes(e.key)) return;
      e.preventDefault();
      if (e.key === "Escape") {
        pinned = -1;
        hover = -1;
        keyFocus = -1;
        setAnnounce("");
        refresh();
        return;
      }
      const real = realIndices();
      let cur = pinned >= 0 ? pinned : keyFocus >= 0 ? keyFocus : hover >= 0 ? hover : real[real.length - 1];
      if (e.key === "Enter" || e.key === " ") {
        pinned = pinned === cur ? -1 : cur;
        keyFocus = cur;
        setAnnounce(describe(cur));
        refresh();
        return;
      }
      const had = pinned >= 0 || keyFocus >= 0 || hover >= 0;
      if (had) {
        if (e.key === "ArrowLeft") cur -= 7;
        if (e.key === "ArrowRight") cur += 7;
        if (e.key === "ArrowUp") cur -= 1;
        if (e.key === "ArrowDown") cur += 1;
        if (e.key === "Home") cur = real[0];
        if (e.key === "End") cur = real[real.length - 1];
      }
      while (cur >= 0 && cur < n && !cells[cur].real) cur += e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
      cur = clamp(cur, real[0], real[real.length - 1]);
      while (!cells[cur].real && cur > real[0]) cur--;
      keyFocus = cur;
      pinned = cur;
      hover = -1;
      setAnnounce(describe(cur));
      refresh();
    };

    const onBlur = () => {
      if (keyFocus !== -1 || pinned !== -1) {
        keyFocus = -1;
        pinned = -1;
        refresh();
      }
    };

    const retheme = () => {
      const next = readPalette(stage);
      if (next.key === palette.key) return;
      paletteFrom = [paletteTarget.empty, ...paletteTarget.levels];
      palette = next;
      paletteMix = 0;
      refresh();
    };

    const enter = () => {
      if (entered) return;
      entered = true;
      riseStart = performance.now();
      if (reduce) {
        rise = 1;
        morph = target;
      }
      refresh();
    };

    engine.current = {
      setView: (v) => {
        target = v === "3d" ? 1 : 0;
        yawTarget = 0;
        elevTarget = 0;
        canvas.style.touchAction = v === "3d" ? "pan-y" : "auto";
        refresh();
      },
      reset: resetIso,
      setDepth: (d) => {
        depthTarget = d;
        refresh();
      },
      select: (i, pin) => {
        pinned = pin ? i : -1;
        if (!pin) {
          hover = -1;
          keyFocus = -1;
        }
        refresh();
      },
      setReduce: (r) => {
        reduce = r;
        refresh();
      },
    };

    canvas.style.touchAction = target === 1 ? "pan-y" : "auto";
    layout();
    setReady(true);

    let io: IntersectionObserver | null = null;
    let vis: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((en) => en.isIntersecting)) {
            enter();
            io?.disconnect();
          }
        },
        { threshold: 0.3 },
      );
      io.observe(stage);
      vis = new IntersectionObserver((entries) => {
        visible = entries.some((en) => en.isIntersecting);
        if (visible) refresh();
        else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      });
      vis.observe(stage);
    } else {
      enter();
    }

    const ro = new ResizeObserver(() => {
      if (Math.round(stage.clientWidth) !== width) layout();
    });
    ro.observe(stage);
    const mo = new MutationObserver(retheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class", "data-accent-light"] });

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);
    canvas.addEventListener("lostpointercapture", onCancel);
    // Backup: end the drag if the release lands outside the canvas without capture.
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("dblclick", onDbl);
    canvas.addEventListener("keydown", onKey);
    canvas.addEventListener("blur", onBlur);
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) layout();
    });

    return () => {
      cancelled = true;
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      vis?.disconnect();
      ro.disconnect();
      mo.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("lostpointercapture", onCancel);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("dblclick", onDbl);
      canvas.removeEventListener("keydown", onKey);
      canvas.removeEventListener("blur", onBlur);
      engine.current = null;
    };
    // The engine reads props once; days are static for the life of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engine.current?.setReduce(reduceMotion);
  }, [reduceMotion]);

  const chooseView = (v: View) => {
    userChoseView.current = true;
    if (v === "3d" && view === "3d") {
      setDepth(1);
      setAnnounce("");
      engine.current?.reset();
      return;
    }
    setView(v);
    engine.current?.setView(v);
  };

  const onDepth = (value: number) => {
    setDepth(value);
    engine.current?.setDepth(value);
  };

  const summary =
    total + " GitHub " + contributionWord(total) + " in the last 12 months, from " +
    (days.length ? longDate(days[0].date) + " to " + longDate(days[days.length - 1].date) : "");

  const statItems = [
    { label: "Longest streak", value: stats.longestStreak + " " + dayWord(stats.longestStreak) },
    { label: "Current streak", value: stats.currentStreak + " " + dayWord(stats.currentStreak) },
    { label: "Busiest day", value: stats.busiest ? stats.busiest.count + " on " + stats.busiest.label : "None yet" },
    { label: "Active days", value: stats.activeDays + " " + dayWord(stats.activeDays) },
  ];

  const segClass = (on: boolean) =>
    toolButton + " " + (on ? "bg-text-dark text-cream-1" : "text-taupe-ink hover:bg-cream-3/60 hover:text-text-dark");

  const depthId = reactId + "-depth";

  return (
    <div className="flex min-w-0 flex-col gap-3" data-skyline="" data-skyline-view={view}>
      <div
        ref={stageRef}
        className="relative w-full overflow-hidden rounded-[4px] border border-cream-3 bg-cream-1"
        style={{ height: 220 } as CSSProperties}
        data-skyline-stage=""
      >
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label={
            summary + ", shown as a " + (view === "3d" ? "3D skyline" : "flat heat map") +
            ". Use the arrow keys to read individual days, Home and End to jump, Escape to clear."
          }
          className={
            "absolute left-0 top-0 block outline-none focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-[var(--hero-accent)] " +
            (ready ? "opacity-100" : "opacity-0")
          }
          data-skyline-canvas=""
        />
        <div
          ref={tipRef}
          hidden
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-20 flex w-max flex-col gap-1 rounded-[4px] bg-text-dark px-2.5 py-2 text-left font-sans text-[12px] leading-4 text-cream-1 shadow-[0_6px_20px_rgb(23_21_18/0.18)]"
          data-skyline-tip=""
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-2" data-skyline-toolbar="">
        <div className={toolGroup} role="group" aria-label="Chart view">
          {(["2d", "3d"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              data-ui-sound="toggle"
              onClick={() => chooseView(v)}
              className={segClass(view === v)}
            >
              {v.toUpperCase()}
            </button>
          ))}
        </div>

        {view === "3d" ? (
          <div className={toolGroup + " h-8 gap-2 px-2.5"}>
            <label htmlFor={depthId} className={chipLabelClass}>
              Depth
            </label>
            <input
              id={depthId}
              type="range"
              min={DEPTH_MIN}
              max={DEPTH_MAX}
              step={0.05}
              value={depth}
              onChange={(e) => onDepth(Number(e.target.value))}
              className={"skyline-depth w-16 cursor-pointer sm:w-20 " + focusRingCream}
              data-skyline-depth=""
            />
          </div>
        ) : null}
      </div>

      <div
        className="flex min-w-0 flex-col gap-3 lg:flex-row lg:flex-nowrap lg:items-center lg:justify-between lg:gap-2"
        data-skyline-footer=""
      >
        <dl
          className="grid grid-cols-2 gap-x-4 gap-y-2 lg:flex lg:flex-nowrap lg:items-center lg:gap-1"
          aria-label="Last 12 months summary"
          data-skyline-stats=""
        >
          {statItems.map((s) => (
            <div
              key={s.label}
              className="flex min-w-0 flex-col gap-0.5 lg:inline-flex lg:w-fit lg:shrink-0 lg:flex-row lg:items-center lg:gap-1 lg:whitespace-nowrap lg:rounded-[4px] lg:border lg:border-cream-3 lg:bg-cream-2 lg:px-1.5 lg:py-1"
              data-skyline-stat=""
            >
              <dt className={chipLabelClass}>{s.label}</dt>
              <dd className="font-sans text-[13px] font-bold leading-4 text-text-dark">{s.value}</dd>
            </div>
          ))}
        </dl>

        <div
          className="flex items-center justify-between gap-3 lg:shrink-0 lg:justify-end lg:gap-3"
          data-skyline-legend-row=""
        >
          <div className="flex shrink-0 items-center gap-1" aria-hidden="true" data-skyline-legend="">
            <span className={metaClass}>Less</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <span
                key={level}
                className="skyline-swatch block size-[11px] rounded-[3px]"
                data-level={level}
              />
            ))}
            <span className={metaClass}>More</span>
          </div>
          <a
            href={githubHref}
            target="_blank"
            rel="noopener noreferrer"
            data-ui-sound=""
            className={githubLinkClass}
            data-skyline-github=""
          >
            View GitHub
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {/*
        sr-only on a table does not shrink it (tables ignore height: 1px).
        The clipping wrapper keeps it 1px while screen readers still read it,
        so body never becomes a second scroll container.
      */}
      <div className="sr-only">
        <table className="w-px max-w-px" id={idPrefix + "-contribution-table"}>
          <caption>{summary}</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Contributions</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date}>
                <th scope="row">{tooltipDate(day.date)}</th>
                <td>{day.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


