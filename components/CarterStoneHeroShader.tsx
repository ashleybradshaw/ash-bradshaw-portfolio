"use client";

import { Color, Mesh, Program, Renderer, Triangle, Vec2 } from "ogl";
import { useEffect, useRef } from "react";

const vertexShader = /* glsl */ `
attribute vec2 uv;
attribute vec2 position;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`;

/** Live aurora.glsl from Pen node Omvtj. Grain stays in drawing-buffer pixels. */
const fragmentShader = /* glsl */ `
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform vec3 uColor4;
uniform float uGradientAngle;
uniform float uTurbulence;
uniform float uDetail;

const float GRAIN_AMOUNT = 0.04;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float octave(vec2 p, float t) {
  float v = sin(p.x * 3.0 + t);
  v += sin(p.y * 3.7 - t * 0.8);
  v += sin((p.x + p.y) * 2.3 + t * 0.6);
  v += sin(length(p - 0.5) * 6.0 - t);
  return v * 0.25;
}

float fbm(vec2 p, float t) {
  float v = 0.0;
  float amp = 0.65;
  for (int i = 0; i < 3; i++) {
    v += octave(p, t) * amp;
    p *= 2.0;
    t *= 1.2;
    amp *= 0.5;
  }
  return v;
}

float flowField(vec2 p, float t, out float warp) {
  vec2 q = vec2(fbm(p, t), fbm(p + vec2(5.2, 1.3), t));
  vec2 r = vec2(
    fbm(p + 1.8 * q + vec2(1.7, 9.2), t * 0.6),
    fbm(p + 1.8 * q + vec2(8.3, 2.8), t * 0.6)
  );
  warp = length(r);
  return fbm(p + 2.0 * r, t);
}

float ease(float x) {
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

vec3 paletteColor(float t) {
  float seg = fract(t) * 4.0;
  float f = ease(fract(seg));
  if (seg < 1.0) {
    return mix(uColor1, uColor2, f);
  }
  if (seg < 2.0) {
    return mix(uColor2, uColor3, f);
  }
  if (seg < 3.0) {
    return mix(uColor3, uColor4, f);
  }
  return mix(uColor4, uColor1, f);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;

  float angle = radians(uGradientAngle);
  vec2 dir = vec2(cos(angle), sin(angle));
  float gradient = dot(uv - 0.5, dir) + 0.5;

  float t = uTime * uSpeed;
  vec2 drift = dir * 0.5 * t;
  float warp;
  float flow =
    flowField(uv * uDetail + drift + uGradientAngle, t, warp) * uTurbulence;

  vec3 color = paletteColor(gradient * 0.3 + t + flow);
  color += smoothstep(0.5, 1.4, warp) * 0.18 * vec3(0.9, 0.95, 1.0);
  color *= 0.78 + 0.22 * smoothstep(1.3, 0.0, warp);
  color += (hash(gl_FragCoord.xy) - 0.5) * GRAIN_AMOUNT;

  gl_FragColor = vec4(color, 1.0);
}
`;

function hexToRgb(hex: string): [number, number, number] {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) {
    return [0, 0, 0];
  }
  const n = Number.parseInt(match[1], 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

type CarterStoneHeroShaderProps = {
  className?: string;
  onActiveChange?: (active: boolean) => void;
};

export function CarterStoneHeroShader({
  className = "",
  onActiveChange,
}: CarterStoneHeroShaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let renderer: Renderer;
    try {
      renderer = new Renderer({
        alpha: true,
        antialias: false,
        dpr: Math.min(window.devicePixelRatio || 1, 1.5),
        powerPreference: "low-power",
      });
    } catch {
      onActiveChange?.(false);
      return;
    }

    const gl = renderer.gl;
    if (!gl) {
      onActiveChange?.(false);
      return;
    }
    gl.clearColor(0, 0, 0, 0);

    const canvas = gl.canvas;
    canvas.style.cssText =
      "position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none;opacity:0.5;mix-blend-mode:normal;";
    container.appendChild(canvas);

    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        uResolution: { value: new Vec2(1, 1) },
        uTime: { value: 0 },
        uSpeed: { value: 0.04 },
        uColor1: { value: new Color(...hexToRgb("#000000")) },
        uColor2: { value: new Color(...hexToRgb("#ffffff")) },
        uColor3: { value: new Color(...hexToRgb("#000000")) },
        uColor4: { value: new Color(...hexToRgb("#94918d")) },
        uGradientAngle: { value: 200 },
        uTurbulence: { value: 0.3 },
        uDetail: { value: 0.25 },
      },
    });
    const mesh = new Mesh(gl, { geometry, program });

    let frame = 0;
    let visible = true;
    let running = false;

    const draw = (time: number) => {
      program.uniforms.uTime.value = prefersReducedMotion ? 0 : time * 0.001;
      renderer.render({ scene: mesh });
    };

    const resize = () => {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.setSize(width, height);
      program.uniforms.uResolution.value.set(gl.canvas.width, gl.canvas.height);
      if (prefersReducedMotion) {
        draw(0);
      }
    };

    const update = (time: number) => {
      frame = requestAnimationFrame(update);
      draw(time);
    };

    const start = () => {
      if (running || prefersReducedMotion || !visible) {
        return;
      }
      running = true;
      frame = requestAnimationFrame(update);
    };

    const stop = () => {
      if (!running) {
        return;
      }
      running = false;
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();
    onActiveChange?.(true);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) {
          start();
        } else {
          stop();
        }
      },
      { rootMargin: "80px" },
    );
    intersectionObserver.observe(container);

    if (prefersReducedMotion) {
      draw(0);
    } else {
      start();
    }

    return () => {
      stop();
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      onActiveChange?.(false);
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [onActiveChange]);

  return <div ref={containerRef} className={className} aria-hidden="true" />;
}
