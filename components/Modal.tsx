"use client";

import {
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useHeroTokens } from "@/components/HeroTokensProvider";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type ModalSize = "compact" | "wide";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  titleId?: string;
  describedBy?: string;
  size?: ModalSize;
  children: ReactNode;
};

const compactPanelClassName =
  "relative flex h-dvh w-full flex-col overflow-hidden bg-[linear-gradient(165deg,#13014C_0%,#0A0127_100%)] text-cream-1 md:h-auto md:max-h-[min(640px,calc(100dvh-3rem))] md:w-full md:max-w-[540px] md:rounded-[4px] md:shadow-[0_24px_80px_rgb(10_1_39/0.55)]";

const widePanelClassName =
  "relative flex h-dvh w-full flex-col overflow-hidden border-t border-cream-1/40 bg-[linear-gradient(165deg,#13014C_0%,#0A0127_100%)] text-cream-1 shadow-[0_24px_80px_rgb(10_1_39/0.55)] md:h-[min(920px,calc(100dvh-3rem))] md:max-h-[calc(100dvh-3rem)] md:w-full md:max-w-[min(1080px,calc(100vw-3rem))] md:rounded-[4px] md:border";

const compactBodyClassName =
  "relative z-[1] flex flex-1 flex-col justify-center px-8 py-24 md:px-10 md:py-14";

const wideBodyClassName =
  "relative z-[1] flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-8 pt-20 md:px-8 md:pt-16 md:pb-8";

const subscribeNever = () => () => {};

function useIsClient() {
  return useSyncExternalStore(subscribeNever, () => true, () => false);
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/** Visible, enabled tab stops inside the dialog, in DOM order. */
function getFocusable(panel: HTMLElement) {
  return Array.from(
    panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.closest("[inert]") &&
      element.getClientRects().length > 0,
  );
}

function CloseGlyph() {
  return (
    <span className="relative block size-6" aria-hidden="true">
      <span className="absolute top-1/2 left-1/2 h-0.5 w-5 origin-center -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-full bg-current" />
      <span className="absolute top-1/2 left-1/2 h-0.5 w-5 origin-center -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-current" />
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  titleId,
  describedBy,
  size = "compact",
  children,
}: ModalProps) {
  const generatedId = useId();
  const headingId = titleId ?? generatedId;
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const mounted = useIsClient();
  const { tokens } = useHeroTokens();
  const reduceMotion = usePrefersReducedMotion();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }

    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const frame = window.requestAnimationFrame(() => {
      closeRef.current?.focus();
    });

    const scrollY = window.scrollY;
    const openedHref = window.location.href;
    const html = document.documentElement;
    const { body } = document;
    const scrollbarGap = window.innerWidth - html.clientWidth;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (scrollbarGap > 0) {
      body.style.paddingRight = `${scrollbarGap}px`;
    }
    window.dispatchEvent(new CustomEvent("ab-lenis", { detail: "lock" }));

    // Keep the page behind the dialog out of the tab order and the accessibility tree.
    const inertSiblings: HTMLElement[] = [];
    const applyInert = () => {
      const root = rootRef.current;
      for (const child of Array.from(body.children)) {
        if (!(child instanceof HTMLElement) || child === root) {
          continue;
        }
        if (!child.inert && !inertSiblings.includes(child)) {
          child.inert = true;
          inertSiblings.push(child);
        }
      }
    };
    applyInert();
    // Catch nodes added to the body while the dialog is open.
    const bodyObserver = new MutationObserver(applyInert);
    bodyObserver.observe(body, { childList: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const panel = panelRef.current;
      if (!panel) {
        return;
      }

      const focusable = getFocusable(panel);
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && panel.contains(active);

      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    // If focus escapes the dialog some other way, bring it back.
    const onFocusIn = (event: FocusEvent) => {
      const panel = panelRef.current;
      if (!panel || !(event.target instanceof Node)) {
        return;
      }
      if (!panel.contains(event.target)) {
        (closeRef.current ?? panel).focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      bodyObserver.disconnect();
      for (const sibling of inertSiblings) {
        sibling.inert = false;
      }
      html.style.overflow = "";
      body.style.overflow = "";
      body.style.paddingRight = "";
      // Only restore the old scroll position if the page and hash are unchanged,
      // so a deliberate jump made while the dialog was open is not undone.
      if (window.location.href === openedHref) {
        window.scrollTo(0, scrollY);
      }
      window.dispatchEvent(new CustomEvent("ab-lenis", { detail: "unlock" }));
      const trigger = previousFocus.current;
      if (trigger && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key="modal-root"
          ref={rootRef}
          className="fixed inset-0 z-[80] flex items-stretch justify-center md:items-center md:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.28, ease: "easeOut" }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={() => onCloseRef.current()}
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            aria-describedby={describedBy}
            tabIndex={-1}
            className={size === "wide" ? widePanelClassName : compactPanelClassName}
            initial={reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0, y: 0 } : { opacity: 0, y: 12 }}
            transition={{
              duration: reduceMotion ? 0 : 0.3,
              ease: [0.22, 1, 0.36, 1],
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 size-[336px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 transition-[background] duration-[400ms] ease-in-out"
              style={{
                background: `radial-gradient(circle, ${tokens.bg} 0%, transparent 70%)`,
              }}
            />

            <button
              ref={closeRef}
              type="button"
              aria-label="Close"
              className="absolute top-5 right-5 z-10 inline-flex size-11 items-center justify-center rounded-[4px] text-cream-1 transition-opacity duration-300 ease-out hover:opacity-80 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-cream-1 focus-visible:ring-offset-2 focus-visible:ring-offset-[#13014C]"
              onClick={onClose}
            >
              <CloseGlyph />
            </button>

            {size === "wide" ? (
              <div
                aria-hidden="true"
                className="absolute top-3 left-1/2 z-10 h-1 w-10 -translate-x-1/2 rounded-full bg-cream-1/35 md:hidden"
              />
            ) : null}

            <div
              className={
                size === "wide" ? wideBodyClassName : compactBodyClassName
              }
            >
              {size === "wide" ? (
                children
              ) : (
                <>
                  <h2
                    id={headingId}
                    className="font-display text-base font-bold uppercase leading-6 tracking-[-0.01em]"
                  >
                    {title}
                  </h2>
                  <div className="mt-2 flex flex-col gap-8">{children}</div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
