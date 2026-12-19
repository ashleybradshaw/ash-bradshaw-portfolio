"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)]";

/** True once the article H1 has scrolled fully above the viewport top. */
function useH1ScrolledAway(enabled: boolean) {
  const [away, setAway] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const h1 =
      document.querySelector<HTMLElement>("[data-field-note-article] h1") ??
      document.querySelector<HTMLElement>("main h1");
    if (!h1) {
      return;
    }

    const update = (entry?: IntersectionObserverEntry) => {
      const rect = entry ? entry.boundingClientRect : h1.getBoundingClientRect();
      const intersecting = entry
        ? entry.isIntersecting
        : rect.bottom > 0 && rect.top < window.innerHeight;
      setAway(!intersecting && rect.bottom <= 0);
    };

    update();

    const observer = new IntersectionObserver((entries) => {
      update(entries[entries.length - 1]);
    });
    observer.observe(h1);
    return () => observer.disconnect();
  }, [enabled]);

  return enabled && away;
}

/**
 * "Field Notes / Article title" in the nav, desktop and tablet only (md and up).
 * Sits in normal flow after the logo and takes its width from the flexible gap,
 * so the logo and right-hand nav clusters never move when it fades in.
 */
export function NavCrumb({
  parentHref,
  parentLabel,
  current,
  hidden = false,
}: {
  parentHref: string;
  parentLabel: string;
  current: string;
  hidden?: boolean;
}) {
  const away = useH1ScrolledAway(true);
  const visible = away && !hidden;

  return (
    <nav
      aria-label={visible ? "Breadcrumb" : undefined}
      aria-hidden={visible ? undefined : true}
      inert={!visible}
      data-nav-crumb=""
      data-visible={visible ? "true" : "false"}
      className="nav-crumb relative hidden min-w-0 flex-1 items-center gap-3 self-stretch whitespace-nowrap font-sans text-[12px] font-bold uppercase leading-4 tracking-[-0.01em] text-[var(--hero-text)] md:flex"
    >
      <span
        aria-hidden="true"
        className="h-5 w-px shrink-0 bg-[var(--hero-border)] transition-colors duration-[400ms] ease-in-out"
      />
      {/* Centred horizontally in the block between the logo and the right-hand cluster. */}
      <ol className="absolute inset-0 flex min-w-0 items-center justify-center gap-2 overflow-hidden px-3 text-center">
        <li className="nav-crumb-parent shrink-0">
          <Link
            href={parentHref}
            data-ui-sound=""
            className={`rounded-[4px] underline-offset-4 hover:underline ${focusRing}`}
          >
            {parentLabel}
          </Link>
        </li>
        <li aria-hidden="true" className="nav-crumb-sep shrink-0 opacity-70">
          /
        </li>
        <li
          aria-current="page"
          title={current}
          className="min-w-0 truncate text-[var(--hero-muted)]"
        >
          {current}
        </li>
      </ol>
    </nav>
  );
}
