"use client";

import { useEffect, useRef, useState } from "react";
import { useHeroTokens } from "@/components/HeroTokensProvider";

const CREAM = "#FFF9E6";
const HOUSE_BG: Rgb = [1, 14 / 255, 0];

type Direction = "hero-to-cream" | "cream-to-hero";
type Mode = "static" | "webgl";
type Rgb = [number, number, number];

const GL_OPTIONS: WebGLContextAttributes = {
  alpha: false,
  antialias: false,
  depth: false,
  stencil: false,
  premultipliedAlpha: false,
  powerPreference: "low-power",
};

const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}";

const FRAG = `precision mediump float;
uniform vec2 u_resolution;
uniform float u_progress;
uniform vec3 u_top;
uniform vec3 u_bottom;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);float a=hash(i);float b=hash(i+vec2(1.0,0.0));float c=hash(i+vec2(0.0,1.0));float d=hash(i+vec2(1.0,1.0));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p){float v=0.0;float a=0.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.0;a*=0.5;}return v;}
void main(){
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  float eased = u_progress * u_progress * (3.0 - 2.0 * u_progress);
  float edge = mix(0.18, 0.82, eased);
  float n = fbm(vec2(uv.x * 3.2, uv.y * 2.4));
  float front = uv.y + (n - 0.5) * 0.22;
  float cover = 1.0 - smoothstep(edge - 0.2, edge + 0.2, front);
  cover = max(cover, 1.0 - smoothstep(0.0, 0.12, uv.y));
  cover = min(cover, 1.0 - smoothstep(0.88, 1.0, uv.y));
  gl_FragColor = vec4(mix(u_top, u_bottom, cover), 1.0);
}`;

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function measureProgress(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  const windowHeight = window.innerHeight;
  const travel = 0.52 * windowHeight + rect.height;
  const raw = clamp((windowHeight - rect.top) / travel);
  const start = window.innerWidth < 1024 ? 0.14 : 0.32;
  return clamp((raw - start) / (0.98 - start), 0, 0.92);
}

function hexToRgb(hex: string): Rgb {
  const normalized = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return HOUSE_BG;
  }
  const value = Number.parseInt(normalized, 16);
  return [
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255,
  ];
}

function gradient(direction: Direction) {
  const hero = "var(--hero-bg)";
  const top = direction === "hero-to-cream" ? hero : CREAM;
  const bottom = direction === "hero-to-cream" ? CREAM : hero;
  return `linear-gradient(to bottom, ${top} 0%, ${top} 18%, ${bottom} 82%, ${bottom} 100%)`;
}

function compile(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
) {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function FogDivider({
  direction = "hero-to-cream",
}: {
  direction?: Direction;
}) {
  const { tokens } = useHeroTokens();
  const [mode, setMode] = useState<Mode>("static");
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colorsRef = useRef<{ top: Rgb; bottom: Rgb }>({
    top: HOUSE_BG,
    bottom: hexToRgb(CREAM),
  });
  const progressRef = useRef(0);
  const visibleRef = useRef(false);
  const requestDrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    const hero = hexToRgb(tokens.bg);
    const cream = hexToRgb(CREAM);
    colorsRef.current =
      direction === "hero-to-cream"
        ? { top: hero, bottom: cream }
        : { top: cream, bottom: hero };
    requestDrawRef.current();
  }, [direction, tokens.bg]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (media.matches) {
        setMode("static");
        return;
      }
      if (visibleRef.current) {
        setMode("webgl");
        requestDrawRef.current();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries.some((entry) => entry.isIntersecting);
        sync();
      },
      { rootMargin: "200px" },
    );
    observer.observe(root);
    media.addEventListener("change", sync);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (mode !== "webgl") {
      return;
    }

    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const gl = canvas.getContext("webgl", GL_OPTIONS);
    if (!gl) {
      setMode("static");
      return;
    }

    const vertex = compile(gl, gl.VERTEX_SHADER, VERT);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      if (program) gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      setMode("static");
      return;
    }

    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, "a");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      setMode("static");
      return;
    }

    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      setMode("static");
      return;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);

    const resolution = gl.getUniformLocation(program, "u_resolution");
    const progress = gl.getUniformLocation(program, "u_progress");
    const top = gl.getUniformLocation(program, "u_top");
    const bottom = gl.getUniformLocation(program, "u_bottom");

    let dirty = true;
    let raf = 0;
    let scrollFrame = 0;

    const cancelFrame = () => {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const paint = () => {
      if (document.hidden || !visibleRef.current || gl.isContextLost()) {
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(root.clientWidth * dpr));
      const height = Math.max(1, Math.round(root.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        dirty = true;
      }

      if (!dirty) {
        return;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(resolution, canvas.width, canvas.height);
      gl.uniform1f(progress, progressRef.current);
      gl.uniform3fv(top, colorsRef.current.top);
      gl.uniform3fv(bottom, colorsRef.current.bottom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      dirty = false;
    };

    const requestDraw = () => {
      if (raf || document.hidden || !visibleRef.current) {
        return;
      }
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        paint();
      });
    };
    requestDrawRef.current = requestDraw;

    const onScroll = () => {
      if (scrollFrame) {
        return;
      }
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        const next = measureProgress(root);
        if (Math.abs(next - progressRef.current) <= 0.002) {
          return;
        }
        progressRef.current = next;
        dirty = true;
        requestDraw();
      });
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelFrame();
        return;
      }
      dirty = true;
      requestDraw();
    };

    const onLost = (event: Event) => {
      event.preventDefault();
      setMode("static");
    };

    const resizeObserver = new ResizeObserver(() => {
      dirty = true;
      requestDraw();
    });

    progressRef.current = measureProgress(root);
    canvas.addEventListener("webglcontextlost", onLost);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("visibilitychange", onVisibility);
    resizeObserver.observe(root);
    requestDraw();

    return () => {
      requestDrawRef.current = () => {};
      cancelFrame();
      if (scrollFrame) {
        window.cancelAnimationFrame(scrollFrame);
      }
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [mode]);

  return (
    <div
      ref={rootRef}
      data-fog-divider={direction}
      data-fog-mode={mode}
      aria-hidden="true"
      className="pointer-events-none relative -mb-px m-0 h-[clamp(200px,22vw,240px)] min-h-[200px] w-full overflow-hidden p-0"
      style={{ backgroundImage: gradient(direction) }}
    >
      {mode === "webgl" ? (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 block h-full w-full"
        />
      ) : null}
    </div>
  );
}
