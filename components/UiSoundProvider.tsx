"use client";

import { useEffect } from "react";
import {
  isUiAudioRunning,
  playCopyEmailSound,
  playUiClick,
  playUiHover,
  preloadCopyEmailSound,
  unlockUiAudio,
} from "@/lib/uiSound";

function soundTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) {
    return null;
  }
  return target.closest("[data-ui-sound]");
}

function playPressSound(el: Element) {
  const kind = el.getAttribute("data-ui-sound");
  if (kind === "copy-email") {
    playCopyEmailSound();
    return;
  }
  playUiClick(kind === "toggle" ? "toggle" : "tap");
}

export function UiSoundProvider() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let unlockListening = true;

    let idleId = 0;
    let timeoutId = 0;
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(() => preloadCopyEmailSound());
    } else {
      timeoutId = window.setTimeout(() => preloadCopyEmailSound(), 300);
    }

    const stopUnlockListening = () => {
      if (!unlockListening) {
        return;
      }
      unlockListening = false;
      window.removeEventListener("pointerdown", onUnlock);
      window.removeEventListener("keydown", onUnlock);
    };

    // Any click, tap, or keypress anywhere on the page can unlock audio.
    // Listeners stay attached until the context is actually running, so an
    // early event that failed to unlock does not give up for good.
    const onUnlock = () => {
      void unlockUiAudio().then(() => {
        if (isUiAudioRunning()) {
          stopUnlockListening();
        }
      });
    };

    // Quiet hover tick, only on elements that opt in with data-ui-sound-hover
    // (the home hero CTAs), and only for a real mouse on a hover-capable device.
    const hoverCapable = window.matchMedia("(hover: hover)");
    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !hoverCapable.matches) {
        return;
      }
      if (!(event.target instanceof Element)) {
        return;
      }
      const el = event.target.closest("[data-ui-sound-hover]");
      if (!el) {
        return;
      }
      if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget)) {
        return;
      }
      playUiHover();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      const el = soundTarget(event.target);
      if (!el) {
        return;
      }
      playPressSound(el);
    };

    // Keyboard activation (Enter / Space) of a sound target plays its press sound.
    const onKeyActivate = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== "Enter" && event.key !== " ")) {
        return;
      }
      const active = document.activeElement;
      if (!active || active === document.body) {
        return;
      }
      const el = soundTarget(active);
      if (!el) {
        return;
      }
      playPressSound(el);
    };

    window.addEventListener("pointerdown", onUnlock, { passive: true });
    window.addEventListener("keydown", onUnlock, { passive: true });
    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyActivate);

    return () => {
      if (idleId) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
      stopUnlockListening();
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyActivate);
    };
  }, []);

  return null;
}
