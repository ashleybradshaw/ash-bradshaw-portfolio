"use client";

import { Mesh, Program, Renderer, Triangle, Vec2 } from "ogl";
import { useEffect, useRef, useState } from "react";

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

uniform float uTime;
uniform vec2 uResolution;
uniform float uHover;
uniform vec2 uPointer;

varying vec2 vUv;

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

float brush(vec2 uv) {
  float grain = noise(vec2(uv.x * 14.0, uv.y * 86.0));
  float weave = noise(vec2(uv.x * 3.4 + 8.1, uv.y * 42.0));
  return grain * 0.62 + weave * 0.38;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  float brushed = brush(uv + vec2(uTime * 0.012, 0.0));
  vec3 metal = mix(vec3(0.58, 0.59, 0.60), vec3(0.93, 0.93, 0.91), 0.28 + brushed * 0.62);
  metal *= 0.94 + 0.10 * (1.0 - uv.y);

  float wander = 0.5 + 0.42 * sin(uTime * 0.47);
  float specLine = uv.x * 0.72 + uv.y * 0.28 + uPointer.x * 0.08 * uHover;
  float specular = pow(max(0.0, 1.0 - abs(specLine - wander) * 3.4), 10.0);
  metal += vec3(0.22 + 0.10 * uHover) * specular;

  float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  float rim = smoothstep(0.10, 0.0, edge);
  float rimWander = 0.55 + 0.45 * sin(uTime * 0.63 + uv.x * 4.0);
  metal += vec3(0.16) * rim * rimWander;

  float diag = uv.x * aspect * 0.92 + uv.y;
  float travel = fract(uTime * 0.038);
  float centre = mix(-0.15, aspect + 0.85, travel);
  float d = diag - centre;
  float streak = exp(-pow(d * 46.0, 2.0));
  float streakR = exp(-pow((d - 0.010) * 46.0, 2.0));
  float streakB = exp(-pow((d + 0.010) * 46.0, 2.0));
  vec3 prism = vec3(streakR, streak, streakB);
  metal += prism * (0.13 + 0.07 * uHover);

  float vignette = smoothstep(0.78, 0.18, length(p));
  metal *= 0.96 + 0.04 * vignette;

  gl_FragColor = vec4(clamp(metal, 0.0, 1.0), 1.0);
}
`;

function capDpr() {
  return Math.min(window.devicePixelRatio || 1, 1.5);
}

function canCreateWebGL() {
  try {
    const probe = document.createElement("canvas");
    return Boolean(probe.getContext("webgl2") || probe.getContext("webgl"));
  } catch {
    return false;
  }
}

export function LiquidMetalSurface() {
  const hostRef = useRef<HTMLSpanElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    let disposed = false;
    let teardown: (() => void) | undefined;

    const stop = () => {
      teardown?.();
      teardown = undefined;
      if (!disposed) {
        setLive(false);
      }
    };

    const start = () => {
      if (teardown || motion.matches || !canCreateWebGL()) {
        setLive(false);
        return;
      }

      let renderer: Renderer;
      try {
        renderer = new Renderer({
          alpha: false,
          antialias: false,
          dpr: capDpr(),
          powerPreference: "low-power",
          depth: false,
        });
      } catch {
        setLive(false);
        return;
      }

      const gl = renderer.gl;
      if (!gl) {
        setLive(false);
        return;
      }

      const canvas = gl.canvas;
      canvas.style.cssText =
        "position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none;border-radius:4px;";
      host.appendChild(canvas);

      const geometry = new Triangle(gl);
      const program = new Program(gl, {
        vertex: vertexShader,
        fragment: fragmentShader,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uResolution: { value: new Vec2(1, 1) },
          uHover: { value: 0 },
          uPointer: { value: new Vec2(0.5, 0.5) },
        },
      });

      if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
        if (host.contains(canvas)) {
          host.removeChild(canvas);
        }
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        setLive(false);
        return;
      }

      const mesh = new Mesh(gl, { geometry, program });
      let frame = 0;
      let running = false;
      let visible = true;
      let hoverTarget = 0;
      let hoverValue = 0;
      const startedAt = performance.now();

      const draw = (time: number) => {
        hoverValue += (hoverTarget - hoverValue) * 0.12;
        program.uniforms.uHover.value = hoverValue;
        program.uniforms.uTime.value = (time - startedAt) * 0.001;
        renderer.render({ scene: mesh });
      };

      const stopLoop = () => {
        if (frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        running = false;
      };

      const tick = (time: number) => {
        frame = 0;
        if (!visible || document.hidden || motion.matches) {
          running = false;
          return;
        }
        draw(time);
        frame = requestAnimationFrame(tick);
      };

      const startLoop = () => {
        if (running || !visible || document.hidden || motion.matches) {
          return;
        }
        running = true;
        frame = requestAnimationFrame(tick);
      };

      const resize = () => {
        renderer.dpr = capDpr();
        const width = Math.max(1, host.clientWidth);
        const height = Math.max(1, host.clientHeight);
        renderer.setSize(width, height);
        program.uniforms.uResolution.value.set(width, height);
        draw(performance.now());
      };

      const onVisibility = () => {
        if (document.hidden) {
          stopLoop();
          return;
        }
        if (visible) {
          startLoop();
        }
      };

      const button = host.closest("button");
      const onPointerEnter = () => {
        if (hoverQuery.matches) {
          hoverTarget = 1;
        }
      };
      const onPointerLeave = () => {
        hoverTarget = 0;
        program.uniforms.uPointer.value.set(0.5, 0.5);
      };
      const onPointerMove = (event: PointerEvent) => {
        if (!hoverQuery.matches || event.pointerType !== "mouse") {
          return;
        }
        const rect = host.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) {
          return;
        }
        program.uniforms.uPointer.value.set(
          (event.clientX - rect.left) / rect.width,
          1 - (event.clientY - rect.top) / rect.height,
        );
      };

      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
      resize();

      const intersectionObserver = new IntersectionObserver(
        ([entry]) => {
          visible = Boolean(entry?.isIntersecting);
          if (!visible) {
            stopLoop();
            return;
          }
          draw(performance.now());
          startLoop();
        },
        { rootMargin: "40px" },
      );
      intersectionObserver.observe(host);

      document.addEventListener("visibilitychange", onVisibility);
      button?.addEventListener("pointerenter", onPointerEnter);
      button?.addEventListener("pointerleave", onPointerLeave);
      button?.addEventListener("pointermove", onPointerMove);

      if (!document.hidden) {
        startLoop();
      }
      setLive(true);

      teardown = () => {
        stopLoop();
        resizeObserver.disconnect();
        intersectionObserver.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        button?.removeEventListener("pointerenter", onPointerEnter);
        button?.removeEventListener("pointerleave", onPointerLeave);
        button?.removeEventListener("pointermove", onPointerMove);
        if (host.contains(canvas)) {
          host.removeChild(canvas);
        }
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      };
    };

    const sync = () => {
      if (motion.matches) {
        stop();
        return;
      }
      if (!teardown) {
        start();
      }
    };

    sync();
    motion.addEventListener("change", sync);

    return () => {
      disposed = true;
      motion.removeEventListener("change", sync);
      stop();
    };
  }, []);

  return (
    <span
      ref={hostRef}
      aria-hidden="true"
      className={`spray-metal-surface${live ? " is-live" : ""}`}
    />
  );
}
