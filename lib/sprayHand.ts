/** Once a visitor presses Spray, the nudge never returns. */
export const SPRAY_HAND_USED_KEY = "ab-spray-hand-used";

/** Play count for this tab session. Caps at two. */
export const SPRAY_HAND_PLAYS_KEY = "ab-spray-hand-plays";

export const SPRAY_HAND_MAX_PLAYS = 2;

/** Desktop pointer only: lg, hover, and a fine pointer. */
export const SPRAY_HAND_MEDIA =
  "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

export const SPRAY_HAND_DISPLAY_H = 96;
export const SPRAY_HAND_SRC = "/spray-hand.webp";
export const SPRAY_HAND_SRCSET =
  "/spray-hand.webp 130w, /spray-hand-3x.webp 195w";

/** Fingertip as a fraction of the cropped asset, from the cut-out. */
export const SPRAY_HAND_TIP = { x: 0.075, y: 0.003 } as const;

export const SPRAY_HAND_TIMING = {
  afterPaintMs: 2000,
  slideMs: 400,
  tapMs: 180,
  pressPx: 2.5,
  holdMs: 1200,
  exitMs: 400,
  gapMs: 4500,
} as const;

export const SPRAY_HAND_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Nav is treated as "at top" while scrollY is near 0. */
export const SPRAY_HAND_TOP_SCROLL = 8;

export function readPlayCount() {
  try {
    return Number(sessionStorage.getItem(SPRAY_HAND_PLAYS_KEY) || "0") || 0;
  } catch {
    return 0;
  }
}

export function writePlayCount(count: number) {
  try {
    sessionStorage.setItem(SPRAY_HAND_PLAYS_KEY, String(count));
  } catch {
    // Storage blocked; the in-memory count still caps the session.
  }
}

export function sprayAlreadyUsed() {
  try {
    return localStorage.getItem(SPRAY_HAND_USED_KEY) === "1";
  } catch {
    return false;
  }
}

export function markSprayUsed() {
  try {
    localStorage.setItem(SPRAY_HAND_USED_KEY, "1");
  } catch {
    // Storage blocked; hide for the rest of this page view.
  }
}
