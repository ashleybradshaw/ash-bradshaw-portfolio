"use client";

import { useEffect, useRef, useState } from "react";
import { MediaFallback } from "@/components/MediaFallback";
import {
  releaseGalleryVideo,
  reportGalleryVisibility,
} from "@/lib/galleryPlayback";
import { FAIL_MEDIA_FLAG, useFailFlag } from "@/lib/failFlags";
import { MEDIA_GROUND } from "@/lib/media";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

const SLOW_POSTER_MS = 100;

type SettledMediaProps = {
  poster: string;
  alt: string;
  blurDataURL?: string;
  ground?: string;
  mp4?: string;
  webm?: string;
  webmCodec?: "av1" | "vp9";
  priority?: boolean;
  sizes?: string;
  className?: string;
  objectPosition?: string;
  mediaZoom?: number;
  mediaZoomOrigin?: string;
  play?: "hero" | "card" | "gallery" | "none";
  onPosterLoad?: (image: HTMLImageElement) => void;
};

function afterIdle(callback: () => void) {
  const idle = window.requestIdleCallback;
  if (typeof idle === "function") {
    const id = idle(() => callback(), { timeout: 1200 });
    return () => window.cancelIdleCallback(id);
  }
  const timer = window.setTimeout(callback, 200);
  return () => window.clearTimeout(timer);
}

/**
 * Soft settled media: blur on the dark ground at first paint, then the sharp
 * poster, then the clip after canplay. Cached posters appear with no fade.
 */
export function SettledMedia({
  poster,
  alt,
  blurDataURL,
  ground = MEDIA_GROUND,
  mp4,
  webm,
  webmCodec,
  priority = false,
  sizes,
  className = "object-cover",
  objectPosition = "center center",
  mediaZoom,
  mediaZoomOrigin,
  play = "none",
  onPosterLoad,
}: SettledMediaProps) {
  const reduceMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const loadStarted = useRef(0);
  const [posterReady, setPosterReady] = useState(false);
  const [posterFade, setPosterFade] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [allowVideo, setAllowVideo] = useState(false);
  const [forceMp4, setForceMp4] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const failMedia = useFailFlag(FAIL_MEDIA_FLAG);
  const posterSrc = failMedia ? "/__fail-media.webp" : poster;
  const videoMp4 = failMedia ? "/__fail-media.mp4" : mp4;
  const videoWebm = failMedia ? "/__fail-media.webm" : webm;
  const hasVideo =
    Boolean(videoMp4 || videoWebm) &&
    play !== "none" &&
    !reduceMotion &&
    !videoFailed;
  const webmType =
    webmCodec === "av1" ? 'video/webm; codecs="av01.0.08M.08"' : "video/webm";
  const zoomed = typeof mediaZoom === "number" && mediaZoom !== 1;
  const mediaStyle = {
    objectPosition,
    ...(zoomed
      ? {
          transform: `scale(${mediaZoom})`,
          transformOrigin: mediaZoomOrigin ?? "center center",
        }
      : {}),
  };

  const markPoster = (image: HTMLImageElement) => {
    const elapsed = performance.now() - (loadStarted.current || performance.now());
    setPosterFade(elapsed > SLOW_POSTER_MS && !reduceMotion);
    setPosterReady(true);
    onPosterLoad?.(image);
  };

  const mediaKey = posterSrc + retryKey;
  const [seenMediaKey, setSeenMediaKey] = useState(mediaKey);
  if (seenMediaKey !== mediaKey) {
    setSeenMediaKey(mediaKey);
    setPosterReady(false);
    setPosterFailed(false);
    setVideoFailed(false);
    setVideoReady(false);
    setForceMp4(false);
    setAllowVideo(false);
  }

  useEffect(() => {
    loadStarted.current = performance.now();
  }, [mediaKey]);

  useEffect(() => {
    if (!hasVideo) {
      return;
    }

    const root = rootRef.current;
    if (!root) {
      return;
    }

    let cancelled = false;
    let idleCancel: (() => void) | undefined;

    const arm = () => {
      if (!cancelled) {
        setAllowVideo(true);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        const video = videoRef.current;
        if (play === "gallery" && video) {
          reportGalleryVisibility(video, entry?.intersectionRatio ?? 0);
        }
        if (entry?.isIntersecting) {
          if (play === "gallery") {
            arm();
          } else {
            idleCancel?.();
            idleCancel = afterIdle(arm);
          }
        }
      },
      { threshold: play === "gallery" ? [0, 0.2, 0.35, 0.5, 0.75, 1] : 0.2 },
    );
    observer.observe(root);

    return () => {
      cancelled = true;
      idleCancel?.();
      observer.disconnect();
      if (play === "gallery") {
        const video = root.querySelector("video");
        if (video) {
          releaseGalleryVideo(video);
        }
      }
    };
  }, [hasVideo, play]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !allowVideo) {
      return;
    }

    video.muted = true;

    const onCanPlay = () => {
      setVideoReady(true);
      if (play !== "gallery") {
        void video.play().catch(() => {
          // Autoplay can still be blocked; the poster stays visible.
        });
      }
    };

    if (video.readyState >= 3) {
      onCanPlay();
    } else {
      video.addEventListener("canplay", onCanPlay);
    }

    return () => {
      video.removeEventListener("canplay", onCanPlay);
    };
  }, [allowVideo, play, forceMp4]);

  return (
    <div
      ref={rootRef}
      className="settled-media"
      style={{ backgroundColor: ground }}
    >
      {blurDataURL ? (
        <span
          aria-hidden="true"
          className={`settled-media-blur${posterReady ? " is-done" : ""}`}
          style={{ backgroundImage: `url("${blurDataURL}")` }}
        />
      ) : null}
      {/* Poster is the LCP candidate. Native img keeps one request and fetchpriority. */}
      {posterFailed ? (
        <MediaFallback
          alt={alt}
          onRetry={() => {
            setRetryKey((key) => key + 1);
          }}
        />
      ) : (
        <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={retryKey}
        src={posterSrc}
        alt={alt}
        sizes={sizes}
        decoding={priority ? "sync" : "async"}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        draggable={false}
        className={`settled-media-poster ${className}${
          posterReady ? " is-ready" : ""
        }${posterFade ? " is-fade" : ""}`}
        style={mediaStyle}
        ref={(node) => {
          if (node?.complete && node.naturalWidth > 0 && !posterReady) {
            markPoster(node);
          }
        }}
        onLoad={(event) => markPoster(event.currentTarget)}
        onError={() => setPosterFailed(true)}
      />
      {hasVideo && allowVideo ? (
        <video
          key={(forceMp4 ? "mp4" : "auto") + retryKey}
          ref={videoRef}
          loop
          muted
          playsInline
          disablePictureInPicture
          preload="auto"
          aria-hidden="true"
          className={`settled-media-video ${className}${
            videoReady ? " is-ready" : ""
          }`}
          style={mediaStyle}
          onError={() => {
            if (videoWebm && videoMp4 && !forceMp4) {
              setVideoReady(false);
              setForceMp4(true);
              return;
            }
            setVideoFailed(true);
            setVideoReady(false);
          }}
        >
          {videoWebm && !forceMp4 ? <source src={videoWebm} type={webmType} /> : null}
          {videoMp4 ? <source src={videoMp4} type="video/mp4" /> : null}
        </video>
      ) : null}
        </>
      )}
    </div>
  );
}
