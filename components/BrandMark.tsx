"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { scrollToWithLenis } from "@/lib/lenisBridge";

const MARK = "ASHLEYBRADSHAW";
/** Letters tucked away on scroll: ASH[LEY]BRADSHAW. */
const LEY_START = 3;
const LEY_END = 6;

type BrandMarkProps = {
  className: string;
  onClick?: () => void;
};

export function BrandMark({ className, onClick }: BrandMarkProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const pathname = usePathname();
  const letters = MARK.split("");
  const leyRef = useRef<HTMLSpanElement>(null);

  // Publish the natural width of "LEY" so the article nav breadcrumb can slide
  // left with the shortened mark. Measured on the inner span, which keeps its
  // full width while the outer grid track collapses.
  useEffect(() => {
    const inner = leyRef.current;
    if (!inner) {
      return;
    }

    const root = document.documentElement;
    const publish = () => {
      root.style.setProperty(
        "--brand-ley-width",
        `${inner.scrollWidth}px`,
      );
    };

    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(inner);
    document.fonts?.ready.then(publish).catch(() => {});

    return () => observer.disconnect();
  }, []);

  // Load reveal: each letter rises out of its own mask, in a fixed scattered
  // order (index is the position in ASHLEYBRADSHAW). Pure CSS, so server and
  // client markup match and the root-layout nav plays it once per full load.
  const revealDelayMs = [
    110, 20, 175, 70, 190, 40, 55, 145, 0, 195, 85, 35, 160, 125,
  ];

  const renderLetter = (letter: string, index: number) => (
    <span
      key={`${letter}-${index}`}
      className="brand-letter-mask"
      style={
        { "--brand-letter-delay": `${revealDelayMs[index]}ms` } as CSSProperties
      }
    >
      <span className="brand-letter-rise">
        <motion.span
          className="inline-block will-change-transform"
          animate={
            prefersReducedMotion
              ? undefined
              : { y: [0, -1.5, 0], opacity: [1, 0.72, 1] }
          }
          whileHover={
            prefersReducedMotion
              ? undefined
              : { y: -3, transition: { duration: 0.18 } }
          }
          transition={{
            duration: 2.8,
            repeat: Infinity,
            delay: index * 0.07,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {letter}
        </motion.span>
      </span>
    </span>
  );

  return (
    <Link
      href="/#top"
      onClick={(event) => {
        onClick?.();
        if (pathname === "/") {
          event.preventDefault();
          if (!scrollToWithLenis(0)) {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }
      }}
      aria-label="Ashley Bradshaw home"
      className={`${className} group`}
    >
      <span aria-hidden="true" className="inline-flex">
        {letters
          .slice(0, LEY_START)
          .map((letter, index) => renderLetter(letter, index))}
        {/* Collapses to ASHBRADSHAW while the nav is lifted on scroll, and
            expands back to ASHLEYBRADSHAW at the top. Driven by CSS on
            .site-nav[data-scrolled]; the link label always reads the full name. */}
        <span className="brand-mark-ley">
          <span ref={leyRef} className="brand-mark-ley-inner">
            {letters
              .slice(LEY_START, LEY_END)
              .map((letter, offset) =>
                renderLetter(letter, LEY_START + offset),
              )}
          </span>
        </span>
        {letters
          .slice(LEY_END)
          .map((letter, offset) => renderLetter(letter, LEY_END + offset))}
      </span>
    </Link>
  );
}
