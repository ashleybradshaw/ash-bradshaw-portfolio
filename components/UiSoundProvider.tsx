"use client";

import { useEffect } from "react";
import { playUiClick, playUiSwitch, preloadUiSounds, unlockUiAudio } from "@/lib/uiSound";

function soundTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) {
    return null;
  }
  return target.closest("[data-ui-sound]");
}

export function UiSoundProvider() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let idleId = 0;
    let timeoutId = 0;
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(() => {
        preloadUiSounds();
      });
    } else {
      timeoutId = window.setTimeout(() => {
        preloadUiSounds();
      }, 300);
    }

    const onUnlock = () => {
      void unlockUiAudio();
    };

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") {
        return;
      }
      const el = soundTarget(event.target);
      if (!el) {
        return;
      }
      if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget)) {
        return;
      }
      playUiSwitch();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      const el = soundTarget(event.target);
      if (!el) {
        return;
      }
      void unlockUiAudio();
      playUiClick();
    };

    window.addEventListener("pointerdown", onUnlock, { passive: true, once: true });
    window.addEventListener("keydown", onUnlock, { passive: true, once: true });
    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("pointerdown", onPointerDown);

    return () => {
      if (idleId) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
      window.removeEventListener("pointerdown", onUnlock);
      window.removeEventListener("keydown", onUnlock);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return null;
}
