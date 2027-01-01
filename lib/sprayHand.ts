import {
  contrastRatio,
  CREAM,
  hexToRgb,
  sampleSprayPreviewColours,
} from "@/lib/accessibleColorPair";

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
  puffMs: 480,
  puffSoftMs: 500,
} as const;

export const SPRAY_HAND_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Nav is treated as "at top" while scrollY is near 0. */
export const SPRAY_HAND_TOP_SCROLL = 8;

export type SprayPuffParticle = {
  colour: string;
  soft: boolean;
  size: number;
  dx: number;
  dy: number;
  delayMs: number;
  durationMs: number;
  edged: boolean;
};

function parseCssColour(value: string): string | null {
  const hex = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(hex)) {
    return hex;
  }
  const rgb = hex.match(
    /^rgba?\(\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*[, ]\s*([\d.]+)/i,
  );
  if (!rgb) {
    return null;
  }
  const toHex = (n: string) =>
    Math.round(Number(n)).toString(16).padStart(2, "0");
  return `#${toHex(rgb[1]!)}${toHex(rgb[2]!)}${toHex(rgb[3]!)}`;
}

function readHeroGround(): string[] {
  const probe = document.createElement("span");
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  document.body.appendChild(probe);
  const colours = ["--hero-surface", "--hero-bg"].map((name) => {
    probe.style.color = `var(${name})`;
    return parseCssColour(getComputedStyle(probe).color);
  });
  probe.remove();
  return colours.filter((value): value is string => Boolean(value));
}

function matchesHero(colour: string, grounds: string[]) {
  return grounds.some((ground) => contrastRatio(colour, ground) < 1.28);
}

function mixTowardCream(colour: string, creamWeight = 0.5) {
  const fg = hexToRgb(colour);
  const bg = hexToRgb(CREAM);
  const t = Math.min(1, Math.max(0, creamWeight));
  const u = 1 - t;
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
  return `#${toHex(fg.r * u + bg.r * t)}${toHex(fg.g * u + bg.g * t)}${toHex(fg.b * u + bg.b * t)}`;
}

/**
 * Twelve particles: six soft cream-mixed dots behind, six saturated dots in front.
 * Colours come from the Spray generator, not a generic rainbow.
 */
export function buildSprayPuff(): SprayPuffParticle[] {
  const grounds = typeof document === "undefined" ? [] : readHeroGround();
  const palette = sampleSprayPreviewColours(12);
  const usable = palette.filter((colour) => !matchesHero(colour, grounds));
  const colours = usable.length >= 6 ? usable : palette;

  const particles: SprayPuffParticle[] = [];
  // Screen space: 200deg is left, 250deg is up-left.
  const fan = [202, 212, 222, 232, 242, 252];

  for (let i = 0; i < 6; i += 1) {
    const base = colours[i % colours.length]!;
    const angle = (fan[i]! * Math.PI) / 180;
    const edged = matchesHero(base, grounds);

    particles.push({
      colour: mixTowardCream(base, 0.5),
      soft: true,
      size: 8,
      dx: Math.cos(angle) * (16 + (i % 3)),
      dy: Math.sin(angle) * (16 + (i % 3)),
      delayMs: i * 22,
      durationMs: 500,
      edged: matchesHero(mixTowardCream(base, 0.5), grounds) || edged,
    });

    particles.push({
      colour: base,
      soft: false,
      size: 4.5,
      dx: Math.cos(angle) * (23 + (i % 4)),
      dy: Math.sin(angle) * (23 + (i % 4)),
      delayMs: 28 + i * 28,
      durationMs: 450,
      edged,
    });
  }

  return particles;
}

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
