"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Pose } from "@/lib/capabilityIconMotion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import styles from "./CapabilityIcon.module.css";

export type CapabilityIconProps = {
  className?: string;
  /** Playback rate. 1 is the designed tempo. */
  tempo?: number;
  /** Hold the resting pose, as reduced motion does. */
  still?: boolean;
  /** Change this number to play again from the first frame. */
  replay?: number;
};

/** Marks an element as moving and gives it its resting pose for the server render. */
export type Part = (name: string) => {
  "data-part": string;
  transform?: string;
  opacity?: number;
  strokeDashoffset?: string;
};

type IconSpec = {
  name: string;
  /** The moment, in seconds, that reads best when nothing moves. */
  rest: number;
  /** How much faster it runs under the pointer. */
  hoverRate?: number;
  viewBox?: string;
  pose: (t: number) => Pose;
  art: (part: Part) => ReactNode;
};

const MAX_STEP = 0.05;

/** Drawn lines are one dash as long as the path, slid along by its offset. */
const dashOffset = (draw: number | undefined) => (draw === undefined ? undefined : (1 - draw).toFixed(3));

/** Skips values that have not changed, so a part at rest costs no repaint. */
function write(node: SVGElement, name: string, value: string | undefined) {
  if (value !== undefined && node.getAttribute(name) !== value) node.setAttribute(name, value);
}

export function createCapabilityIcon({
  name,
  rest,
  hoverRate = 1,
  viewBox = "-120 -120 240 240",
  pose,
  art,
}: IconSpec) {
  const restPose = pose(rest);
  const drawing = art((part) => {
    const { draw, ...attributes } = restPose[part] ?? {};
    return { "data-part": part, ...attributes, strokeDashoffset: dashOffset(draw) };
  });

  function CapabilityIcon({
    className = "",
    tempo = 1,
    still = false,
    replay = 0,
  }: CapabilityIconProps) {
    const svgRef = useRef<SVGSVGElement>(null);
    const tempoRef = useRef(tempo);
    const hold = usePrefersReducedMotion() || still;

    useEffect(() => {
      tempoRef.current = tempo;
    }, [tempo]);

    useEffect(() => {
      const svg = svgRef.current;
      if (!svg) return;

      const nodes = Array.from(svg.querySelectorAll<SVGElement>("[data-part]"));
      const paint = (t: number) => {
        const next = pose(t);
        for (const node of nodes) {
          const { transform, opacity, draw } = next[node.dataset.part ?? ""] ?? {};
          write(node, "transform", transform);
          write(node, "opacity", opacity?.toFixed(3));
          write(node, "stroke-dashoffset", dashOffset(draw));
        }
      };

      if (hold) {
        paint(rest);
        return;
      }

      let time = replay > 0 ? 0 : rest;
      let rate = 1;
      let hovered = false;
      let frame = 0;
      let last = 0;

      const tick = (now: number) => {
        const step = last ? Math.min(MAX_STEP, (now - last) / 1000) : 0;
        last = now;
        rate += ((hovered ? hoverRate : 1) - rate) * Math.min(1, step * 6);
        time += step * rate * tempoRef.current;
        paint(time);
        frame = requestAnimationFrame(tick);
      };

      const onEnter = (event: PointerEvent) => {
        hovered = event.pointerType !== "touch";
      };
      const onLeave = () => {
        hovered = false;
      };

      const observer = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        last = 0;
        if (entry?.isIntersecting) frame = requestAnimationFrame(tick);
      });

      observer.observe(svg);
      svg.addEventListener("pointerenter", onEnter);
      svg.addEventListener("pointerleave", onLeave);
      return () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        svg.removeEventListener("pointerenter", onEnter);
        svg.removeEventListener("pointerleave", onLeave);
      };
    }, [hold, replay]);

    return (
      <svg
        ref={svgRef}
        className={`${styles.icon} ${className}`}
        viewBox={viewBox}
        data-still={hold || undefined}
        aria-hidden="true"
        focusable="false"
      >
        {drawing}
      </svg>
    );
  }

  CapabilityIcon.displayName = name;
  return CapabilityIcon;
}
