"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { LoopingVideo } from "@/components/LoopingVideo";

type GalleryLoopingVideoProps = {
  mp4?: string;
  webm?: string;
  poster: string;
  label: string;
  className?: string;
  sizes: string;
};

/**
 * Below-the-fold gallery clip: poster first, then play only while the slide is in view.
 * Reduced motion keeps the poster and never starts playback.
 */
export function GalleryLoopingVideo({
  mp4,
  webm,
  poster,
  label,
  className = "object-cover",
  sizes,
}: GalleryLoopingVideoProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const video = wrap?.querySelector("video");
    if (!wrap || !video) {
      return;
    }

    video.muted = true;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const sync = (visible: boolean) => {
      if (motion.matches || !visible) {
        video.pause();
        return;
      }
      void video.play().catch(() => {
        // Autoplay can still be blocked; the poster stays visible.
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        sync(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.35 },
    );
    observer.observe(wrap);

    const onMotion = () => sync(false);
    motion.addEventListener("change", onMotion);

    return () => {
      observer.disconnect();
      motion.removeEventListener("change", onMotion);
      video.pause();
    };
  }, []);

  return (
    <div ref={wrapRef} className="absolute inset-0">
      <LoopingVideo
        mp4={mp4}
        webm={webm}
        poster={poster}
        label={label}
        autoPlay={false}
        preload="none"
        className={`${className} motion-reduce:hidden absolute inset-0 h-full w-full`}
      />
      <Image
        src={poster}
        alt={label}
        fill
        draggable={false}
        className={`${className} pointer-events-none hidden select-none motion-reduce:block`}
        sizes={sizes}
      />
    </div>
  );
}
