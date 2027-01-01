"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { GalleryLoopingVideo } from "@/components/GalleryLoopingVideo";
import { SettledMedia } from "@/components/SettledMedia";
import { MEDIA_GROUND } from "@/lib/media";
import type { ProjectGalleryItem } from "@/lib/content/types";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";

type MorphSliderProps = {
  images: ProjectGalleryItem[];
  title: string;
  /**
   * Optional frame ratio for every slide, e.g. "1 / 1", "16 / 9", "4 / 5" or "auto".
   * Default "1 / 1" keeps the existing square gallery. "auto" uses each image's natural ratio.
   */
  aspectRatio?: string;
  /** Optional per-slide ratios, e.g. ["16 / 9", "auto"]. Overrides aspectRatio for that slide. */
  slideAspectRatios?: string[];
};

const PLACEHOLDER_SLIDES = 10;
const MOBILE_DOT_WINDOW = 5;
const AUTO_MS = 6000;
/** Pointer travel before a press can become a horizontal drag. */
const DRAG_INTENT_PX = 8;
/** Release past this share of a slide width moves to the next or previous slide. */
const DRAG_DISTANCE_RATIO = 0.18;
/** A quick flick past this distance also moves a slide. */
const FLICK_PX = 50;
const FLICK_MS = 300;
const PLACEHOLDER_TONES = [
  "#d6d6d6",
  "#c9c9c9",
  "#bcbcbc",
  "#b0b0b0",
  "#a4a4a4",
  "#989898",
  "#8c8c8c",
  "#808080",
  "#747474",
  "#686868",
] as const;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-on-cream)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1";

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  startOffset: number;
  active: boolean;
};

function mobileDotWindow(activeIndex: number, slideCount: number) {
  const size = Math.min(MOBILE_DOT_WINDOW, slideCount);
  const start = Math.min(
    Math.max(0, activeIndex - Math.floor(size / 2)),
    Math.max(0, slideCount - size),
  );
  return { start, size };
}

/**
 * MorphSlider: transform driven gallery. The viewport is overflow-hidden, so there is no
 * nested horizontal scroll container for Safari to latch vertical page scrolls onto.
 * Slides move with translate3d, by arrows, dots, keyboard, pointer drag or autoplay.
 */
export function MorphSlider({
  images,
  title,
  aspectRatio = "1 / 1",
  slideAspectRatios,
}: MorphSliderProps) {
  const labelId = useId();
  const reduceMotion = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const slideItems = useMemo(
    () => images.filter((item) => item.src.length > 0),
    [images],
  );
  const slideCount =
    slideItems.length > 0 ? slideItems.length : PLACEHOLDER_SLIDES;
  const slides = Array.from({ length: slideCount }, (_, index) => index);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [fitsAll, setFitsAll] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [naturalRatios, setNaturalRatios] = useState<Record<number, string>>({});
  const [baseOffset, setBaseOffset] = useState(0);
  const [dragDelta, setDragDelta] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  const autoplayAllowed = !reduceMotion && !fitsAll;
  const playing = isPlaying && autoplayAllowed && !hovering && !dragging;

  const ratioFor = (index: number) => {
    if (slideAspectRatios?.[index]) {
      return slideAspectRatios[index];
    }
    const item = slideItems[index];
    if (item?.aspectRatio) {
      return item.aspectRatio;
    }
    if ((item?.video || item?.videoWebm) && item?.fit !== "contain") {
      return "16 / 10";
    }
    return aspectRatio;
  };

  const frameStyle = (index: number): CSSProperties => {
    const ratio = ratioFor(index);
    if (ratio !== "auto") {
      return { aspectRatio: ratio };
    }
    return { aspectRatio: naturalRatios[index] ?? "1 / 1" };
  };

  const maxOffset = useCallback(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) {
      return 0;
    }
    return Math.max(0, track.scrollWidth - viewport.clientWidth);
  }, []);

  /** Offset that lines slide "index" up with the left padding, clamped so the end never shows blank space. */
  const offsetForIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      const items = track?.querySelectorAll("li");
      const first = items?.[0];
      const target = items?.[index];
      if (!track || !(first instanceof HTMLElement) || !(target instanceof HTMLElement)) {
        return 0;
      }
      const wanted = target.offsetLeft - first.offsetLeft;
      return Math.min(maxOffset(), Math.max(0, wanted));
    },
    [maxOffset],
  );

  const measure = useCallback(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) {
      return;
    }
    setFitsAll(track.scrollWidth <= viewport.clientWidth + 1);
    setBaseOffset(offsetForIndex(activeIndex));
  }, [activeIndex, offsetForIndex]);

  useLayoutEffect(() => {
    measure();
  }, [measure, slideCount, naturalRatios]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(track);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const goTo = useCallback(
    (index: number, { userInitiated = false } = {}) => {
      const wrapped = ((index % slideCount) + slideCount) % slideCount;
      setActiveIndex(wrapped);
      if (userInitiated) {
        setIsPlaying(false);
      }
    },
    [slideCount],
  );

  // Autoplay loops gently back to the first slide. Pauses on hover, drag and manual navigation.
  useEffect(() => {
    if (!playing) {
      return;
    }
    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % slideCount);
    }, AUTO_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, playing, slideCount]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (fitsAll || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }
    suppressClickRef.current = false;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: performance.now(),
      startOffset: baseOffset,
      active: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.active) {
      if (Math.abs(dy) > DRAG_INTENT_PX && Math.abs(dy) >= Math.abs(dx)) {
        // Vertical intent: let the page scroll.
        dragRef.current = null;
        return;
      }
      if (Math.abs(dx) < DRAG_INTENT_PX || Math.abs(dx) <= Math.abs(dy)) {
        return;
      }
      drag.active = true;
      setDragging(true);
      setIsPlaying(false);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is best effort.
      }
    }

    // Live 1:1 follow, with rubber band resistance past either end.
    let next = drag.startOffset - dx;
    const max = maxOffset();
    if (next < 0) {
      next = next * 0.35;
    } else if (next > max) {
      next = max + (next - max) * 0.35;
    }
    setDragDelta(next - baseOffset);
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    dragRef.current = null;
    if (!drag.active) {
      return;
    }

    const dx = event.clientX - drag.startX;
    const elapsed = performance.now() - drag.startTime;
    const first = trackRef.current?.querySelector("li");
    const slideWidth = first instanceof HTMLElement ? first.offsetWidth : 1;
    const passedDistance = Math.abs(dx) > slideWidth * DRAG_DISTANCE_RATIO;
    const flicked = Math.abs(dx) > FLICK_PX && elapsed < FLICK_MS;

    suppressClickRef.current = true;
    setDragging(false);
    setDragDelta(0);

    if (!cancelled && (passedDistance || flicked)) {
      goTo(dx < 0 ? activeIndex + 1 : activeIndex - 1, { userInitiated: true });
    }
  };

  const offset = baseOffset + dragDelta;
  const trackTransition =
    dragging || reduceMotion
      ? "transition-none"
      : "transition-transform duration-[400ms] ease-out";
  const mobileWindow = mobileDotWindow(activeIndex, slideCount);
  const mobileDotIndexes = Array.from(
    { length: mobileWindow.size },
    (_, offsetIndex) => mobileWindow.start + offsetIndex,
  );

  return (
    <section
      className="flex w-full min-w-0 max-w-full select-none flex-col gap-8 overflow-x-clip"
      aria-labelledby={labelId}
      aria-roledescription="carousel"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <h2 id={labelId} className="sr-only">
        {title} gallery
      </h2>
      <p className="sr-only" aria-live="polite">
        Slide {activeIndex + 1} of {slideCount}
      </p>

      <div
        ref={viewportRef}
        className={
          "w-full min-w-0 max-w-full overflow-hidden [touch-action:pan-y] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-[var(--hero-on-cream)] " +
          (fitsAll ? "" : "cursor-grab active:cursor-grabbing")
        }
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            goTo(activeIndex + 1, { userInitiated: true });
          }
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            goTo(activeIndex - 1, { userInitiated: true });
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => endDrag(event)}
        onPointerCancel={(event) => endDrag(event, true)}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <ul
          ref={trackRef}
          className={
            "flex w-max min-w-full items-start gap-5 px-5 will-change-transform sm:px-8 lg:px-[50px] " +
            trackTransition +
            " " +
            (fitsAll ? "justify-center" : "justify-start")
          }
          style={{ transform: "translate3d(" + -offset + "px, 0, 0)" }}
        >
          {slides.map((index) => {
            const item = slideItems[index];
            const src = item?.src;
            const slideAlt =
              item?.alt ?? title + ", slide " + (index + 1) + " of " + slideCount;
            const slideSizes = "(max-width: 1024px) 85vw, 600px";
            const mediaClass =
              "pointer-events-none select-none " +
              (item?.fit === "contain" || ratioFor(index) === "auto"
                ? "object-contain"
                : "object-cover") +
              " object-center";

            return (
              <li
                key={src ?? index}
                data-index={index}
                className="w-[min(600px,calc(100vw-2.5rem))] shrink-0 select-none sm:w-[min(600px,calc(100vw-4rem))] lg:w-[600px]"
              >
                <article
                  className="relative w-full overflow-hidden rounded-[4px]"
                  style={{
                    ...frameStyle(index),
                    ...(item?.background
                      ? { backgroundColor: item.background }
                      : src
                        ? { backgroundColor: MEDIA_GROUND }
                        : {
                            backgroundColor:
                              PLACEHOLDER_TONES[index % PLACEHOLDER_TONES.length],
                          }),
                  }}
                >
                  {item && (item.video || item.videoWebm) ? (
                    <GalleryLoopingVideo
                      mp4={item.video}
                      webm={item.videoWebm}
                      poster={item.src}
                      label={slideAlt}
                      className={mediaClass}
                      sizes={slideSizes}
                      blurDataURL={item.blurDataURL}
                      ground={item.background ?? MEDIA_GROUND}
                    />
                  ) : src ? (
                    <SettledMedia
                      poster={src}
                      alt={slideAlt}
                      blurDataURL={item?.blurDataURL}
                      ground={item?.background ?? MEDIA_GROUND}
                      sizes={slideSizes}
                      className={`${mediaClass} absolute inset-0 h-full w-full`}
                      play="none"
                      onPosterLoad={
                        ratioFor(index) === "auto"
                          ? (img) => {
                              if (img.naturalWidth && img.naturalHeight) {
                                const value =
                                  img.naturalWidth + " / " + img.naturalHeight;
                                setNaturalRatios((current) =>
                                  current[index] === value
                                    ? current
                                    : { ...current, [index]: value },
                                );
                              }
                            }
                          : undefined
                      }
                    />
                  ) : (
                    <span className="sr-only">
                      {title}, placeholder {index + 1} of {slideCount}
                    </span>
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      </div>

      {fitsAll ? null : (
        <div
          data-slider-controls=""
          className="flex flex-nowrap items-center justify-center gap-3 px-5"
        >
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => goTo(activeIndex - 1, { userInitiated: true })}
            className={
              "flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[4px] bg-taupe/20 text-taupe-ink transition-opacity duration-[400ms] ease-in-out hover:opacity-90 " +
              focusRing
            }
          >
            <ChevronLeft size={22} strokeWidth={2} aria-hidden="true" />
          </button>

          <div
            className="flex h-12 flex-nowrap items-center justify-center rounded-[4px] bg-taupe/20 px-2 sm:hidden"
            role="group"
            aria-label="Gallery slides"
          >
            {mobileDotIndexes.map((index) => {
              const isActive = index === activeIndex;
              const isEdge =
                !isActive &&
                ((index === mobileWindow.start && mobileWindow.start > 0) ||
                  (index === mobileWindow.start + mobileWindow.size - 1 &&
                    mobileWindow.start + mobileWindow.size < slideCount));

              return (
                <button
                  key={"mobile-" + index}
                  type="button"
                  aria-current={isActive ? "true" : undefined}
                  aria-label={"Show gallery image " + (index + 1)}
                  onClick={() => goTo(index, { userInitiated: true })}
                  className={
                    "flex h-11 min-w-11 items-center justify-center rounded-[4px] px-1 " +
                    focusRing
                  }
                >
                  {isActive ? (
                    <span className="relative block h-[6px] w-7 overflow-hidden rounded-full bg-taupe">
                      <span
                        key={activeIndex}
                        className={
                          "gallery-progress-fill absolute inset-y-0 left-0 w-full rounded-full bg-[color-mix(in_srgb,var(--color-taupe),var(--color-text-dark)_40%)] " +
                          (playing ? "" : "is-paused")
                        }
                      />
                    </span>
                  ) : (
                    <span
                      className={
                        "block rounded-full bg-taupe/45 " +
                        (isEdge ? "h-1 w-1" : "h-[6px] w-[6px]")
                      }
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div
            className="hidden h-12 flex-nowrap items-center justify-center rounded-[4px] bg-taupe/20 px-3 sm:flex"
            role="group"
            aria-label="Gallery slides"
          >
            {slides.map((index) => {
              const isActive = index === activeIndex;

              return (
                <button
                  key={"desktop-" + index}
                  type="button"
                  aria-current={isActive ? "true" : undefined}
                  aria-label={"Show gallery image " + (index + 1)}
                  onClick={() => goTo(index, { userInitiated: true })}
                  className={
                    "flex h-8 items-center justify-center rounded-[4px] px-1.5 " +
                    focusRing
                  }
                >
                  {isActive ? (
                    <span className="relative block h-[6px] w-7 overflow-hidden rounded-full bg-taupe">
                      <span
                        key={activeIndex}
                        className={
                          "gallery-progress-fill absolute inset-y-0 left-0 w-full rounded-full bg-[color-mix(in_srgb,var(--color-taupe),var(--color-text-dark)_40%)] " +
                          (playing ? "" : "is-paused")
                        }
                      />
                    </span>
                  ) : (
                    <span className="block h-[6px] w-[6px] rounded-full bg-taupe/45" />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Next slide"
            onClick={() => goTo(activeIndex + 1, { userInitiated: true })}
            className={
              "flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[4px] bg-taupe/20 text-taupe-ink transition-opacity duration-[400ms] ease-in-out hover:opacity-90 " +
              focusRing
            }
          >
            <ChevronRight size={22} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
