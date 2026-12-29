"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
} from "framer-motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { BrandMark } from "@/components/BrandMark";
import { HeroColorControls } from "@/components/HeroColorControls";
import { MobileMenu } from "@/components/nav/MobileMenu";
import { NavCrumb } from "@/components/nav/NavCrumb";
import { useNavTrail } from "@/components/nav/NavTrail";
import { isCurrentRoute, resolveHref } from "@/components/nav/route";
import { ReadingRunner } from "@/components/nav/ReadingRunner";
import { TextSeparator } from "@/components/TextSeparator";
import type { NavLink } from "@/lib/content/types";
import { isAvailabilityHref } from "@/lib/site";

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

// House timing: the menu fade finishes within 400ms.
const MENU_MOTION_S = 0.4;

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function isVisibleFocusable(element: HTMLElement) {
  if (element.closest("[inert]")) {
    return false;
  }

  // checkVisibility also looks at ancestors, so desktop links inside a
  // hidden lg:flex wrapper are left out of the mobile menu focus trap.
  if (typeof element.checkVisibility === "function") {
    return element.checkVisibility({ visibilityProperty: true });
  }

  return element.getClientRects().length > 0;
}

function focusableIn(root: ParentNode | null) {
  if (!root) {
    return [];
  }

  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    isVisibleFocusable,
  );
}

const pillSpring = {
  type: "spring" as const,
  stiffness: 420,
  damping: 34,
  mass: 0.45,
};

/** Two bars → X. Absolute bars + matching transform stacks so open/close reverse cleanly. */
function MenuIcon({ open }: { open: boolean }) {
  const barStyle = (openTransform: string, closedTransform: string): CSSProperties => ({
    position: "absolute",
    left: "50%",
    top: "50%",
    display: "block",
    width: 14,
    height: 1.5,
    borderRadius: 9999,
    backgroundColor: "currentColor",
    transform: open ? openTransform : closedTransform,
    transition: "transform 400ms ease-out",
  });

  return (
    <span
      aria-hidden="true"
      className="relative block size-6 overflow-visible motion-reduce:[&>span]:transition-none"
    >
      <span
        style={barStyle(
          "translate(-50%, -50%) rotate(45deg)",
          "translate(-50%, calc(-50% - 4px))",
        )}
      />
      <span
        style={barStyle(
          "translate(-50%, -50%) rotate(-45deg)",
          "translate(-50%, calc(-50% + 4px))",
        )}
      />
    </span>
  );
}

function NavAnchor({
  item,
  className,
  onClick,
  current,
}: {
  item: NavLink;
  className: string;
  onClick?: () => void;
  current?: boolean;
}) {
  const href = resolveHref(item);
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
        {item.label}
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
      <Link href={href} onClick={onClick} className={className} data-ui-sound="" {...currentProps}>
        {item.label}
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
      {item.label}
    </a>
  );
}

/** Hand-tuned piece timing so the ripple is fixed, not an even stagger. */
const NAV_PIECE_MS = [
  { delay: 860, duration: 320 },
  { delay: 840, duration: 300 },
  { delay: 868, duration: 310 },
  { delay: 902, duration: 290 },
  { delay: 944, duration: 320 },
  { delay: 930, duration: 300 },
  { delay: 962, duration: 310 },
  { delay: 998, duration: 290 },
  { delay: 1040, duration: 320 },
  { delay: 1060, duration: 280 },
] as const;

function pieceStyle(index: number): CSSProperties {
  const piece = NAV_PIECE_MS[index] ?? NAV_PIECE_MS[0];
  return {
    "--nav-piece-delay": `${piece.delay}ms`,
    "--nav-piece-duration": `${piece.duration}ms`,
    "--nav-word-delay": `${piece.delay + 70}ms`,
  } as CSSProperties;
}

function NavCluster({
  items,
  hovered,
  onHover,
  pillClassName,
  linkClassName,
  reduceMotion,
  pathname,
  pieceStart,
}: {
  items: readonly NavLink[];
  hovered: string | null;
  reduceMotion: boolean;
  pathname: string;
  onHover: (href: string | null) => void;
  pillClassName: string;
  linkClassName: string;
  pieceStart: number;
}) {
  return (
    <ul className="flex items-center gap-1">
      {items.map((item, index) => (
        <li
          key={item.href}
          className="relative"
          onMouseEnter={() => onHover(item.href)}
          onFocusCapture={() => onHover(item.href)}
        >
          {hovered === item.href ? (
            <motion.span
              layoutId="nav-hover-pill"
              // Only re-run the shared layout animation when the hovered link changes.
              // Otherwise a route change that jumps the page scroll makes the pill
              // animate from its old scroll-offset position up the screen.
              layoutDependency={hovered}
              className={`${pillClassName} pointer-events-none`}
              transition={reduceMotion ? { duration: 0 } : pillSpring}
            />
          ) : null}
          {index > 0 ? <TextSeparator /> : null}
          <span
            className="nav-piece"
            data-nav-piece=""
            style={pieceStyle(pieceStart + index)}
          >
            <NavAnchor
              item={item}
              className={linkClassName}
              current={isCurrentRoute(item, pathname)}
            />
            <span className="nav-piece-slab" aria-hidden="true" />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Nav({
  primary,
  secondary,
  sprayLabel,
}: {
  primary: readonly NavLink[];
  secondary: readonly NavLink[];
  sprayLabel: string;
}) {
  const pathname = usePathname();
  const reduceMotion = usePrefersReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathnameRef = useRef(pathname);
  const trail = useNavTrail();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 48);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (pathnameRef.current === pathname) {
      return;
    }

    pathnameRef.current = pathname;
    setIsOpen(false);
  }, [pathname]);

  const headerClassName = [
    "site-nav",
    isOpen ? "is-menu-open" : scrolled ? "is-lifted" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const logoClassName =
    "flex shrink-0 items-center max-lg:min-h-11 type-wordmark text-[var(--hero-text)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)]";

  const linkClassName =
    "relative z-10 inline-flex px-3 py-1.5 type-nav text-[var(--hero-text)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)]";

  const pillClassName =
    "absolute inset-0 rounded-[4px] bg-[color-mix(in_srgb,var(--hero-text)_18%,transparent)]";

  // Keep size-8 + hit pad in both states so the = / × morph stays locked in place.
  const menuButtonClassName = [
    "relative inline-flex size-8 shrink-0 before:absolute before:-inset-1.5 before:content-[''] items-center justify-center overflow-visible rounded-[4px] text-[var(--hero-text)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)] motion-reduce:active:scale-100 lg:hidden",
    isOpen
      ? "border border-[var(--hero-card-now-border,#E1DBC8)] bg-[var(--hero-card-now-bg,#EFE9D8)] transition-[background-color,border-color,color,transform] duration-[400ms] ease-in-out hover:opacity-90"
      : "border border-transparent transition-[background-color,border-color,transform,color] duration-200 ease-out hover:bg-[color-mix(in_srgb,var(--hero-text)_8%,transparent)] active:bg-[color-mix(in_srgb,var(--hero-text)_12%,transparent)]",
  ].join(" ");

  const overlayClassName =
    "fixed inset-0 z-40 flex h-dvh flex-col overflow-hidden overscroll-contain bg-[var(--hero-bg)] text-[var(--hero-text)] transition-[background-color,color] duration-[400ms] ease-in-out lg:hidden";

  const spacerClassName =
    "hidden h-6 shrink-0 bg-[var(--hero-accent)] transition-colors duration-[400ms] ease-in-out xl:block";

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>("#mobile-navigation a")
        ?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const focusMenuButton = () => {
      menuButtonRef.current?.focus({ preventScroll: true });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        focusMenuButton();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const nodes = [
        ...focusableIn(headerRef.current),
        ...focusableIn(document.getElementById("mobile-navigation")),
      ];
      if (nodes.length === 0) {
        return;
      }

      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !nodes.includes(active as HTMLElement))) {
        event.preventDefault();
        last.focus();
        return;
      }

      if (!event.shiftKey && (active === last || !nodes.includes(active as HTMLElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    const media = window.matchMedia("(min-width: 1024px)");
    const onViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        // At lg the menu button is display: none, so do not try to focus it.
        setIsOpen(false);
      }
    };

    const main = document.querySelector("main");
    const footer = document.querySelector("footer");
    if (main instanceof HTMLElement) {
      main.inert = true;
    }
    if (footer instanceof HTMLElement) {
      footer.inert = true;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("ab-lenis", { detail: "lock" }));
    window.addEventListener("keydown", onKeyDown);
    media.addEventListener("change", onViewportChange);

    return () => {
      if (main instanceof HTMLElement) {
        main.inert = false;
      }
      if (footer instanceof HTMLElement) {
        footer.inert = false;
      }
      document.body.style.overflow = previousOverflow;
      window.dispatchEvent(new CustomEvent("ab-lenis", { detail: "unlock" }));
      window.removeEventListener("keydown", onKeyDown);
      media.removeEventListener("change", onViewportChange);
    };
  }, [isOpen]);

  const closeMenu = () => setIsOpen(false);

  return (
    <>
      <header
        ref={headerRef}
        className={headerClassName}
        data-scrolled={scrolled ? "true" : "false"}
        data-nav-trail={trail ? "true" : undefined}
      >
        <nav
          aria-label="Primary"
          className="relative mx-auto flex w-full max-w-[1440px] items-center gap-5 px-5 py-4 md:px-[50px] md:py-5"
          onMouseLeave={() => setHovered(null)}
          onBlur={(event) => {
            // Keyboard focus leaving the nav clears the pill, unless the pointer
            // is still resting on a link.
            if (
              !event.currentTarget.contains(event.relatedTarget as Node | null) &&
              !event.currentTarget.matches(":hover")
            ) {
              setHovered(null);
            }
          }}
          onFocusCapture={(event) => {
            // Focus on a nav control that is not a link (Spray, menu button)
            // clears the pill left behind by the last focused link.
            const target = event.target as HTMLElement;
            if (!target.closest("a[href]") && !target.closest("li")?.querySelector("a[href]")) {
              setHovered(null);
            }
          }}
        >
          <span
            className="nav-group nav-piece"
            data-nav-group="brand"
            data-nav-piece=""
            style={pieceStyle(0)}
          >
            <BrandMark className={logoClassName} onClick={closeMenu} />
            <span className="nav-piece-slab" aria-hidden="true" />
            <span className="nav-slab" aria-hidden="true" />
          </span>

          {trail ? (
            <NavCrumb
              key={trail.pathname}
              parentHref={trail.parentHref}
              parentLabel={trail.parentLabel}
              current={trail.current}
              hidden={isOpen}
            />
          ) : null}

          <div
            aria-hidden="true"
            className={`${spacerClassName} min-w-8 flex-1`}
          />

          <LayoutGroup>
            <div className="ml-auto hidden items-center gap-5 lg:flex xl:ml-0">
              <div className="nav-group" data-nav-group="centre">
                <NavCluster
                  items={primary}
                  hovered={hovered}
                  onHover={setHovered}
                  pillClassName={pillClassName}
                  reduceMotion={Boolean(reduceMotion)}
                  pathname={pathname}
                  linkClassName={linkClassName}
                  pieceStart={1}
                />
                <span className="nav-slab" aria-hidden="true" />
              </div>

              <div
                aria-hidden="true"
                className={`${spacerClassName} w-[72px]`}
              />

              <div className="nav-group" data-nav-group="edge">
                <NavCluster
                  items={secondary}
                  hovered={hovered}
                  onHover={setHovered}
                  pillClassName={pillClassName}
                  reduceMotion={Boolean(reduceMotion)}
                  pathname={pathname}
                  linkClassName={linkClassName}
                  pieceStart={1 + primary.length}
                />

                <span data-ui-sound="toggle" className="contents">
                  <span
                    className="nav-piece nav-piece-cta"
                    data-nav-piece=""
                    style={pieceStyle(1 + primary.length + secondary.length)}
                  >
                    <HeroColorControls label={sprayLabel} />
                    <span className="nav-piece-slab" aria-hidden="true" />
                  </span>
                </span>
                <span className="nav-slab" aria-hidden="true" />
              </div>
            </div>
          </LayoutGroup>

          <div className="ml-auto flex items-center gap-3 lg:hidden">
            {/* Compact Spray stays beside the toggle in both states so layout never jumps. */}
            <span data-ui-sound="toggle" className="contents">
              <HeroColorControls compact label={sprayLabel} />
            </span>
            <button
              ref={menuButtonRef}
              type="button"
              data-ui-sound="toggle"
              className={menuButtonClassName}
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
              aria-label={isOpen ? "Close menu" : "Open menu"}
              onClick={() => {
                if (isOpen) {
                  setIsOpen(false);
                  menuButtonRef.current?.focus({ preventScroll: true });
                  return;
                }

                setIsOpen(true);
              }}
            >
              <MenuIcon open={isOpen} />
            </button>
          </div>
        </nav>

        {trail ? (
          <ReadingRunner progressId={trail.progressId} hidden={isOpen} />
        ) : null}
      </header>

      <AnimatePresence>
        {isOpen ? (
          <motion.div
            key="mobile-navigation"
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className={overlayClassName}
            variants={reduceMotion ? undefined : overlayVariants}
            initial={reduceMotion ? false : "hidden"}
            animate={reduceMotion ? undefined : "visible"}
            exit={reduceMotion ? undefined : "exit"}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: MENU_MOTION_S, ease: "easeOut" }
            }
          >
            <MobileMenu
              primary={primary}
              secondary={secondary}
              pathname={pathname}
              reduceMotion={Boolean(reduceMotion)}
              onClose={closeMenu}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
