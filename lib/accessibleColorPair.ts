export type AccessibleColorPair = {
  bg: string;
  text: string;
};

export const HOUSE_PAIR: AccessibleColorPair = {
  bg: "#FFF9E6",
  text: "#171512",
};

export const CREAM = "#FFF9E6";
export const INK = "#171512";
export const PARCHMENT = "#EFE9D8";
export const CREAM_RULE = "#E1DBC8";
export const TAUPE_INK = "#6E6855";
export const SHADER_SAND = "#D8C39A";

/** Ashley's favourite Spray pair, kept as a rare curated accent (~5% of clicks). */
export const COBALT_CHARTREUSE: AccessibleColorPair = {
  bg: "#060888",
  text: "#D7E24C",
};

/** Curated Spray accents. Cobalt/Lime only, so the endless generator stays vivid. */
export const CURATED_SPRAY_PAIRS: readonly AccessibleColorPair[] = [
  COBALT_CHARTREUSE,
];

const WCAG_AA_CONTRAST = 4.5;
const WCAG_PREFER = 6;
const WCAG_AAA_PREFER = 7;
const APCA_MIN = 65;
const APCA_PREFER = 75;
const MAX_ATTEMPTS = 200;
const CURATED_CHANCE = 0.05;
const MIN_HUE_JUMP = 55;
const POLARITY_HUE_JUMP = 35;
const MIN_VIVID_SATURATION = 60;
const RECENT_HISTORY_LIMIT = 5;

export const SPRAY_TOKEN_NAMES = [
  "--hero-bg",
  "--hero-surface",
  "--hero-text",
  "--hero-accent",
  "--hero-on-accent",
  "--hero-border",
  "--hero-muted",
  "--hero-selection-bg",
  "--hero-selection-fg",
  "--hero-on-cream",
  "--hero-on-cream-ink",
  "--hero-shader",
  "--hero-card-who-bg",
  "--hero-card-who-ink",
  "--hero-card-now-bg",
  "--hero-card-now-border",
  "--hero-card-now-ink",
  "--hero-card-now-eyebrow",
  "--hero-card-philosophy-bg",
  "--hero-card-philosophy-ink",
  "--hero-card-philosophy-scrim",
  "--hero-card-study-eyebrow",
] as const;

export type SprayToken = (typeof SPRAY_TOKEN_NAMES)[number];

export function isHousePair(pair: AccessibleColorPair) {
  return (
    pair.bg.toLowerCase() === HOUSE_PAIR.bg.toLowerCase() &&
    pair.text.toLowerCase() === HOUSE_PAIR.text.toLowerCase()
  );
}

function channelToLinear(channel: number) {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  const value = Number.parseInt(normalized, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

export function hexToHsl(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  let hue = 0;
  let saturation = 0;

  if (max !== min) {
    const delta = max - min;
    saturation =
      lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    if (max === red) {
      hue = ((green - blue) / delta + (green < blue ? 6 : 0)) * 60;
    } else if (max === green) {
      hue = ((blue - red) / delta + 2) * 60;
    } else {
      hue = ((red - green) / delta + 4) * 60;
    }
  }

  return {
    h: hue,
    s: saturation * 100,
    l: lightness * 100,
  };
}

export function relativeLuminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
  );
}

export function contrastRatio(first: string, second: string) {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * APCA-W3 0.0.98G-4g sRGB contrast prediction.
 * Returns signed Lc (positive for dark text on light, negative for light on dark).
 */
export function apcaContrast(textHex: string, bgHex: string): number {
  const yTxt = apcaScreenY(textHex);
  const yBg = apcaScreenY(bgHex);

  if (Math.abs(yBg - yTxt) < 0.0005) {
    return 0;
  }

  let sapc: number;
  if (yBg > yTxt) {
    // Normal polarity: dark text on light background
    sapc = (yBg ** 0.56 - yTxt ** 0.57) * 1.14;
  } else {
    // Reverse polarity: light text on dark background
    sapc = (yBg ** 0.65 - yTxt ** 0.62) * 1.14;
  }

  if (Math.abs(sapc) < 0.1) {
    return 0;
  }

  return (sapc - Math.sign(sapc) * 0.027) * 100;
}

function apcaScreenY(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  let y =
    (r / 255) ** 2.4 * 0.2126729 +
    (g / 255) ** 2.4 * 0.7151522 +
    (b / 255) ** 2.4 * 0.072175;

  if (y < 0) {
    return 0;
  }
  if (y < 0.022) {
    y = y + (0.022 - y) ** 1.414;
  }
  return y;
}

export function pairPassesAccessibility(
  pair: AccessibleColorPair,
  minApca = APCA_MIN,
) {
  return (
    contrastRatio(pair.bg, pair.text) >= WCAG_AA_CONTRAST &&
    Math.abs(apcaContrast(pair.text, pair.bg)) >= minApca
  );
}

function toHex(channel: number) {
  return Math.round(channel).toString(16).padStart(2, "0");
}

export function hslToHex(hue: number, saturation: number, lightness: number) {
  const s = saturation / 100;
  const l = lightness / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return `#${toHex((r + m) * 255)}${toHex((g + m) * 255)}${toHex((b + m) * 255)}`;
}

export function mixHex(
  foreground: string,
  background: string,
  foregroundWeight: number,
) {
  const fg = hexToRgb(foreground);
  const bg = hexToRgb(background);
  const t = Math.min(1, Math.max(0, foregroundWeight));
  const u = 1 - t;
  return `#${toHex(fg.r * t + bg.r * u)}${toHex(fg.g * t + bg.g * u)}${toHex(fg.b * t + bg.b * u)}`;
}

export function fitHueAgainstBackground(
  background: string,
  hue: number,
  saturation: number,
  preferredLightness: number,
) {
  let best = hslToHex(hue, saturation, preferredLightness);
  let bestScore = Number.NEGATIVE_INFINITY;

  for (let lightness = 4; lightness <= 96; lightness += 1) {
    const hex = hslToHex(hue, saturation, lightness);
    const contrast = contrastRatio(hex, background);
    if (contrast < WCAG_AA_CONTRAST) {
      continue;
    }
    const score = 1000 - Math.abs(lightness - preferredLightness);
    if (score > bestScore) {
      best = hex;
      bestScore = score;
    }
  }

  if (bestScore > Number.NEGATIVE_INFINITY) {
    return best;
  }

  let maxContrast = contrastRatio(best, background);
  for (let lightness = 4; lightness <= 96; lightness += 1) {
    const hex = hslToHex(hue, saturation, lightness);
    const contrast = contrastRatio(hex, background);
    if (contrast > maxContrast) {
      best = hex;
      maxContrast = contrast;
    }
  }
  return best;
}

const HERO_SURFACE_MIX_STEPS = [0.06, 0.05, 0.04] as const;

/** Spray band: a quiet step darker than the canvas, kept only while text stays AA. */
export function heroSurface(pair: AccessibleColorPair) {
  for (const amount of HERO_SURFACE_MIX_STEPS) {
    const surface = mixHex(pair.text, pair.bg, amount);
    if (contrastRatio(pair.text, surface) >= WCAG_AA_CONTRAST) {
      return surface;
    }
  }
  return pair.bg;
}

function mutedAgainstBand(
  pair: AccessibleColorPair,
  background = pair.bg,
) {
  let bestWeight = 1;

  for (let step = 0; step < 100; step += 1) {
    const weight = step / 100;
    const mixed = mixHex(pair.text, background, weight);
    if (
      contrastRatio(mixed, background) >= WCAG_AA_CONTRAST &&
      weight < bestWeight
    ) {
      bestWeight = weight;
    }
  }

  if (bestWeight === 1) {
    return pair.text;
  }

  return mixHex(pair.text, background, bestWeight);
}

function onCreamFill(text: string) {
  if (contrastRatio(text, CREAM) >= WCAG_AA_CONTRAST) {
    return text;
  }

  const { h, s, l } = hexToHsl(text);
  return fitHueAgainstBackground(
    CREAM,
    h,
    Math.min(100, s),
    Math.max(12, l * 0.7),
  );
}

function onCreamInk(pair: AccessibleColorPair, fill: string) {
  const candidates = [pair.bg, pair.text, CREAM, INK];
  for (const candidate of candidates) {
    if (contrastRatio(candidate, fill) >= WCAG_AA_CONTRAST) {
      return candidate;
    }
  }

  return INK;
}

/** Deep tonal shade of a Spray canvas, used when light text would otherwise invert Card 1. */
export function deepTonalShade(background: string) {
  let shade = background;
  for (let amount = 0.16; amount <= 0.78; amount += 0.04) {
    shade = mixHex("#000000", background, amount);
    if (contrastRatio(CREAM, shade) >= WCAG_AAA_PREFER) {
      return shade;
    }
  }
  return INK;
}

function shaderTint(pair: AccessibleColorPair) {
  if (isHousePair(pair)) {
    return SHADER_SAND;
  }

  const bgLight = relativeLuminance(pair.bg) >= relativeLuminance(pair.text);
  if (!bgLight) {
    const lifted = mixHex("#FFFFFF", pair.text, 0.16);
    return relativeLuminance(lifted) < 0.28
      ? mixHex("#FFFFFF", pair.text, 0.42)
      : lifted;
  }

  const liftedBg = mixHex(CREAM, pair.bg, 0.38);
  if (relativeLuminance(liftedBg) < 0.42) {
    return mixHex("#FFFFFF", liftedBg, 0.4);
  }
  return liftedBg;
}

function nowCardSurface(pair: AccessibleColorPair) {
  if (isHousePair(pair)) {
    return {
      bg: PARCHMENT,
      border: CREAM_RULE,
      ink: INK,
      eyebrow: TAUPE_INK,
    };
  }

  const canvasIsLight = relativeLuminance(pair.bg) > 0.55;
  const bg = canvasIsLight
    ? mixHex(pair.bg, CREAM, 0.18)
    : mixHex(pair.bg, CREAM, 0.08);
  const ink = contrastRatio(INK, bg) >= WCAG_AA_CONTRAST ? INK : pair.text;
  return {
    bg,
    border: mixHex(ink, bg, 0.18),
    ink,
    eyebrow: ink,
  };
}

const HOUSE_NOW = nowCardSurface(HOUSE_PAIR);
const HOUSE_SURFACE = heroSurface(HOUSE_PAIR);

const HOUSE_TOKENS: Record<SprayToken, string> = {
  "--hero-bg": HOUSE_PAIR.bg,
  "--hero-surface": HOUSE_SURFACE,
  "--hero-text": HOUSE_PAIR.text,
  "--hero-accent": HOUSE_PAIR.text,
  "--hero-on-accent": HOUSE_PAIR.bg,
  "--hero-border": `color-mix(in srgb, ${HOUSE_PAIR.text} 22%, transparent)`,
  "--hero-muted": mutedAgainstBand(HOUSE_PAIR, HOUSE_SURFACE),
  "--hero-selection-bg": HOUSE_PAIR.text,
  "--hero-selection-fg": HOUSE_PAIR.bg,
  "--hero-on-cream": HOUSE_PAIR.text,
  "--hero-on-cream-ink": HOUSE_PAIR.bg,
  "--hero-shader": SHADER_SAND,
  "--hero-card-who-bg": HOUSE_PAIR.text,
  "--hero-card-who-ink": CREAM,
  "--hero-card-now-bg": HOUSE_NOW.bg,
  "--hero-card-now-border": HOUSE_NOW.border,
  "--hero-card-now-ink": HOUSE_NOW.ink,
  "--hero-card-now-eyebrow": HOUSE_NOW.eyebrow,
  "--hero-card-philosophy-bg": SHADER_SAND,
  "--hero-card-philosophy-ink": CREAM,
  "--hero-card-philosophy-scrim": INK,
  "--hero-card-study-eyebrow": TAUPE_INK,
};

export function deriveSprayTokens(
  pair: AccessibleColorPair,
): Record<SprayToken, string> {
  if (isHousePair(pair)) {
    return HOUSE_TOKENS;
  }

  const onCream = onCreamFill(pair.text);
  const textIsLight = relativeLuminance(pair.text) > relativeLuminance(pair.bg);
  const whoBg = textIsLight ? deepTonalShade(pair.bg) : pair.text;
  const now = nowCardSurface(pair);
  const shader = shaderTint(pair);
  const surface = heroSurface(pair);

  return {
    "--hero-bg": pair.bg,
    "--hero-surface": surface,
    "--hero-text": pair.text,
    "--hero-accent": pair.text,
    "--hero-on-accent": pair.bg,
    "--hero-border": `color-mix(in srgb, ${pair.text} 22%, transparent)`,
    "--hero-muted": mutedAgainstBand(pair, surface),
    "--hero-selection-bg": pair.text,
    "--hero-selection-fg": pair.bg,
    "--hero-on-cream": onCream,
    "--hero-on-cream-ink": onCreamInk(pair, onCream),
    "--hero-shader": shader,
    "--hero-card-who-bg": whoBg,
    "--hero-card-who-ink": CREAM,
    "--hero-card-now-bg": now.bg,
    "--hero-card-now-border": now.border,
    "--hero-card-now-ink": now.ink,
    "--hero-card-now-eyebrow": now.eyebrow,
    "--hero-card-philosophy-bg": mixHex(whoBg, shader, 0.28),
    "--hero-card-philosophy-ink": CREAM,
    "--hero-card-philosophy-scrim": INK,
    "--hero-card-study-eyebrow": pair.text,
  };
}

function pairsEqual(a: AccessibleColorPair, b: AccessibleColorPair) {
  return (
    a.bg.toLowerCase() === b.bg.toLowerCase() &&
    a.text.toLowerCase() === b.text.toLowerCase()
  );
}

function isCobaltPair(pair: AccessibleColorPair) {
  return pairsEqual(pair, COBALT_CHARTREUSE);
}

function hueDistance(a: number, b: number) {
  const delta = Math.abs(a - b) % 360;
  return Math.min(delta, 360 - delta);
}

function canvasIsDark(hex: string) {
  return relativeLuminance(hex) < 0.45;
}

function isVisiblyDistinct(
  candidate: AccessibleColorPair,
  previous: AccessibleColorPair,
) {
  if (pairsEqual(candidate, previous) || isHousePair(candidate)) {
    return false;
  }

  const prevBg = hexToHsl(previous.bg);
  const nextBg = hexToHsl(candidate.bg);
  const jump = hueDistance(prevBg.h, nextBg.h);
  const polarityFlip = canvasIsDark(previous.bg) !== canvasIsDark(candidate.bg);

  // Hard hue jump, or polarity flip paired with a clear hue shift.
  return jump >= MIN_HUE_JUMP || (polarityFlip && jump >= POLARITY_HUE_JUMP);
}

function randomInRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function wrapHue(hue: number) {
  const wrapped = hue % 360;
  return wrapped < 0 ? wrapped + 360 : wrapped;
}

/** Complementary, triadic, or split-complementary tension (90 to 270 degrees). */
function vividHueOffset() {
  const modes = [120, 150, 180, 210, 240];
  const base = modes[Math.floor(Math.random() * modes.length)]!;
  return base + randomInRange(-18, 18);
}

function isWashedOut(hex: string) {
  return hexToHsl(hex).s < MIN_VIVID_SATURATION;
}

function isMuddyClash(bg: string, text: string) {
  const bgHsl = hexToHsl(bg);
  const textHsl = hexToHsl(text);
  const bothMid =
    bgHsl.l > 32 && bgHsl.l < 68 && textHsl.l > 32 && textHsl.l < 68;
  return bothMid || isWashedOut(bg) || isWashedOut(text);
}

function scorePair(pair: AccessibleColorPair) {
  const wcag = contrastRatio(pair.bg, pair.text);
  const apca = Math.abs(apcaContrast(pair.text, pair.bg));
  const bgSat = hexToHsl(pair.bg).s;
  const textSat = hexToHsl(pair.text).s;
  let score = wcag * 10 + apca + (bgSat + textSat) * 0.35;
  if (apca >= APCA_PREFER) score += 40;
  if (wcag >= WCAG_PREFER) score += 25;
  if (wcag >= WCAG_AAA_PREFER) score += 15;
  return score;
}

/** Saturated deep canvas with electric light ink (Swiss poster / risograph punch). */
function generateDeepCanvasElectricInk(): AccessibleColorPair {
  const bgHue = Math.random() * 360;
  const textHue = wrapHue(bgHue + vividHueOffset());
  const bg = hslToHex(bgHue, randomInRange(65, 100), randomInRange(8, 28));
  const text = hslToHex(textHue, randomInRange(65, 100), randomInRange(72, 96));
  return { bg, text };
}

/** Acid bright canvas with deep saturated ink (colour-on-colour graphic tension). */
function generateAcidCanvasDeepInk(): AccessibleColorPair {
  const bgHue = Math.random() * 360;
  const textHue = wrapHue(bgHue + vividHueOffset());
  const bg = hslToHex(bgHue, randomInRange(70, 100), randomInRange(55, 88));
  const text = hslToHex(textHue, randomInRange(65, 100), randomInRange(6, 26));
  return { bg, text };
}

function generateVividPair(): AccessibleColorPair {
  return Math.random() < 0.5
    ? generateDeepCanvasElectricInk()
    : generateAcidCanvasDeepInk();
}

function generateAccessiblePair(
  previous: AccessibleColorPair | null,
): AccessibleColorPair | null {
  let bestAa: AccessibleColorPair | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const pair = generateVividPair();

    if (isMuddyClash(pair.bg, pair.text)) {
      continue;
    }

    if (!pairPassesAccessibility(pair, APCA_MIN)) {
      continue;
    }

    if (previous && !isVisiblyDistinct(pair, previous)) {
      continue;
    }

    const score = scorePair(pair);
    if (score > bestScore) {
      bestAa = pair;
      bestScore = score;
    }

    if (
      Math.abs(apcaContrast(pair.text, pair.bg)) >= APCA_PREFER &&
      contrastRatio(pair.bg, pair.text) >= WCAG_PREFER
    ) {
      return pair;
    }
  }

  return bestAa;
}

let lastReturnedPair: AccessibleColorPair | null = null;
const recentPairs: AccessibleColorPair[] = [];

function rememberPair(pair: AccessibleColorPair) {
  lastReturnedPair = pair;
  recentPairs.unshift(pair);
  if (recentPairs.length > RECENT_HISTORY_LIMIT) {
    recentPairs.length = RECENT_HISTORY_LIMIT;
  }
}

function cobaltAllowed(previous: AccessibleColorPair | null) {
  if (previous && isCobaltPair(previous)) {
    return false;
  }
  return !recentPairs.some((pair) => isCobaltPair(pair));
}

/**
 * Pure high-chroma Spray picker: ~95% vivid RandomA11y-style endless pairs,
 * ~5% Cobalt/Lime (never back-to-back or within recent history), with APCA +
 * WCAG floors and a hard background hue-jump guard.
 */
export function getRandomAccessiblePair(
  previous?: AccessibleColorPair | null,
): AccessibleColorPair {
  const prior = previous ?? lastReturnedPair;

  const tryAccept = (candidate: AccessibleColorPair | null) => {
    if (!candidate) return null;
    if (isHousePair(candidate)) return null;
    if (prior && !isVisiblyDistinct(candidate, prior)) return null;
    return candidate;
  };

  let next: AccessibleColorPair | null = null;

  if (Math.random() < CURATED_CHANCE && cobaltAllowed(prior)) {
    next = tryAccept({ ...COBALT_CHARTREUSE });
  }

  if (!next) {
    next = tryAccept(generateAccessiblePair(prior));
  }

  if (!next && cobaltAllowed(prior)) {
    next = tryAccept({ ...COBALT_CHARTREUSE });
  }

  if (!next) {
    // Last-resort vivid hunt without the early-prefer exit, still AA+APCA.
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const pair = generateVividPair();
      if (isMuddyClash(pair.bg, pair.text)) continue;
      if (!pairPassesAccessibility(pair, APCA_MIN)) continue;
      if (prior && pairsEqual(pair, prior)) continue;
      next = pair;
      break;
    }
  }

  next = next ?? { ...COBALT_CHARTREUSE };
  rememberPair(next);
  return next;
}

/**
 * Representative Spray colours for decorative previews.
 * Uses the same generator as the Spray button, without touching click history.
 */
export function sampleSprayPreviewColours(count = 12): string[] {
  const colours: string[] = [];
  const seen = new Set<string>();

  const push = (hex: string) => {
    const key = hex.toLowerCase();
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    colours.push(hex);
  };

  push(HOUSE_PAIR.bg);
  push(HOUSE_PAIR.text);
  push(COBALT_CHARTREUSE.bg);
  push(COBALT_CHARTREUSE.text);

  let previous: AccessibleColorPair | null = HOUSE_PAIR;
  let guard = 0;
  while (colours.length < count && guard < 48) {
    guard += 1;
    const pair = generateAccessiblePair(previous);
    if (!pair) {
      continue;
    }
    previous = pair;
    push(pair.bg);
    push(pair.text);
  }

  return colours.slice(0, count);
}
