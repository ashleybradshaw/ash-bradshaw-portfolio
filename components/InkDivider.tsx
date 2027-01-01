"use client";

import { Mesh, Program, Renderer, Triangle, Vec2, Vec3 } from "ogl";
import { useEffect, useRef, useState } from "react";
import { hexToRgb, mixHex } from "@/lib/accessibleColorPair";

const vertexShader = /* glsl */ `
attribute vec2 uv;
attribute vec2 position;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`;

const fragmentShader = /* glsl */ `
precision highp float;

uniform vec2 uSize;
uniform float uProgress;
uniform float uTravel;
uniform float uVelocity;
uniform float uInvert;
uniform float uSeed;
uniform float uEdgeRatio;
uniform vec3 uCream;
uniform vec3 uRim;

varying vec2 vUv;

const float EDGE_MARGIN = 6.0;
const float RIM_WIDTH = 14.0;
const float RIM_ALPHA = 0.78;
const float GHOST_TINT = 0.10;
const float TOOTH_AMOUNT = 0.015;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v / 0.875;
}

float fbm4(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v / 0.9375;
}

// WebGL1 has no built-in tanh; ogl falls back to WebGL1 when WebGL2 is missing.
float tanh1(float x) {
  float e = exp(2.0 * clamp(x, -10.0, 10.0));
  return (e - 1.0) / (e + 1.0);
}

void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  if (uInvert > 0.5) {
    px.y = uSize.y - px.y;
  }

  float edge = uSize.y * uEdgeRatio;
  float down = max(uSize.y - edge - EDGE_MARGIN, 1.0);
  float up = max(edge - EDGE_MARGIN, 1.0);
  vec2 seed = vec2(uSeed, uSeed * 0.37);

  vec2 q = (px + uTravel * vec2(0.08, 0.47)) / 300.0 + seed;
  vec2 w = vec2(fbm3(q), fbm3(q + vec2(5.2, 1.3)));
  float lobes = fbm4(q * 1.2 + 2.2 * w);
  float fray = fbm4(px / 24.0 + 3.0 * w + seed);
  float runs = pow(
    fbm3(vec2(px.x / 26.0, (px.y - uTravel * 0.16) / 140.0) + seed),
    3.0
  );
  float g = (lobes - 0.42) * 2.8 + (fray - 0.5) * 0.35 + runs * 0.9;

  float spread =
    smoothstep(0.0, 0.72, uProgress) + min(abs(uVelocity) / 3000.0, 0.35);
  float reach = g > 0.0
    ? down * tanh1(g * spread * 0.9)
    : -up * tanh1(-g * spread * 0.5);

  vec2 qGhost =
    (px + uTravel * vec2(0.035, 0.19)) / 360.0 + seed * 1.31 + vec2(4.7, 1.9);
  vec2 wGhost = vec2(fbm3(qGhost), fbm3(qGhost + vec2(5.2, 1.3)));
  float lobesGhost = fbm4(qGhost * 0.92 + 1.7 * wGhost);
  float frayGhost = fbm4(px / 36.0 + 2.1 * wGhost + seed * 0.6);
  float gGhost = (lobesGhost - 0.40) * 2.5 + (frayGhost - 0.5) * 0.3;
  float ghostMul = mix(1.55, 1.75, lobesGhost);
  float ghostField = gGhost > 0.0 ? down * tanh1(gGhost * spread * 0.72) : 0.0;
  float ghostReach = down * tanh1(
    max(ghostField, max(reach, 0.0) * ghostMul) / max(down, 1.0)
  );

  float d = px.y - edge;
  float s = d - reach;
  float soft = max(
    (0.8 + min(abs(uVelocity) * 0.004, 8.0)) * smoothstep(0.0, 0.03, uProgress),
    0.001
  );
  float creamAlpha = smoothstep(-soft, soft, s);
  float rim = (1.0 - creamAlpha) * (1.0 - smoothstep(0.0, RIM_WIDTH, max(-s, 0.0)));
  float rimAlpha = RIM_ALPHA * rim;

  float ghostSoft = soft * 3.4 + 7.0;
  float sGhost = d - ghostReach;
  float ghostMask =
    creamAlpha * (1.0 - smoothstep(-ghostSoft, ghostSoft, sGhost));
  creamAlpha = clamp(creamAlpha - GHOST_TINT * ghostMask, 0.0, 1.0);

  float boundary = 1.0 - smoothstep(0.0, max(soft * 2.4, 2.0), abs(s));
  float ghostEdge = 1.0 - smoothstep(0.0, ghostSoft, abs(sGhost));
  float wetMask = max(max(rim, ghostMask), max(boundary, ghostEdge * creamAlpha));
  float tooth = (hash(px * 1.85 + seed * 3.1) - 0.5) * 2.0;
  creamAlpha = clamp(creamAlpha + tooth * TOOTH_AMOUNT * wetMask, 0.0, 1.0);
  rimAlpha *= 1.0 + tooth * TOOTH_AMOUNT * wetMask;

  vec3 rgb = uCream * creamAlpha;
  float alpha = creamAlpha;
  // Composite the Spray-tinted rim over the cream seam.
  rgb = uRim * rimAlpha + rgb * (1.0 - rimAlpha);
  alpha = rimAlpha + alpha * (1.0 - rimAlpha);
  gl_FragColor = vec4(rgb, alpha);
}
`;

const CREAM: [number, number, number] = [1.0, 0.9765, 0.902];
const HOUSE_BG = "#FFF9E6";
const HOUSE_TEXT = "#171512";
const DIVIDER_MIX = 0.15;
const VELOCITY_CLAMP = 4000;
const VELOCITY_SNAP = 2;

function parseCssColor(value: string, fallback: string) {
  const trimmed = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) {
    return trimmed;
  }
  const toHex = (channel: number) =>
    Math.round(channel).toString(16).padStart(2, "0");
  const rgb = trimmed.match(
    /^rgba?\(\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*[, ]\s*([\d.]+)/i,
  );
  if (rgb) {
    return `#${toHex(Number(rgb[1]))}${toHex(Number(rgb[2]))}${toHex(Number(rgb[3]))}`;
  }
  const srgb = trimmed.match(
    /^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i,
  );
  if (srgb) {
    return `#${toHex(Number(srgb[1]) * 255)}${toHex(Number(srgb[2]) * 255)}${toHex(Number(srgb[3]) * 255)}`;
  }
  return fallback;
}

function unitRgb(hex: string): [number, number, number] {
  const { r, g, b } = hexToRgb(hex);
  return [r / 255, g / 255, b / 255];
}

/** Rim colour follows the live Spray pair: 15% text mixed into the Spray band. */
function readDividerRim(): [number, number, number] {
  const styles = getComputedStyle(document.documentElement);
  const bg = parseCssColor(styles.getPropertyValue("--hero-bg"), HOUSE_BG);
  const text = parseCssColor(styles.getPropertyValue("--hero-text"), HOUSE_TEXT);
  const surface = parseCssColor(
    styles.getPropertyValue("--hero-surface"),
    mixHex(text, bg, 0.06),
  );
  return unitRgb(mixHex(text, surface, DIVIDER_MIX));
}

export type InkDividerDirection = "hero-to-cream" | "cream-to-hero";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function capDpr() {
  return Math.min(
    window.devicePixelRatio || 1,
    window.innerWidth < 768 ? 1.25 : 1.5,
  );
}

function readEdgeRatio() {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue("--ink-edge-ratio")
    .trim();
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) && value > 0.05 && value < 0.9 ? value : 0.42;
}

function canCreateWebGL() {
  try {
    const probe = document.createElement("canvas");
    return Boolean(probe.getContext("webgl2") || probe.getContext("webgl"));
  } catch {
    return false;
  }
}

function measureTravel(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  const viewHeight = window.innerHeight;
  const travel = viewHeight - rect.top;
  const progress = clamp(travel / (viewHeight + rect.height), 0, 1);
  return { travel, progress };
}

export function InkDivider({
  direction = "hero-to-cream",
}: {
  direction?: InkDividerDirection;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglActive, setWebglActive] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let teardown: (() => void) | undefined;
    let loseContext: (() => void) | undefined;
    let canvas: HTMLCanvasElement | undefined;
    let paused = false;
    let drawFrame: (() => void) | undefined;
    let haltLoop: (() => void) | undefined;

    const setActive = (active: boolean) => {
      if (!disposed) {
        setWebglActive(active);
      }
    };

    const pauseWebGL = () => {
      paused = true;
      haltLoop?.();
      if (canvas) {
        canvas.style.visibility = "hidden";
      }
      setActive(false);
    };

    const resumeWebGL = () => {
      paused = false;
      if (canvas) {
        canvas.style.visibility = "visible";
      }
      drawFrame?.();
      setActive(true);
    };

    const startWebGL = () => {
      if (teardown || media.matches || !canCreateWebGL()) {
        setActive(false);
        return;
      }

      let renderer: Renderer;
      try {
        renderer = new Renderer({
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          powerPreference: "low-power",
          dpr: capDpr(),
        });
      } catch {
        setActive(false);
        return;
      }

      const gl = renderer.gl;
      if (!gl) {
        setActive(false);
        return;
      }
      gl.clearColor(0, 0, 0, 0);

      canvas = gl.canvas;
      canvas.style.cssText =
        "position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none;";
      container.appendChild(canvas);

      const geometry = new Triangle(gl);
      const program = new Program(gl, {
        vertex: vertexShader,
        fragment: fragmentShader,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uSize: { value: new Vec2(1, 1) },
          uProgress: { value: 0 },
          uTravel: { value: 0 },
          uVelocity: { value: 0 },
          uInvert: { value: direction === "cream-to-hero" ? 1 : 0 },
          uSeed: { value: direction === "cream-to-hero" ? 37.4 : 0.0 },
          uEdgeRatio: { value: readEdgeRatio() },
          uCream: { value: new Vec3(...CREAM) },
          uRim: { value: new Vec3(...readDividerRim()) },
        },
      });
      if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
        if (container.contains(canvas)) {
          container.removeChild(canvas);
        }
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        canvas = undefined;
        setActive(false);
        return;
      }
      const mesh = new Mesh(gl, { geometry, program });

      let frame = 0;
      let running = false;
      let visible = true;
      let velocity = 0;
      let lastScrollY = window.scrollY;
      let lastTime = performance.now();

      const draw = () => {
        if (paused) {
          return;
        }
        const { travel, progress } = measureTravel(container);
        program.uniforms.uTravel.value = travel;
        program.uniforms.uProgress.value = progress;
        program.uniforms.uVelocity.value = velocity;
        program.uniforms.uRim.value.set(...readDividerRim());
        program.uniforms.uEdgeRatio.value = readEdgeRatio();
        renderer.render({ scene: mesh });
      };
      drawFrame = draw;

      const stopLoop = () => {
        if (frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        running = false;
      };
      haltLoop = stopLoop;

      const tick = (time: number) => {
        frame = 0;
        if (!visible || paused) {
          running = false;
          velocity = 0;
          return;
        }

        const dt = Math.max((time - lastTime) / 1000, 1 / 120);
        const scrollY = window.scrollY;
        const speed = clamp(
          (scrollY - lastScrollY) / dt,
          -VELOCITY_CLAMP,
          VELOCITY_CLAMP,
        );
        lastScrollY = scrollY;
        lastTime = time;
        velocity += (speed - velocity) * 0.3;
        if (Math.abs(velocity) < VELOCITY_SNAP) {
          velocity = 0;
        }

        draw();

        if (velocity !== 0) {
          frame = requestAnimationFrame(tick);
          return;
        }

        running = false;
      };

      const startLoop = () => {
        if (running || !visible || paused || media.matches) {
          return;
        }
        running = true;
        lastScrollY = window.scrollY;
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      };

      const resize = () => {
        renderer.dpr = capDpr();
        const width = Math.max(1, container.clientWidth);
        const height = Math.max(1, container.clientHeight);
        renderer.setSize(width, height);
        program.uniforms.uSize.value.set(width, height);
        if (visible) {
          draw();
        }
      };

      const onScroll = () => {
        if (!visible || paused) {
          return;
        }
        startLoop();
      };

      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
      resize();

      const intersectionObserver = new IntersectionObserver(
        ([entry]) => {
          visible = Boolean(entry?.isIntersecting);
          if (!visible) {
            stopLoop();
            velocity = 0;
            return;
          }
          draw();
        },
        { rootMargin: "80px" },
      );
      intersectionObserver.observe(container);

      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);

      const paletteObserver = new MutationObserver(() => {
        if (visible) {
          draw();
        }
      });
      paletteObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["style", "data-accent-light"],
      });

      draw();
      setActive(true);

      teardown = () => {
        stopLoop();
        resizeObserver.disconnect();
        intersectionObserver.disconnect();
        paletteObserver.disconnect();
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        if (canvas && container.contains(canvas)) {
          container.removeChild(canvas);
        }
      };

      loseContext = () => {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      };
    };

    const syncMotion = () => {
      if (media.matches) {
        if (teardown) {
          pauseWebGL();
        } else {
          setActive(false);
        }
        return;
      }
      if (teardown) {
        resumeWebGL();
        return;
      }
      startWebGL();
    };

    syncMotion();
    media.addEventListener("change", syncMotion);

    return () => {
      disposed = true;
      media.removeEventListener("change", syncMotion);
      teardown?.();
      teardown = undefined;
      loseContext?.();
      loseContext = undefined;
    };
  }, [direction]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-ink-divider=""
      className="ink-divider relative -mb-px m-0 w-full overflow-hidden p-0 transition-[background-color] duration-[400ms] ease-in-out"
      style={{
        backgroundColor: "var(--hero-surface)",
        color: "var(--hero-divider)",
      }}
    >
      {webglActive ? null : (
        <div
          className={
            direction === "hero-to-cream"
              ? "ink-divider-fallback absolute inset-x-0 bottom-0 bg-[#FFF9E6]"
              : "ink-divider-fallback absolute inset-x-0 top-0 bg-[#FFF9E6]"
          }
        />
      )}
    </div>
  );
}
