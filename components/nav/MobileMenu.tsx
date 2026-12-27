"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { TextSeparator } from "@/components/TextSeparator";
import type { NavLink } from "@/lib/content/types";
import { isAvailabilityHref } from "@/lib/site";
import { isCurrentRoute, resolveHref } from "@/components/nav/route";

const AVAILABILITY_NOTE = "From Jan 2027";
const ELSEWHERE_LABEL = "Elsewhere";

const MENU_MOTION_S = 0.4;
const MENU_ITEM_S = 0.24;

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: MENU_ITEM_S, ease: "easeOut" as const },
  },
};

/** Stagger and delay sized so the last staggered item lands at 400ms. */
function menuListVariants(itemCount: number) {
  const delayChildren = 0.04;
  const gaps = Math.max(1, itemCount - 1);
  return {
    hidden: {},
    visible: {
      transition: {
        delayChildren,
        staggerChildren: (MENU_MOTION_S - MENU_ITEM_S - delayChildren) / gaps,
      },
    },
  };
}

/** Availability lands last: delayed fade + tiny upward settle. */
const availabilityVariants = {
  hidden: { opacity: 0, y: 5 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      delay: 0.2,
      duration: 0.38,
      ease: "easeOut" as const,
    },
  },
};

function MenuHairline() {
  return (
    <div aria-hidden="true" className="w-full">
      <svg
        viewBox="0 0 1340 2"
        preserveAspectRatio="none"
        className="h-px w-full overflow-visible"
      >
        <path
          d="M0 1H1340"
          fill="none"
          stroke="var(--hero-card-now-border, #E1DBC8)"
          strokeWidth="1"
          strokeLinecap="round"
          strokeDasharray="6 3"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

function NavAnchor({
  item,
  className,
  onClick,
  current,
  children,
}: {
  item: NavLink;
  className: string;
  onClick?: () => void;
  current?: boolean;
  children?: ReactNode;
}) {
  const href = resolveHref(item);
  const content = children ?? item.label;
  const currentProps = current ? ({ "aria-current": "page" } as const) : {};

  if (item.external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={onClick}
        data-ui-sound=""
        {...currentProps}
      >
        {content}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }

  const availabilityProps = isAvailabilityHref(href)
    ? ({ "aria-haspopup": "dialog" as const } satisfies {
        "aria-haspopup": "dialog";
      })
    : {};

  if (!href.includes("#")) {
    return (
      <Link
        href={href}
        onClick={onClick}
        className={className}
        data-ui-sound=""
        {...currentProps}
      >
        {content}
      </Link>
    );
  }

  return (
    <a
      href={href}
      className={className}
      onClick={onClick}
      data-ui-sound=""
      {...availabilityProps}
      {...currentProps}
    >
      {content}
    </a>
  );
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)]";

const columnClass =
  "mx-auto flex w-full max-w-[28rem] flex-col md:max-w-[32rem]";

type MobileMenuProps = {
  primary: readonly NavLink[];
  secondary: readonly NavLink[];
  pathname: string;
  reduceMotion: boolean;
  onClose: () => void;
};

export function MobileMenu({
  primary,
  secondary,
  pathname,
  reduceMotion,
  onClose,
}: MobileMenuProps) {
  const externals = secondary.filter((item) => item.external);
  const availability =
    secondary.find((item) => isAvailabilityHref(resolveHref(item))) ?? null;

  // Primary pages + elsewhere band (Availability animates on its own, last).
  const staggerCount = primary.length + 1;

  return (
    <div className="flex h-dvh min-h-0 flex-col justify-between pt-[5.5rem] md:pt-28">
      <div
        className={`${columnClass} min-h-0 flex-1 justify-between gap-8 overflow-y-auto overscroll-contain px-5 pb-6 md:px-8`}
      >
        <motion.nav
          aria-label="Pages"
          variants={reduceMotion ? undefined : menuListVariants(staggerCount)}
          initial={reduceMotion ? false : "hidden"}
          animate={reduceMotion ? undefined : "visible"}
        >
          <ul className="flex flex-col">
            {primary.map((item, index) => {
              const current = isCurrentRoute(item, pathname);
              const indexLabel = String(index + 1).padStart(2, "0");

              return (
                <motion.li
                  key={item.href}
                  variants={reduceMotion ? undefined : itemVariants}
                >
                  {index > 0 ? <MenuHairline /> : null}
                  <NavAnchor
                    item={item}
                    onClick={onClose}
                    current={current}
                    className={`group relative flex min-h-11 items-baseline gap-3 py-3 ${focusRing}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`shrink-0 pt-1 font-mono text-[11px] font-normal uppercase leading-none tracking-[0.08em] transition-colors duration-[400ms] ease-in-out ${
                        current
                          ? "text-[var(--hero-accent)]"
                          : "text-[color-mix(in_srgb,var(--hero-text)_42%,transparent)]"
                      }`}
                    >
                      {indexLabel}
                    </span>
                    <span
                      className={`font-display text-[clamp(1.75rem,6vw,2.25rem)] font-bold uppercase leading-[1.05] tracking-[-0.02em] transition-colors duration-[400ms] ease-in-out ${
                        current
                          ? "text-[var(--hero-accent)] underline decoration-[color-mix(in_srgb,var(--hero-accent)_55%,transparent)] decoration-1 underline-offset-[0.35em]"
                          : "text-[var(--hero-text)]"
                      }`}
                    >
                      {item.label}
                    </span>
                  </NavAnchor>
                </motion.li>
              );
            })}
          </ul>
        </motion.nav>

        {availability ? (
          <motion.div
            className="mt-auto pt-4"
            variants={reduceMotion ? undefined : availabilityVariants}
            initial={reduceMotion ? false : "hidden"}
            animate={reduceMotion ? undefined : "visible"}
          >
            <NavAnchor
              item={availability}
              onClick={onClose}
              className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-[4px] bg-[var(--hero-text)] px-4 py-3 text-[var(--hero-bg)] transition-[opacity,transform] duration-[400ms] ease-in-out hover:opacity-90 active:scale-[0.99] motion-reduce:active:scale-100 ${focusRing}`}
            >
              <span className="font-display text-lg font-bold uppercase leading-none tracking-[-0.02em]">
                {availability.label}
              </span>
              <span className="shrink-0 font-sans text-[12px] font-normal normal-case leading-none tracking-[-0.01em] text-[color-mix(in_srgb,var(--hero-bg)_72%,transparent)]">
                {AVAILABILITY_NOTE}
              </span>
            </NavAnchor>
          </motion.div>
        ) : null}
      </div>

      <motion.div
        variants={reduceMotion ? undefined : itemVariants}
        initial={reduceMotion ? false : "hidden"}
        animate={reduceMotion ? undefined : "visible"}
        transition={
          reduceMotion
            ? undefined
            : { duration: MENU_ITEM_S, ease: "easeOut", delay: 0.08 }
        }
        className="mobile-menu-utility shrink-0 border-t border-[var(--hero-card-now-border,#E1DBC8)] bg-[var(--hero-card-now-bg,#EFE9D8)] text-[var(--hero-card-now-ink,var(--hero-text))] transition-[background-color,border-color,color] duration-[400ms] ease-in-out"
        style={{
          paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
        }}
      >
        <div className={`${columnClass} gap-5 px-5 pt-5 md:px-8`}>
          {externals.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="font-sans text-[11px] font-bold uppercase leading-4 tracking-[0.12em] text-[var(--hero-card-now-eyebrow,var(--hero-muted))]">
                {ELSEWHERE_LABEL}
              </p>
              <ul className="flex flex-wrap items-center gap-x-1 gap-y-1">
                {externals.map((item, index) => (
                  <li key={item.href} className="flex items-center">
                    {index > 0 ? <TextSeparator /> : null}
                    {index > 0 ? (
                      <span
                        aria-hidden="true"
                        className="mx-1 font-sans text-[11px] text-[color-mix(in_srgb,var(--hero-card-now-ink,var(--hero-text))_28%,transparent)]"
                      >
                        /
                      </span>
                    ) : null}
                    <NavAnchor
                      item={item}
                      onClick={onClose}
                      className={`inline-flex min-h-11 items-center gap-1 px-1.5 font-sans text-[13px] font-bold uppercase leading-4 tracking-[-0.01em] text-[var(--hero-card-now-ink,var(--hero-text))] transition-opacity duration-[400ms] ease-in-out hover:opacity-80 ${focusRing} focus-visible:ring-offset-[var(--hero-card-now-bg,#EFE9D8)]`}
                    >
                      <span>{item.label}</span>
                      <span
                        aria-hidden="true"
                        className="translate-y-px text-[10px] font-normal leading-none opacity-70"
                      >
                        ↗
                      </span>
                    </NavAnchor>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
