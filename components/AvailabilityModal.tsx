"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useHeroTokens } from "@/components/HeroTokensProvider";
import { Modal } from "@/components/Modal";
import { resolveBookingAccent } from "@/lib/bookingDialogTheme";
import {
  AVAILABILITY_HASH,
  CAL_BOOKING_URL,
  isAvailabilityHref,
} from "@/lib/site";

const TITLE_ID = "availability-modal-title";
const DESC_ID = "availability-modal-desc";
const CAL_ORIGINS = ["https://app.cal.com", "https://cal.com"] as const;

function AvailabilityEmbedFallback() {
  return <div className="min-h-[640px] w-full flex-1 bg-cream-1" />;
}

const AvailabilityEmbed = dynamic(
  () =>
    import("@/components/AvailabilityEmbed").then(
      (mod) => mod.AvailabilityEmbed,
    ),
  { ssr: false, loading: () => <AvailabilityEmbedFallback /> },
);

function isAvailabilityAnchor(
  node: EventTarget | null,
): HTMLAnchorElement | null {
  if (!(node instanceof Element)) {
    return null;
  }

  const anchor = node.closest("a");
  if (!anchor) {
    return null;
  }

  if (anchor.hasAttribute("data-availability-modal")) {
    return anchor;
  }

  const href = anchor.getAttribute("href");
  if (href && isAvailabilityHref(href)) {
    return anchor;
  }

  try {
    if (new URL(anchor.href).hash === `#${AVAILABILITY_HASH}`) {
      return anchor;
    }
  } catch {
    return null;
  }

  return null;
}

function clearAvailabilityHash() {
  if (window.location.hash !== `#${AVAILABILITY_HASH}`) {
    return;
  }

  const nextUrl = `${window.location.pathname}${window.location.search}` || "/";
  window.history.replaceState(null, "", nextUrl);
}

function preconnectCalOrigins() {
  for (const origin of CAL_ORIGINS) {
    if (document.querySelector(`link[rel="preconnect"][href="${origin}"]`)) {
      continue;
    }
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = origin;
    link.crossOrigin = "anonymous";
    document.head.appendChild(link);
  }
}

export function AvailabilityProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { tokens } = useHeroTokens();
  const heroBg = tokens.bg;
  const accent = useMemo(() => resolveBookingAccent(heroBg), [heroBg]);
  const openAvailability = useCallback(() => setOpen(true), []);
  const closeAvailability = useCallback(() => {
    setOpen(false);
    clearAvailabilityHash();
  }, []);

  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash === `#${AVAILABILITY_HASH}`) {
        setOpen(true);
      }
    };

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const anchor = isAvailabilityAnchor(event.target);
      if (!anchor) {
        return;
      }

      event.preventDefault();
      preconnectCalOrigins();
      openAvailability();
    };

    const preload = (event: Event) => {
      if (!isAvailabilityAnchor(event.target)) {
        return;
      }

      preconnectCalOrigins();
      void import("@/components/AvailabilityEmbed");
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", preload, true);
    document.addEventListener("focusin", preload, true);

    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", preload, true);
      document.removeEventListener("focusin", preload, true);
    };
  }, [openAvailability]);

  return (
    <>
      {children}
      <Modal
        open={open}
        onClose={closeAvailability}
        title="Book a call"
        titleId={TITLE_ID}
        describedBy={DESC_ID}
        size="wide"
      >
        <div
          className="flex min-h-0 flex-1 flex-col gap-6"
          data-booking-hero={heroBg}
          data-booking-accent={accent}
        >
          <header className="flex max-w-[40rem] flex-col gap-3 pr-12">
            <p className="type-label text-taupe-ink">
              Let&apos;s talk product
            </p>
            <h2
              id={TITLE_ID}
              className="type-title text-text-dark"
            >
              Book a call
            </h2>
            <p
              id={DESC_ID}
              className="type-body text-text-dark"
            >
              Book 30 minutes to talk through your roadmap, where things are
              stuck, or how design that reaches production code can help.
            </p>
          </header>

          <div className="relative min-h-[640px] min-w-0 flex-1 overflow-hidden rounded-[4px] border border-cream-3 bg-cream-1">
            {open ? (
              <AvailabilityEmbed accent={accent} heroBg={heroBg} />
            ) : (
              <AvailabilityEmbedFallback />
            )}
          </div>

          <p className="type-link text-taupe-ink">
            <a
              href={CAL_BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="relative inline-flex min-h-11 items-center underline decoration-taupe-ink/40 underline-offset-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand-red focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1"
            >
              Open in a new tab
            </a>
          </p>
        </div>
      </Modal>
    </>
  );
}
