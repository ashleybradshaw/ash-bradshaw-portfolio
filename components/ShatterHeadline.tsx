"use client";

import { useEffect, useRef, type ReactNode } from "react";

export type ShatterShaderStyle = "spray" | "iridescent";

type ShatterHeadlineProps = {
  children: ReactNode;
  /** "spray" (default): multi-tone prism derived from --hero-text/--hero-bg/--hero-accent. */
  shaderStyle?: ShatterShaderStyle;
};

type RGB = [number, number, number];

type Tri = {
  lx: number[];
  ly: number[];
  u: number[];
  v: number[];
  ox: number;
  oy: number;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  stretch: number;
  dirX: number;
  dirY: number;
  energy: number;
  seed: number;
  spike: number;
  dark: number;
  ribbon: number;
};

type Cell = {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  active: boolean;
  tris: [Tri, Tri];
};

const VERT = `
attribute vec3 aWorld;
attribute vec2 aUv;
attribute vec3 aData;
attribute vec2 aBary;
uniform vec2 uResolution;
uniform float uFocal;
varying vec2 vUv;
varying float vEnergy;
varying float vSeed;
varying float vDark;
varying float vZ;
varying vec2 vBary;
void main() {
  float scale = uFocal / max(140.0, uFocal - aWorld.z);
  vec2 p = aWorld.xy * scale;
  gl_Position = vec4((p / (uResolution * 0.5)) * vec2(1.0, -1.0), clamp(aWorld.z / 2400.0, -0.95, 0.95), 1.0);
  vUv = aUv;
  vEnergy = aData.x;
  vSeed = aData.y;
  vDark = aData.z;
  vZ = aWorld.z;
  vBary = aBary;
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform vec3 uText;
uniform vec3 uAccent;
uniform vec3 uBg;
uniform vec2 uBacking;
uniform float uFade;
uniform vec3 uOpp;
uniform vec3 uWarm;
uniform vec3 uCool;
uniform vec3 uRim;
uniform float uStyle;
uniform float uTime;
varying vec2 vUv;
varying float vEnergy;
varying float vSeed;
varying float vDark;
varying float vZ;
varying vec2 vBary;
vec3 palette(float t) {
  return clamp(vec3(0.54, 0.52, 0.58) + vec3(0.49) * cos(6.28318 * (vec3(1.0) * t + vec3(0.0, 0.33, 0.67))), 0.0, 1.0);
}
void main() {
  float texA = texture2D(uTex, vUv).a;
  float solid = smoothstep(0.05, 0.4, vEnergy);
  float alpha = mix(texA, 0.98, solid);
  if (alpha < 0.02) discard;
  float minBary = min(vBary.x, min(vBary.y, 1.0 - vBary.x - vBary.y));
  float rim = (1.0 - smoothstep(0.0, 0.12, minBary)) * smoothstep(0.06, 0.45, vEnergy);
  vec3 color;
  if (uStyle > 0.5) {
    float phase = vSeed * 1.4 + vEnergy * 1.35 + vUv.x * 0.95 + uTime * 0.28;
    color = mix(uText, palette(phase), smoothstep(0.04, 0.36, vEnergy));
    color = mix(color, uAccent, rim * 0.6);
  } else {
    // Spray-reactive multi-tone prism: base ink, opposite-background hue, warm/cool facets.
    float pick = fract(vSeed * 3.71 + (vDark > 0.5 ? 0.41 : 0.0));
    vec3 tone = uText;
    if (pick >= 0.25 && pick < 0.5) tone = uOpp;
    else if (pick >= 0.5 && pick < 0.75) tone = uWarm;
    else if (pick >= 0.75) tone = uCool;
    float depth = clamp(vZ / 160.0, -1.0, 1.0);
    tone = clamp(tone * (1.0 + depth * 0.18), 0.0, 1.0);
    color = mix(uText, tone, smoothstep(0.05, 0.5, vEnergy));
    color = mix(color, uRim, rim * 0.85);
  }
  // Full-bleed overlay: shards fade out over the last uFade device px before the viewport edge, never a hard cut.
  float edgeDist = min(min(gl_FragCoord.x, uBacking.x - gl_FragCoord.x), min(gl_FragCoord.y, uBacking.y - gl_FragCoord.y));
  alpha *= smoothstep(0.0, uFade, edgeDist);
  gl_FragColor = vec4(clamp(color, 0.0, 1.0) * alpha, alpha);
}`;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}


function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("shader");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) || "compile");
  }
  return sh;
}

/**
 * Shatter headline for the homepage hero. The real <h1> is the resting layer and
 * stays untouched and crisp. While shards move, an aria-hidden 2D canvas laid over
 * the headline draws the sampled glyphs with active cells cut out, plus spiky
 * brand-coloured shards rendered by an offscreen WebGL 1.0 canvas (2D fallback).
 * The loop stops completely once every shard settles, then the DOM <h1> returns.
 */
export function ShatterHeadline({ children, shaderStyle = "spray" }: ShatterHeadlineProps) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const h1 = wrap?.querySelector("h1");
    if (!wrap || !canvas || !h1) return;
    const out = canvas.getContext("2d");
    if (!out) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = motionQuery.matches;
    let disposed = false;

    const glCanvas = document.createElement("canvas");
    let gl: WebGLRenderingContext | null = null;
    let prog: WebGLProgram | null = null;
    let buf: WebGLBuffer | null = null;
    let tex: WebGLTexture | null = null;
    const uni: Record<string, WebGLUniformLocation | null> = {};
    const FLOATS = 10;
    const MAX_TRIS = 6000;
    const pool = new Float32Array(MAX_TRIS * 3 * FLOATS);
    const shardCanvas = document.createElement("canvas");
    const textCanvas = document.createElement("canvas");
    const textCtx = textCanvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
    const probeCanvas = document.createElement("canvas");
    probeCanvas.width = probeCanvas.height = 1;
    const probe = probeCanvas.getContext("2d", { willReadFrequently: true });

    let dpr = 1;
    let cw = 0;
    let ch = 0;
    let textRect = { x: 0, y: 0, w: 0, h: 0 };
    let fontSize = 64;
    let cells: Cell[] = [];
    let built = false;
    let builtWidth = 0;
    let builtHeight = 0;
    let builtH1Top = 0;
    let active = false;
    let animating = false;
    let visible = true;
    let raf = 0;
    let lastT = 0;
    let elapsed = 0;
    let colors = {
      text: [0.07, 0, 0.3] as RGB,
      accent: [0.07, 0, 0.3] as RGB,
      bg: [1, 0.05, 0] as RGB,
      key: "",
    };

    const cssToRgb = (value: string): RGB => {
      if (!probe) return [0, 0, 0];
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = "#000";
      probe.fillStyle = value.trim() || "#000";
      probe.fillRect(0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      return [d[0] / 255, d[1] / 255, d[2] / 255];
    };


    type Tone = { opp: RGB; warm: RGB; cool: RGB; rim: RGB };
    let tones: Tone = { opp: [0.5, 0.5, 0.5], warm: [0.8, 0.5, 0.2], cool: [0.2, 0.4, 0.8], rim: [1, 1, 1] };

    const relLum = ([r, g, b]: RGB) => {
      const f = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const contrast = (a: RGB, b: RGB) => {
      const la = relLum(a);
      const lb = relLum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };
    const rgbToHsl = ([r, g, b]: RGB): [number, number, number] => {
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const l = (max + min) / 2;
      const d = max - min;
      if (d < 1e-6) return [0, 0, l];
      const sat = d / (1 - Math.abs(2 * l - 1));
      let h = 0;
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      return [((h * 60) + 360) % 360, sat, l];
    };
    const hslToRgb = (h: number, sat: number, l: number): RGB => {
      const c = (1 - Math.abs(2 * l - 1)) * sat;
      const hp = (((h % 360) + 360) % 360) / 60;
      const x = c * (1 - Math.abs((hp % 2) - 1));
      const m = l - c / 2;
      const t: RGB =
        hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
      return [t[0] + m, t[1] + m, t[2] + m];
    };
    const hueDist = (a: number, b: number) => {
      const d = Math.abs(a - b) % 360;
      return d > 180 ? 360 - d : d;
    };
    /** Vivid tone at a hue, lightness pushed until it reads against the Spray background (>= 2.6:1). */
    const vivid = (h: number, sat: number, bg: RGB): RGB => {
      const bgLight = relLum(bg) > 0.3;
      let l = bgLight ? 0.4 : 0.64;
      let c = hslToRgb(h, sat, l);
      for (let i = 0; i < 14 && contrast(c, bg) < 2.6; i++) {
        l += bgLight ? -0.04 : 0.04;
        if (l < 0.08 || l > 0.92) break;
        c = hslToRgb(h, sat, l);
      }
      return c;
    };
    const deriveTones = (text: RGB, accent: RGB, bg: RGB): Tone => {
      const [th, ts] = rgbToHsl(text);
      const [bh, bs] = rgbToHsl(bg);
      const [ah] = rgbToHsl(accent);
      const baseHue = bs > 0.12 ? bh : ts > 0.12 ? th : ah;
      const oppHue = baseHue + 180;
      // Warm/cool highlights flank the opposite hue's complement side, i.e. around the base hue's neighbours.
      const warmHue = oppHue + 38;
      const coolHue = oppHue - 38;
      let opp = vivid(oppHue, 0.82, bg);
      // If the opposite hue collapses onto the base ink, rotate it away so the prism stays multi-tone.
      if (ts > 0.12 && hueDist(rgbToHsl(opp)[0], th) < 25) opp = vivid(oppHue + 60, 0.82, bg);
      const warm = vivid(warmHue, 0.86, bg);
      const cool = vivid(coolHue, 0.8, bg);
      const rim: RGB = relLum(bg) > 0.3 ? [0.05, 0.03, 0.08] : [1, 0.98, 0.94];
      return { opp, warm, cool, rim };
    };

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      const vals = ["--hero-text", "--hero-accent", "--hero-bg"].map((n) =>
        cs.getPropertyValue(n).trim(),
      );
      const key = vals.join("|");
      if (key === colors.key) return false;
      colors = { text: cssToRgb(vals[0]), accent: cssToRgb(vals[1]), bg: cssToRgb(vals[2]), key };
      tones = deriveTones(colors.text, colors.accent, colors.bg);
      wrap.dataset.shatterTones = [tones.opp, tones.warm, tones.cool, tones.rim]
        .map((c) => "#" + c.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join(""))
        .join(" ");
      wrap.dataset.shatterPalette = key;
      return true;
    };

    const initGL = () => {
      try {
        const attrs = { alpha: true, antialias: true, premultipliedAlpha: true, depth: false, preserveDrawingBuffer: true };
        const g = glCanvas.getContext("webgl", attrs) as WebGLRenderingContext | null;
        if (!g) throw new Error("no webgl");
        const p = g.createProgram();
        if (!p) throw new Error("program");
        g.attachShader(p, compile(g, g.VERTEX_SHADER, VERT));
        g.attachShader(p, compile(g, g.FRAGMENT_SHADER, FRAG));
        g.linkProgram(p);
        if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error("link");
        g.useProgram(p);
        g.disable(g.DEPTH_TEST);
        g.enable(g.BLEND);
        g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
        const b = g.createBuffer();
        g.bindBuffer(g.ARRAY_BUFFER, b);
        g.bufferData(g.ARRAY_BUFFER, pool.byteLength, g.DYNAMIC_DRAW);
        const stride = FLOATS * 4;
        const attr = (name: string, size: number, off: number) => {
          const l = g.getAttribLocation(p, name);
          g.enableVertexAttribArray(l);
          g.vertexAttribPointer(l, size, g.FLOAT, false, stride, off);
        };
        attr("aWorld", 3, 0);
        attr("aUv", 2, 12);
        attr("aData", 3, 20);
        attr("aBary", 2, 32);
        const t = g.createTexture();
        g.bindTexture(g.TEXTURE_2D, t);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
        gl = g;
        prog = p;
        buf = b;
        tex = t;
        for (const u of ["uResolution", "uFocal", "uTex", "uText", "uAccent", "uBg", "uOpp", "uWarm", "uCool", "uRim", "uBacking", "uFade", "uStyle", "uTime"]) {
          uni[u] = g.getUniformLocation(p, u);
        }
        canvas.dataset.shatterRenderer = "webgl";
      } catch {
        gl = null;
        canvas.dataset.shatterRenderer = "2d";
      }
    };

    const uploadTexture = () => {
      if (!gl || !tex) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
    };

    const makeTri = (lx: number[], ly: number[], u: number[], v: number[], seed: number): Tri => {
      const ox = (lx[0] + lx[1] + lx[2]) / 3;
      const oy = (ly[0] + ly[1] + ly[2]) / 3;
      return {
        lx: lx.map((n) => n - ox),
        ly: ly.map((n) => n - oy),
        u,
        v,
        ox,
        oy,
        px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0,
        stretch: 0,
        dirX: Math.cos(seed * Math.PI * 2),
        dirY: Math.sin(seed * Math.PI * 2),
        energy: 0,
        seed,
        spike: Math.floor(seed * 3) % 3,
        dark: seed > 0.81 ? 1 : 0,
        ribbon: seed < 0.24 ? 1 : 0,
      };
    };

    const buildCells = () => {
      if (!textCtx) return;
      const tw = textCanvas.width;
      const th = textCanvas.height;
      const data = textCtx.getImageData(0, 0, tw, th).data;
      const r = textRect;
      // Chunky shards: ~20px on desktop, ~15-16px on phones, scaled by headline font size.
      const target = clamp(Math.round(15.5 + (fontSize - 64) * (4.5 / 80)), 15, 20);
      const cols = Math.max(4, Math.floor(r.w / target));
      const rows = Math.max(2, Math.floor(r.h / target));
      const list: Cell[] = [];
      for (let row = 0; row < rows; row++) {
        const y0 = r.y + (row * r.h) / rows;
        const y1 = r.y + ((row + 1) * r.h) / rows;
        const v0 = row / rows;
        const v1 = (row + 1) / rows;
        const py0 = clamp(Math.floor(v0 * th), 0, th - 1);
        const py1 = clamp(Math.ceil(v1 * th), py0 + 1, th);
        for (let col = 0; col < cols; col++) {
          const x0 = r.x + (col * r.w) / cols;
          const x1 = r.x + ((col + 1) * r.w) / cols;
          const u0 = col / cols;
          const u1 = (col + 1) / cols;
          const px0 = clamp(Math.floor(u0 * tw), 0, tw - 1);
          const px1 = clamp(Math.ceil(u1 * tw), px0 + 1, tw);
          // Scan every texel: strided sampling skipped thin tips (e.g. the foot of the H in BRADSHAW),
          // leaving cells uncreated so their ink stayed frozen on the resting layer.
          let ink = false;
          for (let y = py0; y < py1 && !ink; y++) {
            for (let x = px0; x < px1; x++) {
              if (data[(y * tw + x) * 4 + 3] > 8) {
                ink = true;
                break;
              }
            }
          }
          if (!ink) continue;
          const hw = (x1 - x0) / 2;
          const hh = (y1 - y0) / 2;
          const flip = (row + col + (hash(row * 19.3 + col * 7.1) > 0.5 ? 1 : 0)) % 2 === 0;
          const sA = hash(row * 13.37 + col * 41.73 + 0.3);
          const sB = hash(row * 29.11 + col * 53.91 + 1.9);
          const a = flip
            ? makeTri([-hw, hw, hw], [-hh, -hh, hh], [u0, u1, u1], [v0, v0, v1], sA)
            : makeTri([-hw, hw, -hw], [-hh, -hh, hh], [u0, u1, u0], [v0, v0, v1], sA);
          const b = flip
            ? makeTri([-hw, hw, -hw], [-hh, hh, hh], [u0, u1, u0], [v0, v1, v1], sB)
            : makeTri([hw, hw, -hw], [-hh, hh, hh], [u1, u1, u0], [v0, v1, v1], sB);
          list.push({
            x: x0, y: y0, w: x1 - x0, h: y1 - y0,
            cx: (x0 + x1) / 2 - cw / 2,
            cy: (y0 + y1) / 2 - ch / 2,
            active: false,
            tris: [a, b],
          });
        }
      }
      // Never drop inked cells: a dropped cell leaves its ink frozen on the resting layer.
      cells = list;
      active = false;
      wrap.dataset.shatterCells = String(cells.length);
    };

    // Overlay geometry. The canvas is absolutely positioned inside the relative wrapper and
    // anchored to the document, so it scrolls with the <h1> instead of staying fixed to the
    // viewport. In Safari the fixed overlay could still show the headline at its old on-screen
    // spot after scrolling. An absolute layer always travels with the headline it was sampled from.
    // It spans the full viewport width and reaches OVERLAY_PAD_Y above and below the wrapper.
    // Measured shard travel stays within about 250px of the <h1>, so shards never reach the
    // canvas edge fade while the headline is on screen.
    const OVERLAY_PAD_Y = 480;
    const layoutOverlay = () => {
      const wr = wrap.getBoundingClientRect();
      const docLeft = wr.left + window.scrollX;
      canvas.style.left = `${-docLeft}px`;
      canvas.style.top = `${-OVERLAY_PAD_Y}px`;
      canvas.style.width = `${document.documentElement.clientWidth}px`;
      canvas.style.height = `${Math.ceil(wr.height + OVERLAY_PAD_Y * 2)}px`;
    };

    /** Sample the real <h1>: same font, size, tracking, colour and baseline. */
    const sample = () => {
      if (!textCtx) return;
      const h1Rect = h1.getBoundingClientRect();
      const wrapRect = wrap.getBoundingClientRect();
      const cs = getComputedStyle(h1);
      fontSize = parseFloat(cs.fontSize);
      const rawText = (h1.textContent || "").trim();
      const display = cs.textTransform === "uppercase" ? rawText.toUpperCase() : rawText;

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      layoutOverlay();
      // Size the drawing space from the overlay's own CSS box, not window.innerWidth/innerHeight.
      // On Android Chrome the URL bar makes 100vh and innerHeight disagree, which stretched the
      // bitmap and dropped the headline. inset-0 sizes the box to the real fixed viewport.
      const cssBox = canvas.getBoundingClientRect();
      cw = Math.round(cssBox.width) || window.innerWidth;
      ch = Math.round(cssBox.height) || window.innerHeight;
      const bw = Math.round(cw * dpr);
      const bh = Math.round(ch * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
        glCanvas.width = bw;
        glCanvas.height = bh;
        shardCanvas.width = bw;
        shardCanvas.height = bh;
      }
      gl?.viewport(0, 0, canvas.width, canvas.height);

      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const spacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      const spacingPx = parseFloat(spacing) || 0;
      const setFont = (ctx: CanvasRenderingContext2D) => {
        ctx.font = font;
        if ("letterSpacing" in ctx) {
          (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = spacing;
        }
      };
      setFont(textCtx);
      const supportsSpacing =
        typeof (textCtx as unknown as { letterSpacing?: unknown }).letterSpacing === "string";
      const measure = (str: string) => {
        const mm = textCtx.measureText(str);
        const adv = supportsSpacing
          ? mm.width
          : Array.from(str).reduce((sum, c) => sum + textCtx.measureText(c).width, 0) +
            spacingPx * Array.from(str).length;
        return { adv, asc: mm.actualBoundingBoxAscent || fontSize * 0.75, desc: Math.max(0, mm.actualBoundingBoxDescent || 0) };
      };
      // Match CSS line breaking: wrap at spaces when the line is wider than the h1.
      const lineHeight = parseFloat(cs.lineHeight) || fontSize;
      const avail = h1.clientWidth;
      const words = display.split(/\s+/).filter(Boolean);
      const lines: string[] = [];
      let current = "";
      for (const word of words) {
        const candidate = current ? current + " " + word : word;
        if (current && measure(candidate).adv - spacingPx > avail + 0.5) {
          lines.push(current);
          current = word;
        } else {
          current = candidate;
        }
      }
      if (current) lines.push(current);
      const measured = lines.map(measure);
      const asc = Math.max(...measured.map((x) => x.asc));
      const desc = Math.max(...measured.map((x) => x.desc));
      const maxAdvance = Math.max(...measured.map((x) => x.adv));

      // First baseline via a zero-size inline-block at the start of the h1,
      // whose bottom edge sits on the first line's baseline.
      const marker = document.createElement("span");
      marker.setAttribute("aria-hidden", "true");
      marker.style.cssText = "display:inline-block;width:0;height:0;padding:0;margin:0;";
      h1.insertBefore(marker, h1.firstChild);
      const baselineVp = marker.getBoundingClientRect().bottom;
      h1.removeChild(marker);

      // Full-bleed overlay: measure the canvas box itself instead of assuming the viewport origin,
      // so any offset of the fixed layer (containing block, browser chrome) cannot shift the glyphs.
      const canvasBox = canvas.getBoundingClientRect();
      const canvasLeftVp = canvasBox.left;
      const canvasTopVp = canvasBox.top;
      const baseline = baselineVp - canvasTopVp;
      const pad = Math.ceil(fontSize * 0.25);
      const texW = Math.ceil(maxAdvance + pad * 2);
      const texH = Math.ceil(asc + desc + lineHeight * (lines.length - 1) + pad * 2);
      textCanvas.width = Math.max(4, Math.ceil(texW * dpr));
      textCanvas.height = Math.max(4, Math.ceil(texH * dpr));
      textCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      textCtx.clearRect(0, 0, texW, texH);
      setFont(textCtx);
      textCtx.fillStyle = cs.color;
      textCtx.textBaseline = "alphabetic";
      textCtx.textAlign = "left";
      lines.forEach((line, i) => {
        // Each line is centred, as text-align: center does. Drop the trailing spacing.
        const x = pad + (maxAdvance - measured[i].adv) / 2;
        const y = pad + asc + i * lineHeight;
        if (supportsSpacing) {
          textCtx.fillText(line, x, y);
        } else {
          let cx = x;
          for (const c of Array.from(line)) {
            textCtx.fillText(c, cx, y);
            cx += textCtx.measureText(c).width + spacingPx;
          }
        }
      });
      const left = h1Rect.left + (h1Rect.width - maxAdvance) / 2 - canvasLeftVp;
      textRect = { x: left - pad, y: baseline - asc - pad, w: texW, h: texH };
      wrap.dataset.shatterLines = String(lines.length);

      uploadTexture();
      buildCells();
      built = true;
      builtWidth = Math.round(wrapRect.width);
      builtHeight = Math.round(canvas.getBoundingClientRect().height);
      builtH1Top = h1.getBoundingClientRect().top - canvas.getBoundingClientRect().top;
    };

    // Glyph positions are cached in viewport coordinates from the last sample().
    // Scrolling moves the <h1> but not the fixed canvas, so shift the cache by
    // however far the <h1> has moved before the next burst. Triangle data is
    // local to each cell, so only textRect.y, cell.y and cell.cy need shifting.
    const syncScrollOffset = () => {
      if (!built) return;
      const currentTop = h1.getBoundingClientRect().top - canvas.getBoundingClientRect().top;
      const dy = currentTop - builtH1Top;
      if (Math.abs(dy) < 0.25) return;
      textRect.y += dy;
      for (const cell of cells) {
        cell.y += dy;
        cell.cy += dy;
      }
      builtH1Top = currentTop;
    };

    // ---------- Interaction ----------
    const WILD = 0.9;
    const EDGE_FADE = 28; // CSS px fade band at the viewport edge
    const impulse = (
      x: number,
      y: number,
      pvx: number,
      pvy: number,
      burst: boolean,
      radiusScale = 1,
    ) => {
      if (reduce || !visible) return;
      if (!built) sample();
      if (!animating) syncScrollOffset();
      const wx = x - cw / 2;
      const wy = y - ch / 2;
      const radius =
        (burst ? 210 : 120) * (0.75 + 0.35 * WILD) * (Math.min(window.innerWidth, 1400) / 1000 + 0.25) * radiusScale;
      const speed = Math.hypot(pvx, pvy);
      let hit = false;
      for (const cell of cells) {
        const dx = cell.cx - wx;
        const dy = cell.cy - wy;
        const dist = Math.hypot(dx, dy);
        if (dist > radius) continue;
        const fall = Math.pow(1 - dist / radius, 1.35);
        const nx = dx / (dist + 0.001);
        const ny = dy / (dist + 0.001);
        cell.active = true;
        hit = true;
        for (const t of cell.tris) {
          const jitter = 0.65 + t.seed * 0.85;
          const push = (burst ? 28 + 38 * fall : (8 + speed * 0.92) * fall) * WILD * jitter;
          let fx =
            nx * (burst ? 0.92 : 0.45) + pvx * 0.06 * (burst ? 0.25 : 0.95) + (Math.random() - 0.5) * 0.5;
          let fy =
            ny * (burst ? 0.92 : 0.45) + pvy * 0.06 * (burst ? 0.25 : 0.95) + (Math.random() - 0.5) * 0.5;
          const len = Math.hypot(fx, fy) || 1;
          fx /= len;
          fy /= len;
          t.vx += fx * push;
          t.vy += fy * push;
          t.vz += ((t.seed - 0.42) * 34 + (burst ? 18 : 6)) * fall * WILD;
          t.vrx += (Math.random() - 0.5) * 0.26 * WILD * fall;
          t.vry += (Math.random() - 0.5) * 0.28 * WILD * fall;
          t.vrz += (Math.random() - 0.5) * 0.22 * WILD * fall;
          t.dirX = fx;
          t.dirY = fy;
          t.stretch = clamp(t.stretch + fall * (0.9 + WILD * 1.15), 0, 2.3);
          t.energy = clamp(Math.max(t.energy, fall * (burst ? 1.15 : 0.98)), 0, 1);
        }
      }
      if (hit) {
        active = true;
        start();
      }
    };

    /**
     * The slash fires two opposing shockwaves (from 28% and 72% across the word). Between them the
     * pushes partly cancel, so shards near the middle (the A and the left stem of the D in BRADSHAW
     * on desktop) barely leave their spot and read as frozen pieces of the letter.
     * Give any burst shard that is still slow a minimum kick along its seeded direction.
     */
    const MIN_BURST_SPEED = 16;
    const unstickBurst = () => {
      for (const cell of cells) {
        if (!cell.active) continue;
        for (const t of cell.tris) {
          const sp = Math.hypot(t.vx, t.vy);
          if (sp >= MIN_BURST_SPEED) continue;
          const ang = t.seed * Math.PI * 2;
          const dx = Math.cos(ang);
          const dy = Math.sin(ang) * 0.8;
          const add = MIN_BURST_SPEED - sp;
          t.vx += dx * add;
          t.vy += dy * add;
          t.dirX = dx;
          t.dirY = dy;
          t.energy = Math.max(t.energy, 0.6);
        }
      }
    };

    /** Radial shockwave slash across the word. */
    const burstSlash = () => {
      if (!animating) syncScrollOffset();
      const midY = textRect.y + textRect.h * 0.5;
      impulse(textRect.x + textRect.w * 0.28, midY, 52, -26, true);
      impulse(textRect.x + textRect.w * 0.72, midY, -44, 28, true);
      unstickBurst();
    };

    const toCanvas = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      // Map client px into the drawing space (cw x ch) so input stays 1:1 even if the CSS box
      // and the buffer differ for a frame mid-resize.
      const sx = rect.width > 0 && cw > 0 ? cw / rect.width : 1;
      const sy = rect.height > 0 && ch > 0 ? ch / rect.height : 1;
      return { x: (clientX - rect.left) * sx, y: (clientY - rect.top) * sy };
    };

    const pointer = { x: 0, y: 0, t: 0, inside: false };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || reduce) return;
      const { x, y } = toCanvas(e.clientX, e.clientY);
      const now = performance.now();
      let vx = 0;
      let vy = 0;
      if (pointer.inside) {
        const dt = Math.max(8, now - pointer.t);
        vx = clamp(((x - pointer.x) / dt) * 16.67, -85, 85);
        vy = clamp(((y - pointer.y) / dt) * 16.67, -85, 85);
      }
      pointer.x = x;
      pointer.y = y;
      pointer.t = now;
      pointer.inside = true;
      impulse(x, y, vx, vy, false);
    };
    const onLeave = () => {
      pointer.inside = false;
    };

    let press: {
      id: number;
      x: number;
      y: number;
      t: number;
      touch: boolean;
      lx: number;
      ly: number;
      lt: number;
      dragged: number;
    } | null = null;

    const TOUCH_RADIUS = 1.25; // wider than desktop so shards scatter outside the fingertip

    /** Touch poke: a soft ripple centred under the fingertip (not the full-word slash). */
    const touchPoke = (clientX: number, clientY: number, strength: number, vx = 0, vy = 0) => {
      if (reduce) return;
      if (!built) sample();
      const { x, y } = toCanvas(clientX, clientY);
      impulse(x, y, vx, vy, strength >= 1, TOUCH_RADIUS);
    };

    const onDown = (e: PointerEvent) => {
      if (reduce) return;
      const touch = e.pointerType === "touch";
      press = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
        touch,
        lx: e.clientX,
        ly: e.clientY,
        lt: performance.now(),
        dragged: 0,
      };
      // Finger down = poke into water: instant soft ripple under the fingertip.
      if (touch) touchPoke(e.clientX, e.clientY, 0.8);
    };

    const onTouchDrag = (e: PointerEvent) => {
      if (!press || !press.touch || press.id !== e.pointerId || reduce) return;
      const now = performance.now();
      const dx = e.clientX - press.lx;
      const dy = e.clientY - press.ly;
      const step = Math.hypot(dx, dy);
      if (step < 2) return;
      const dt = Math.max(8, now - press.lt);
      press.dragged += step;
      const vx = clamp((dx / dt) * 16.67, -85, 85);
      const vy = clamp((dy / dt) * 16.67, -85, 85);
      press.lx = e.clientX;
      press.ly = e.clientY;
      press.lt = now;
      // Sideways drag = trailing a finger through water: continuous velocity-scaled impulses.
      const hr = h1.getBoundingClientRect();
      if (e.clientY < hr.top - 20 || e.clientY > hr.bottom + 20) return;
      const { x, y } = toCanvas(e.clientX, e.clientY);
      if (!built) sample();
      impulse(x, y, vx, vy, false, TOUCH_RADIUS);
    };

    const onUp = (e: PointerEvent) => {
      if (!press || press.id !== e.pointerId) return;
      const p = press;
      press = null;
      const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y);
      const dt = performance.now() - p.t;
      if (reduce) return;
      const hr = h1.getBoundingClientRect();
      const inside =
        e.clientX >= hr.left && e.clientX <= hr.right && e.clientY >= hr.top && e.clientY <= hr.bottom;
      if (p.touch) {
        // Quick tap: slightly fuller ripple at the fingertip. Drags already trailed impulses.
        if (dist < 10 && p.dragged < 12 && dt < 500 && inside) touchPoke(e.clientX, e.clientY, 1);
        return;
      }
      if (dist >= 6 || !inside) return;
      if (!built) sample();
      burstSlash();
    };
    const onCancel = () => {
      // iOS/Android took over for a vertical scroll: stop tracking, let the ripple settle on its own.
      press = null;
    };

    // ---------- Physics ----------
    const step = (dtSec: number) => {
      const dt = clamp(dtSec * 60, 0.15, 2.2);
      const k = 0.046;
      const damp = Math.pow(0.84, dt);
      const rotDamp = Math.pow(0.86, dt);
      let any = false;
      for (const cell of cells) {
        if (!cell.active) continue;
        let moving = false;
        for (const t of cell.tris) {
          const sk = k * (0.78 + t.seed * 0.52);
          t.vx = (t.vx - t.px * sk * dt) * damp;
          t.vy = (t.vy - t.py * sk * dt) * damp;
          t.vz = (t.vz - t.pz * sk * 0.95 * dt) * damp;
          t.px += t.vx * dt;
          t.py += t.vy * dt;
          t.pz += t.vz * dt;
          t.vrx = (t.vrx - t.rx * sk * 1.35 * dt) * rotDamp;
          t.vry = (t.vry - t.ry * sk * 1.35 * dt) * rotDamp;
          t.vrz = (t.vrz - t.rz * sk * 1.35 * dt) * rotDamp;
          t.rx += t.vrx * dt;
          t.ry += t.vry * dt;
          t.rz += t.vrz * dt;
          t.stretch *= Math.pow(0.91, dt);
          const disp = Math.hypot(t.px, t.py, t.pz * 0.4);
          const vel = Math.hypot(t.vx, t.vy, t.vz * 0.4);
          t.energy = Math.max(t.energy * Math.pow(0.94, dt), clamp(disp / 85 + vel / 22, 0, 1));
          const rest =
            disp < 0.16 &&
            vel < 0.09 &&
            Math.abs(t.rx) < 0.0025 &&
            Math.abs(t.ry) < 0.0025 &&
            Math.abs(t.rz) < 0.0025 &&
            t.energy < 0.009;
          if (rest) {
            t.px = t.py = t.pz = t.vx = t.vy = t.vz = 0;
            t.rx = t.ry = t.rz = t.vrx = t.vry = t.vrz = 0;
            t.stretch = 0;
            t.energy = 0;
          } else {
            moving = true;
          }
        }
        if (moving) any = true;
        else cell.active = false;
      }
      active = any;
    };

    // ---------- Rendering ----------
    const writeTri = (ptr: number, cell: Cell, t: Tri, ribbon: boolean) => {
      const cX = Math.cos(t.rx), sX = Math.sin(t.rx);
      const cY = Math.cos(t.ry), sY = Math.sin(t.ry);
      const cZ = Math.cos(t.rz), sZ = Math.sin(t.rz);
      const wildScale = 0.72 + WILD * 0.45;
      const offX = ribbon ? -t.dirY * (8 + t.seed * 10) + t.dirX * 14 : 0;
      const offY = ribbon ? t.dirX * (8 + t.seed * 10) + t.dirY * 14 : 0;
      const bx = cell.cx + t.ox + t.px + offX;
      const by = cell.cy + t.oy + t.py + offY;
      const vx = cw / 2 + bx;
      const vy = ch / 2 + by;
      // Short bevels (not needles) and keep spikes inside the viewport so no edge ever cuts a shard.
      const spikeCap = Math.max(0, Math.min(vx, cw - vx, vy, ch - vy) - 3);
      const spikeMul = Math.min(
        t.stretch * (ribbon ? 1.3 : 1) * (0.85 + t.seed * 1.15) * 14 * wildScale,
        spikeCap,
      );
      for (let v = 0; v < 3; v++) {
        let lx = t.lx[v] * (ribbon ? 0.28 : 1);
        let ly = t.ly[v] * (ribbon ? 0.28 : 1);
        if (v === t.spike && spikeMul > 0.02) {
          lx += t.dirX * spikeMul;
          ly += t.dirY * spikeMul;
        }
        const x1 = lx * cZ - ly * sZ;
        const y1 = lx * sZ + ly * cZ;
        const x2 = x1 * cY;
        const z2 = -x1 * sY;
        const y3 = y1 * cX - z2 * sX;
        const z3 = y1 * sX + z2 * cX;
        pool[ptr++] = bx + x2;
        pool[ptr++] = by + y3;
        pool[ptr++] = t.pz + z3;
        pool[ptr++] = t.u[v];
        pool[ptr++] = t.v[v];
        pool[ptr++] = ribbon ? Math.min(1, t.energy * 1.12) : t.energy;
        pool[ptr++] = ribbon ? (t.seed + 0.37) % 1 : t.seed;
        pool[ptr++] = ribbon ? 0 : t.dark;
        pool[ptr++] = v === 0 ? 1 : 0;
        pool[ptr++] = v === 1 ? 1 : 0;
      }
      return ptr;
    };

    const renderShardsGL = () => {
      const g = gl;
      if (!g || !prog || !buf) return;
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      let ptr = 0;
      let tris = 0;
      for (const c of cells) {
        if (!c.active) continue;
        for (const t of c.tris) {
          if (tris >= MAX_TRIS - 2) break;
          ptr = writeTri(ptr, c, t, false);
          tris++;
          if (t.ribbon > 0.5 && t.energy > 0.32 && tris < MAX_TRIS) {
            ptr = writeTri(ptr, c, t, true);
            tris++;
          }
        }
      }
      if (!tris) return;
      g.useProgram(prog);
      g.bindBuffer(g.ARRAY_BUFFER, buf);
      g.bufferSubData(g.ARRAY_BUFFER, 0, pool.subarray(0, ptr));
      g.uniform2f(uni.uResolution, cw, ch);
      g.uniform2f(uni.uBacking, glCanvas.width, glCanvas.height);
      g.uniform1f(uni.uFade, EDGE_FADE * dpr);
      g.uniform1f(uni.uFocal, Math.max(760, cw * 0.9));
      g.uniform1f(uni.uTime, elapsed);
      g.uniform1f(uni.uStyle, shaderStyle === "iridescent" ? 1 : 0);
      g.uniform3fv(uni.uText, colors.text);
      g.uniform3fv(uni.uAccent, colors.accent);
      g.uniform3fv(uni.uBg, colors.bg);
      g.uniform3fv(uni.uOpp, tones.opp);
      g.uniform3fv(uni.uWarm, tones.warm);
      g.uniform3fv(uni.uCool, tones.cool);
      g.uniform3fv(uni.uRim, tones.rim);
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, tex);
      g.uniform1i(uni.uTex, 0);
      g.drawArrays(g.TRIANGLES, 0, tris * 3);
    };

    const rgba = (c: RGB, a = 1) =>
      "rgba(" + Math.round(c[0] * 255) + "," + Math.round(c[1] * 255) + "," + Math.round(c[2] * 255) + "," + a + ")";

    const renderShards2D = () => {
      const ctx = shardCanvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, shardCanvas.width, shardCanvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const focal = Math.max(760, cw * 0.9);
      for (const c of cells) {
        if (!c.active) continue;
        for (const t of c.tris) {
          const spike = t.stretch * 24 * (0.85 + t.seed);
          ctx.beginPath();
          for (let v = 0; v < 3; v++) {
            let lx = t.lx[v];
            let ly = t.ly[v];
            if (v === t.spike && spike > 0.2) {
              lx += t.dirX * spike;
              ly += t.dirY * spike;
            }
            const x1 = lx * Math.cos(t.rz) - ly * Math.sin(t.rz);
            const y1 = lx * Math.sin(t.rz) + ly * Math.cos(t.rz);
            const x2 = x1 * Math.cos(t.ry);
            const z2 = -x1 * Math.sin(t.ry);
            const y3 = y1 * Math.cos(t.rx) - z2 * Math.sin(t.rx);
            const z3 = y1 * Math.sin(t.rx) + z2 * Math.cos(t.rx);
            const s = focal / Math.max(140, focal - (t.pz + z3));
            const sx = cw / 2 + (c.cx + t.ox + t.px + x2) * s;
            const sy = ch / 2 + (c.cy + t.oy + t.py + y3) * s;
            if (v === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          const e = clamp(t.energy, 0, 1);
          const pick = ((t.seed * 3.71 + (t.dark > 0.5 ? 0.41 : 0)) % 1 + 1) % 1;
          const tone: RGB =
            shaderStyle === "iridescent"
              ? colors.text
              : pick < 0.25
                ? colors.text
                : pick < 0.5
                  ? tones.opp
                  : pick < 0.75
                    ? tones.warm
                    : tones.cool;
          const amt = 0.85 * e;
          ctx.fillStyle = rgba(colors.text.map((v, i) => v + (tone[i] - v) * amt) as RGB, 0.98);
          ctx.fill();
          if (e > 0.15) {
            ctx.strokeStyle = rgba(tones.rim, 0.8 * e);
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      // Edge fade to match the WebGL path.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const fw = EDGE_FADE * dpr;
      const W = shardCanvas.width;
      const H = shardCanvas.height;
      ctx.globalCompositeOperation = "destination-in";
      const band = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(0,0,0,1)");
        ctx.fillStyle = g;
        ctx.fillRect(rx, ry, rw, rh);
      };
      band(0, 0, 0, fw, 0, 0, W, fw);
      band(0, H, 0, H - fw, 0, H - fw, W, fw);
      band(0, 0, fw, 0, 0, 0, fw, H);
      band(W, 0, W - fw, 0, W - fw, 0, fw, H);
      ctx.globalCompositeOperation = "source-over";
    };

    const drawFrame = () => {
      if (gl) renderShardsGL();
      else renderShards2D();
      const shards = gl ? glCanvas : shardCanvas;

      // Resting glyphs with active cells cut out.
      out.setTransform(1, 0, 0, 1, 0, 0);
      out.clearRect(0, 0, canvas.width, canvas.height);
      const r = textRect;
      out.imageSmoothingEnabled = true;
      out.imageSmoothingQuality = "high";
      out.drawImage(
        textCanvas,
        Math.round(r.x * dpr),
        Math.round(r.y * dpr),
        Math.round(r.w * dpr),
        Math.round(r.h * dpr),
      );
      for (const cell of cells) {
        if (!cell.active) continue;
        const x0 = Math.floor(cell.x * dpr) - 1;
        const y0 = Math.floor(cell.y * dpr) - 1;
        const x1 = Math.ceil((cell.x + cell.w) * dpr) + 1;
        const y1 = Math.ceil((cell.y + cell.h) * dpr) + 1;
        out.clearRect(x0, y0, x1 - x0, y1 - y0);
      }

      out.drawImage(shards, 0, 0);
    };

    const settle = () => {
      animating = false;
      h1.style.opacity = "";
      canvas.style.opacity = "0";
      out.setTransform(1, 0, 0, 1, 0, 0);
      out.clearRect(0, 0, canvas.width, canvas.height);
      wrap.dataset.shatter = "idle";
      cells.forEach((c) => {
        c.active = false;
      });
      active = false;
    };

    const tick = (now: number) => {
      raf = 0;
      if (disposed || reduce || !visible) return;
      const dt = clamp((now - lastT) / 1000, 0.001, 0.05);
      lastT = now;
      elapsed += dt;
      readColors(); // Spray can change mid-burst: prism tones follow live
      step(dt);
      if (!active) {
        settle();
        return; // loop stops completely: zero idle work
      }
      drawFrame();
      raf = requestAnimationFrame(tick);
    };

    function start() {
      if (!canvas || !h1 || !wrap) return;
      if (raf || reduce || !visible || disposed) return;
      if (!animating) {
        syncScrollOffset();
        scrollY0.v = window.scrollY;
        readColors();
        animating = true;
        canvas.style.opacity = "1";
        h1.style.opacity = "0";
        wrap.dataset.shatter = "active";
      }
      lastT = performance.now();
      raf = requestAnimationFrame(tick);
    }

    const stopAll = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      settle();
    };

    if (!reduce) {
      initGL();
      readColors();
    }
    canvas.style.opacity = "0";
    wrap.dataset.shatter = "idle";
    if (reduce) canvas.style.display = "none";

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (!visible && animating) stopAll();
      },
      { rootMargin: "80px" },
    );
    io.observe(h1);

    // Fixed overlay: if the page scrolls mid-burst, cancel and hand back to the real <h1>.
    const scrollY0 = { v: window.scrollY };
    const onScroll = () => {
      if (animating && Math.abs(window.scrollY - scrollY0.v) > 2) stopAll();
      scrollY0.v = window.scrollY;
    };
    const onResize = () => {
      if (animating) stopAll();
      layoutOverlay();
      built = false;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    const rebuildIfResized = () => {
      const w = Math.round(wrap.getBoundingClientRect().width);
      const h = Math.round(canvas.getBoundingClientRect().height);
      // Rebuild on width OR height changes (mobile URL bar show/hide) so the buffer matches the box.
      if (!built || (Math.abs(w - builtWidth) < 1 && Math.abs(h - builtHeight) < 1)) return;
      if (animating) stopAll();
      built = false;
    };
    const ro = new ResizeObserver(rebuildIfResized);
    ro.observe(wrap);
    ro.observe(canvas);
    const vv = window.visualViewport;
    vv?.addEventListener("resize", rebuildIfResized);

    const mo = new MutationObserver(() => {
      const changed = readColors();
      if (!changed) return;
      built = false; // glyph colour changed: re-sample on next interaction
      if (animating) stopAll();
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style", "class", "data-theme"],
    });

    const onMotionChange = () => {
      reduce = motionQuery.matches;
      if (reduce) {
        stopAll();
        canvas.style.display = "none";
      } else {
        canvas.style.display = "block";
        if (!gl) initGL();
      }
    };
    motionQuery.addEventListener("change", onMotionChange);

    document.fonts?.ready
      .then(() => {
        if (!disposed) built = false;
      })
      .catch(() => {});

    const onLost = (e: Event) => {
      e.preventDefault();
      gl = null;
      canvas.dataset.shatterRenderer = "2d";
      if (animating) stopAll();
    };
    const onRestored = () => {
      initGL();
      built = false;
    };
    glCanvas.addEventListener("webglcontextlost", onLost);
    glCanvas.addEventListener("webglcontextrestored", onRestored);

    h1.addEventListener("pointermove", onMove, { passive: true });
    h1.addEventListener("pointermove", onTouchDrag, { passive: true });
    // Vertical swipes stay native page scroll; taps and sideways drags reach the pointer handlers.
    h1.style.touchAction = "pan-y";
    wrap.style.touchAction = "pan-y";
    h1.addEventListener("pointerleave", onLeave, { passive: true });
    h1.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onCancel, { passive: true });

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      h1.style.opacity = "";
      io.disconnect();
      ro.disconnect();
      vv?.removeEventListener("resize", rebuildIfResized);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      mo.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      glCanvas.removeEventListener("webglcontextlost", onLost);
      glCanvas.removeEventListener("webglcontextrestored", onRestored);
      h1.removeEventListener("pointermove", onMove);
      h1.removeEventListener("pointermove", onTouchDrag);
      h1.style.touchAction = "";
      wrap.style.touchAction = "";
      h1.removeEventListener("pointerleave", onLeave);
      h1.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      if (gl) {
        if (tex) gl.deleteTexture(tex);
        if (buf) gl.deleteBuffer(buf);
        if (prog) gl.deleteProgram(prog);
      }
    };
  }, [shaderStyle]);

  return (
    <span ref={wrapRef} className="relative block w-full" data-shatter="idle">
      {children}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute z-[2]"
        style={{ opacity: 0 }}
      />
    </span>
  );
}
