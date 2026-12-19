"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { registerLenisScroll } from "@/lib/lenisBridge";

function dispatchDetail(event: Event) {
  if (!(event instanceof CustomEvent)) {
    return null;
  }
  return event.detail;
}

export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const skipReset = useRef(true);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    let lenis: Lenis | null = null;

    const setNativeScroll = (lenisActive: boolean) => {
      root.style.scrollBehavior = lenisActive ? "auto" : "";
    };

    const destroy = () => {
      lenis?.destroy();
      lenis = null;
      lenisRef.current = null;
      registerLenisScroll(null);
      setNativeScroll(false);
    };

    const mount = () => {
      if (!fine.matches || reduce.matches) {
        destroy();
        return;
      }
      if (lenis) {
        return;
      }

      setNativeScroll(true);
      lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        wheelMultiplier: 0.92,
        smoothWheel: true,
        syncTouch: false,
        autoRaf: true,
        anchors: false,
      });
      lenisRef.current = lenis;
      registerLenisScroll((target, options) => {
        lenis?.scrollTo(target, options);
      });
    };

    const onClick = (event: MouseEvent) => {
      if (!lenis || event.defaultPrevented || event.button !== 0) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
        return;
      }

      const node = event.target;
      if (!(node instanceof Element)) {
        return;
      }

      const link = node.closest("a");
      // The skip link keeps native behaviour so focus moves to <main>.
      if (!link || link.target === "_blank" || link.origin !== location.origin || link.classList.contains("skip-link")) {
        return;
      }

      const hash = link.hash;
      if (!hash || hash === "#" || link.pathname !== location.pathname) {
        return;
      }

      let id = "";
      try {
        id = decodeURIComponent(hash.slice(1));
      } catch {
        return;
      }

      const dest = document.getElementById(id);
      if (!dest) {
        return;
      }

      event.preventDefault();
      lenis.scrollTo(dest, { offset: -88 });
      history.pushState(null, "", hash);
    };

    const onLenis = (event: Event) => {
      if (!lenis) {
        return;
      }
      const detail = dispatchDetail(event);
      if (detail === "lock") {
        lenis.stop();
      } else if (detail === "reset") {
        lenis.scrollTo(0, { immediate: true, force: true });
        lenis.resize();
      } else if (detail === "unlock") {
        lenis.start();
        lenis.scrollTo(window.scrollY, { immediate: true, force: true });
      }
    };

    mount();
    fine.addEventListener("change", mount);
    reduce.addEventListener("change", mount);
    document.addEventListener("click", onClick);
    window.addEventListener("ab-lenis", onLenis);

    return () => {
      fine.removeEventListener("change", mount);
      reduce.removeEventListener("change", mount);
      document.removeEventListener("click", onClick);
      window.removeEventListener("ab-lenis", onLenis);
      destroy();
    };
  }, []);

  useEffect(() => {
    if (skipReset.current) {
      skipReset.current = false;
      return;
    }

    const lenis = lenisRef.current;
    if (!lenis || window.location.hash) {
      return;
    }

    lenis.scrollTo(0, { immediate: true, force: true });
    lenis.resize();
  }, [pathname]);

  return null;
}
