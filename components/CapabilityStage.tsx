"use client";

import { useEffect, useRef } from "react";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  PCFShadowMap,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import {
  paletteKey,
  readCapabilityPalette,
  type CapabilityPalette,
} from "@/lib/capability/palette";
import { createStudioEnvironment } from "@/lib/capability/studio";
import { createStructureScene } from "@/lib/capability/structureScene";
import { disposeRenderer } from "@/lib/capability/dispose";

export type CapabilityIllustration = "structure";

type CapabilityStageProps = {
  illustration?: CapabilityIllustration;
  className?: string;
  onReady?: () => void;
  onUnavailable?: () => void;
};

const COLOUR_MS = 350;
const MOTION_S = 3;
const PLAY_THRESHOLD = 0.35;

function lerpPalette(
  from: CapabilityPalette,
  to: CapabilityPalette,
  t: number,
): CapabilityPalette {
  const mix = (a: string, b: string) => {
    const parse = (hex: string) => {
      const n = Number.parseInt(hex.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
    };
    const fa = parse(a);
    const fb = parse(b);
    const channel = (i: number) =>
      Math.round(fa[i] + (fb[i] - fa[i]) * t)
        .toString(16)
        .padStart(2, "0");
    return `#${channel(0)}${channel(1)}${channel(2)}`.toUpperCase();
  };

  return {
    onCream: mix(from.onCream, to.onCream),
    accent: mix(from.accent, to.accent),
    bg: mix(from.bg, to.bg),
    darkClay: mix(from.darkClay, to.darkClay),
    midClay: mix(from.midClay, to.midClay),
    paleClay: mix(from.paleClay, to.paleClay),
    baseClay: mix(from.baseClay, to.baseClay),
    glassAttenuation: mix(from.glassAttenuation, to.glassAttenuation),
    glassCore: mix(from.glassCore, to.glassCore),
    shadow: mix(from.shadow, to.shadow),
    plinth: mix(from.plinth, to.plinth),
    rail: mix(from.rail, to.rail),
    accentSatin: mix(from.accentSatin, to.accentSatin),
    pip: mix(from.pip, to.pip),
    brightSpray: mix(from.brightSpray, to.brightSpray),
    wallCream: mix(from.wallCream, to.wallCream),
  };
}

function supportsWebGL2() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

export function CapabilityStage({
  illustration = "structure",
  className = "",
  onReady,
  onUnavailable,
}: CapabilityStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }

    if (!supportsWebGL2()) {
      onUnavailable?.();
      return;
    }

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
        premultipliedAlpha: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      onUnavailable?.();
      return;
    }

    if (!renderer.capabilities.isWebGL2) {
      renderer.dispose();
      onUnavailable?.();
      return;
    }

    const canvas = renderer.domElement;
    canvas.style.cssText =
      "position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none;";
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.capabilityCanvas = illustration;
    host.appendChild(canvas);

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.transmissionResolutionScale = window.matchMedia("(pointer: coarse)")
      .matches
      ? 0.6
      : 1;

    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
    const studio = createStudioEnvironment(renderer);
    scene.environment = studio.texture;
    scene.environmentIntensity = 0.78;

    const hemi = new HemisphereLight("#FFF8EA", "#D9CBB0", 0.96);
    const key = new DirectionalLight("#FFF6E8", 1.38);
    key.position.set(4.2, 7.4, 3.6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 24;
    key.shadow.camera.left = -7;
    key.shadow.camera.right = 7;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -7;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    const fill = new DirectionalLight("#F0E2C8", 0.42);
    fill.position.set(-4.5, 3.2, -2.4);
    const ambient = new AmbientLight("#FFF9E6", 0.28);
    scene.add(hemi, key, fill, ambient);

    let palette = readCapabilityPalette();
    let paletteFrom = palette;
    let paletteTarget = palette;
    let paletteMix = 1;
    let lastKey = paletteKey(palette);

    const illustrationHandle = createStructureScene(scene, palette);

    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = false;
    let entered = false;
    let playing = false;
    let motionTime = 0;
    let playStarted = 0;
    let colourStarted = 0;
    let pausedAt = 0;
    let reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const nextW = Math.max(1, host.clientWidth);
      const nextH = Math.max(1, host.clientHeight);
      if (nextW === width && nextH === height) {
        return;
      }
      width = nextW;
      height = nextH;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      illustrationHandle.frameCamera(camera, width, height);
      draw();
    };

    const draw = () => {
      renderer.render(scene, camera);
    };

    const syncHostDataset = (current: CapabilityPalette) => {
      host.dataset.capabilityDark = current.darkClay;
      host.dataset.capabilityAccent = current.accent;
      host.dataset.capabilityOnCream = current.onCream;
    };

    const kick = () => {
      if (!raf && visible) {
        raf = requestAnimationFrame(tick);
      }
    };

    const stop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const markVisible = (next: boolean) => {
      const now = performance.now();
      if (next && !visible && pausedAt) {
        const slept = now - pausedAt;
        playStarted += slept;
        colourStarted += slept;
        pausedAt = 0;
      }
      visible = next;
      if (visible) {
        draw();
        if (playing || paletteMix < 1) {
          kick();
        }
      } else {
        pausedAt = now;
        stop();
      }
    };

    const play = () => {
      if (reduce || playing) {
        return;
      }
      playing = true;
      motionTime = 0;
      playStarted = performance.now();
      host.dataset.capabilityMotion = "playing";
      kick();
    };

    const tick = (now: number) => {
      raf = 0;
      if (!visible) {
        return;
      }

      let moving = false;

      if (paletteMix < 1) {
        paletteMix = reduce ? 1 : Math.min(1, (now - colourStarted) / COLOUR_MS);
        const mixed = lerpPalette(paletteFrom, paletteTarget, paletteMix);
        illustrationHandle.applyPalette(mixed);
        palette = mixed;
        syncHostDataset(mixed);
        if (paletteMix < 1) {
          moving = true;
        }
      }

      if (playing && !reduce) {
        motionTime = Math.min(MOTION_S, (now - playStarted) / 1000);
        illustrationHandle.setMotion(motionTime);
        if (motionTime >= MOTION_S) {
          playing = false;
          illustrationHandle.rest();
          host.dataset.capabilityMotion = "rest";
        } else {
          moving = true;
        }
      }

      draw();

      if (moving) {
        raf = requestAnimationFrame(tick);
      }
    };

    const retheme = () => {
      const next = readCapabilityPalette();
      const keyName = paletteKey(next);
      if (keyName === lastKey) {
        return;
      }
      lastKey = keyName;
      paletteFrom = palette;
      paletteTarget = next;
      if (!visible || reduce) {
        paletteMix = 1;
        palette = next;
        illustrationHandle.applyPalette(next);
        syncHostDataset(next);
        draw();
        return;
      }
      paletteMix = 0;
      colourStarted = performance.now();
      kick();
    };

    const enter = () => {
      if (entered) {
        return;
      }
      entered = true;
      if (reduce) {
        illustrationHandle.rest();
        draw();
        host.dataset.capabilityMotion = "rest";
        return;
      }
      play();
    };

    const onPointerReplay = () => {
      play();
    };

    resize();
    illustrationHandle.rest();
    draw();
    syncHostDataset(palette);
    host.dataset.capabilityReady = "true";
    host.dataset.capabilityMotion = "rest";
    host.dataset.capabilityMeshes = String(illustrationHandle.meshCount);
    onReady?.();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    const tokenObserver = new MutationObserver(retheme);
    tokenObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style", "class", "data-accent-light"],
    });

    let playObserver: IntersectionObserver | null = null;
    let visObserver: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      playObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.intersectionRatio >= PLAY_THRESHOLD)) {
            visible = true;
            enter();
            playObserver?.disconnect();
          }
        },
        { threshold: [0, PLAY_THRESHOLD, 1] },
      );
      playObserver.observe(host);

      visObserver = new IntersectionObserver((entries) => {
        markVisible(entries.some((entry) => entry.isIntersecting));
      });
      visObserver.observe(host);
    } else {
      markVisible(true);
      enter();
    }

    const motionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onReduceChange = () => {
      reduce = motionMedia.matches;
      if (reduce) {
        playing = false;
        illustrationHandle.rest();
        host.dataset.capabilityMotion = "rest";
        draw();
        if (paletteMix >= 1) {
          stop();
        }
      }
    };
    motionMedia.addEventListener("change", onReduceChange);

    host.addEventListener("pointerenter", onPointerReplay);
    host.addEventListener("pointerup", onPointerReplay);

    return () => {
      stop();
      playObserver?.disconnect();
      visObserver?.disconnect();
      resizeObserver.disconnect();
      tokenObserver.disconnect();
      motionMedia.removeEventListener("change", onReduceChange);
      host.removeEventListener("pointerenter", onPointerReplay);
      host.removeEventListener("pointerup", onPointerReplay);
      illustrationHandle.dispose();
      studio.dispose();
      scene.environment = null;
      if (host.contains(canvas)) {
        host.removeChild(canvas);
      }
      disposeRenderer(renderer);
    };
  }, [illustration, onReady, onUnavailable]);

  return (
    <div
      ref={hostRef}
      className={`absolute inset-0 cursor-pointer ${className}`.trim()}
      data-capability-stage={illustration}
      aria-hidden="true"
    />
  );
}
