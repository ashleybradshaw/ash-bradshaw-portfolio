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

/** Ashley's favourite Spray pair, kept as one card in the curated deck. */
export const COBALT_CHARTREUSE: AccessibleColorPair = {
  bg: "#060888",
  text: "#D7E24C",
};

/**
 * Twenty-eight art-directed Spray pairs spanning berries, studio blues, forests,
 * warm papers, terracotta, tonal stationery, and graphic dual-tones.
 * Every pair passes WCAG 2.1 AA and APCA |Lc| >= 65.
 */
export const CURATED_SPRAY_PAIRS: readonly AccessibleColorPair[] = [
  COBALT_CHARTREUSE,
  // Deep editorial berries and plums
  { bg: "#831843", text: "#FCE7F3" },
  { bg: "#4C1D3D", text: "#F7EBD6" },
  { bg: "#7A1430", text: "#F5E8EC" },
  { bg: "#3D1A40", text: "#D4E85A" },
  // Studio blues, cobalts and slate navies
  { bg: "#0B1220", text: "#D7E8F7" },
  { bg: "#1A0AAB", text: "#F4EDE0" },
  { bg: "#1A2744", text: "#F0E6D2" },
  { bg: "#1A1540", text: "#E8D5A3" },
  // Forest, moss and pine greens
  { bg: "#0F2E1C", text: "#D4F5E2" },
  { bg: "#2A3018", text: "#F3EBD8" },
  { bg: "#E4E9D8", text: "#2A1F14" },
  { bg: "#1A2E1A", text: "#F0ECD8" },
  // Warm papers, chalks and pastels with rich dark inks
  { bg: "#F8E8E4", text: "#6B1C23" },
  { bg: "#F5E6A3", text: "#1F1C18" },
  { bg: "#EDE4F7", text: "#1E1A4A" },
  { bg: "#E4F0F8", text: "#0F2040" },
  { bg: "#E8C4A8", text: "#1A1210" },
  // Terracotta, rust, burnt orange and ochre
  { bg: "#5C1A1A", text: "#F5C4A0" },
  { bg: "#F0D9A0", text: "#1A140C" },
  { bg: "#2C1810", text: "#FFC08A" },
  { bg: "#8B3A1A", text: "#F7E8D8" },
  // Tonal and monochrome editorial
  { bg: "#1C1C1C", text: "#F2F0EB" },
  { bg: "#D9D2C5", text: "#1A1814" },
  { bg: "#E8EAED", text: "#1F2933" },
  // High-craft graphic and studio dual-tones
  { bg: "#0A3033", text: "#F8C4B0" },
  { bg: "#0E2F35", text: "#F0E9A8" },
  { bg: "#4A1528", text: "#D8E5D0" },
];

const WCAG_AA_CONTRAST = 4.5;
const WCAG_AAA_PREFER = 7;
const APCA_MIN = 65;
const APCA_PREFER = 75;
const APCA_STUDIO_MIN = 70;
const MAX_ATTEMPTS = 160;
const CURATED_DRAW_CHANCE = 0.7;
const MIN_HUE_JUMP = 45;
const NEUTRAL_SATURATION = 18;

export const SPRAY_TOKEN_NAMES = [
  "--hero-bg",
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

function pairPassesAccessibility(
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

function mutedAgainstBand(pair: AccessibleColorPair) {
  let bestWeight = 1;

  for (let step = 0; step < 100; step += 1) {
    const weight = step / 100;
    const mixed = mixHex(pair.text, pair.bg, weight);
    if (contrastRatio(mixed, pair.bg) >= WCAG_AA_CONTRAST && weight < bestWeight) {
      bestWeight = weight;
    }
  }

  if (bestWeight === 1) {
    return pair.text;
  }

  return mixHex(pair.text, pair.bg, bestWeight);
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

const HOUSE_TOKENS: Record<SprayToken, string> = {
  "--hero-bg": HOUSE_PAIR.bg,
  "--hero-text": HOUSE_PAIR.text,
  "--hero-accent": HOUSE_PAIR.text,
  "--hero-on-accent": HOUSE_PAIR.bg,
  "--hero-border": `color-mix(in srgb, ${HOUSE_PAIR.text} 22%, transparent)`,
  "--hero-muted": mutedAgainstBand(HOUSE_PAIR),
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

  return {
    "--hero-bg": pair.bg,
    "--hero-text": pair.text,
    "--hero-accent": pair.text,
    "--hero-on-accent": pair.bg,
    "--hero-border": `color-mix(in srgb, ${pair.text} 22%, transparent)`,
    "--hero-muted": mutedAgainstBand(pair),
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
    "--hero-card-study-eyebrow": pair.text,
  };
}

function pairsEqual(a: AccessibleColorPair, b: AccessibleColorPair) {
  return (
    a.bg.toLowerCase() === b.bg.toLowerCase() &&
    a.text.toLowerCase() === b.text.toLowerCase()
  );
}

function hueDistance(a: number, b: number) {
  const delta = Math.abs(a - b) % 360;
  return Math.min(delta, 360 - delta);
}

function isNeutralCanvas(hex: string) {
  return hexToHsl(hex).s < NEUTRAL_SATURATION;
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
  const polarityFlip = canvasIsDark(previous.bg) !== canvasIsDark(candidate.bg);

  if (isNeutralCanvas(previous.bg) || isNeutralCanvas(candidate.bg)) {
    return polarityFlip || hueDistance(prevBg.h, nextBg.h) >= MIN_HUE_JUMP;
  }

  return hueDistance(prevBg.h, nextBg.h) >= MIN_HUE_JUMP || polarityFlip;
}

function randomInRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function wrapHue(hue: number) {
  const wrapped = hue % 360;
  return wrapped < 0 ? wrapped + 360 : wrapped;
}

function isMuddyClash(bg: string, text: string) {
  const bgHsl = hexToHsl(bg);
  const textHsl = hexToHsl(text);
  const bothMid =
    bgHsl.l > 28 && bgHsl.l < 72 && textHsl.l > 28 && textHsl.l < 72;
  const bothHyper = bgHsl.s > 70 && textHsl.s > 70;
  return bothMid && bothHyper;
}

function scorePair(pair: AccessibleColorPair) {
  const wcag = contrastRatio(pair.bg, pair.text);
  const apca = Math.abs(apcaContrast(pair.text, pair.bg));
  let score = wcag * 10 + apca;
  if (apca >= APCA_PREFER) score += 40;
  if (wcag >= WCAG_AAA_PREFER) score += 20;
  return score;
}

type EditorialMood = "deepInk" | "warmChalk" | "studioDual" | "tonal";

function pickMood(): EditorialMood {
  const roll = Math.random();
  if (roll < 0.28) return "deepInk";
  if (roll < 0.56) return "warmChalk";
  if (roll < 0.8) return "studioDual";
  return "tonal";
}

function generateDeepInkPop(): AccessibleColorPair {
  const bgHue = Math.random() * 360;
  const bg = hslToHex(bgHue, randomInRange(25, 85), randomInRange(10, 26));
  const textHue = wrapHue(bgHue + randomInRange(20, 160));
  const text = hslToHex(
    textHue,
    randomInRange(20, 85),
    randomInRange(78, 95),
  );
  return { bg, text };
}

function generateWarmChalkInk(): AccessibleColorPair {
  const bgHue = Math.random() * 360;
  const bg = hslToHex(bgHue, randomInRange(15, 55), randomInRange(82, 95));
  const textHue = wrapHue(bgHue + randomInRange(8, 140));
  const text = hslToHex(
    textHue,
    randomInRange(25, 80),
    randomInRange(10, 28),
  );
  return { bg, text };
}

function generateStudioDualTone(): AccessibleColorPair {
  const bgHue = Math.random() * 360;
  const bgLight = Math.random() < 0.55;
  const bg = hslToHex(
    bgHue,
    randomInRange(40, 90),
    bgLight ? randomInRange(72, 92) : randomInRange(12, 36),
  );
  const split = Math.random() < 0.5 ? 150 : 180;
  const textHue = wrapHue(bgHue + split + randomInRange(-18, 18));
  const text = hslToHex(
    textHue,
    randomInRange(35, 90),
    bgLight ? randomInRange(10, 30) : randomInRange(72, 94),
  );
  return { bg, text };
}

function generateTonalEditorial(): AccessibleColorPair {
  const hue = Math.random() * 360;
  const lightCanvas = Math.random() < 0.5;
  const sat = randomInRange(10, 38);
  const bg = hslToHex(
    hue,
    sat,
    lightCanvas ? randomInRange(82, 94) : randomInRange(12, 28),
  );
  const textHue = wrapHue(hue + randomInRange(-18, 18));
  const text = hslToHex(
    textHue,
    randomInRange(10, 38),
    lightCanvas ? randomInRange(10, 26) : randomInRange(78, 94),
  );
  return { bg, text };
}

function generateMoodPair(mood: EditorialMood): AccessibleColorPair {
  switch (mood) {
    case "deepInk":
      return generateDeepInkPop();
    case "warmChalk":
      return generateWarmChalkInk();
    case "studioDual":
      return generateStudioDualTone();
    case "tonal":
      return generateTonalEditorial();
  }
}

function generateAccessiblePair(
  previous: AccessibleColorPair | null,
): AccessibleColorPair | null {
  let bestAa: AccessibleColorPair | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const mood = pickMood();
    const pair = generateMoodPair(mood);

    if (isMuddyClash(pair.bg, pair.text)) {
      continue;
    }

    const minApca = mood === "studioDual" ? APCA_STUDIO_MIN : APCA_MIN;
    if (!pairPassesAccessibility(pair, minApca)) {
      // Keep a softer AA+APCA candidate when the studio floor is unmet.
      if (
        mood === "studioDual" &&
        pairPassesAccessibility(pair, APCA_MIN) &&
        (!previous || isVisiblyDistinct(pair, previous))
      ) {
        const softScore = scorePair(pair);
        if (softScore > bestScore) {
          bestAa = pair;
          bestScore = softScore;
        }
      }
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
      contrastRatio(pair.bg, pair.text) >= WCAG_AA_CONTRAST
    ) {
      return pair;
    }
  }

  return bestAa;
}

/** In-memory Fisher-Yates deck of curated Spray pairs. */
let curatedDeck: AccessibleColorPair[] = [];
let lastReturnedPair: AccessibleColorPair | null = null;

function shufflePairs(source: readonly AccessibleColorPair[]) {
  const deck = source.map((pair) => ({ ...pair }));
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = deck[i]!;
    deck[i] = deck[j]!;
    deck[j] = current;
  }
  return deck;
}

function refillCuratedDeck(avoid: AccessibleColorPair | null) {
  curatedDeck = shufflePairs(CURATED_SPRAY_PAIRS);
  if (
    avoid &&
    curatedDeck.length > 1 &&
    pairsEqual(curatedDeck[0]!, avoid)
  ) {
    const swapWith = 1 + Math.floor(Math.random() * (curatedDeck.length - 1));
    const first = curatedDeck[0]!;
    curatedDeck[0] = curatedDeck[swapWith]!;
    curatedDeck[swapWith] = first;
  }
}

function drawCuratedPair(
  previous: AccessibleColorPair | null,
): AccessibleColorPair | null {
  if (curatedDeck.length === 0) {
    refillCuratedDeck(previous ?? lastReturnedPair);
  }

  for (let probe = 0; probe < curatedDeck.length; probe += 1) {
    const candidate = curatedDeck[probe]!;
    if (!previous || isVisiblyDistinct(candidate, previous)) {
      curatedDeck.splice(probe, 1);
      return candidate;
    }
  }

  // Every remaining card conflicts with hue memory; reshuffle and try once more.
  refillCuratedDeck(previous);
  for (let probe = 0; probe < curatedDeck.length; probe += 1) {
    const candidate = curatedDeck[probe]!;
    if (!previous || isVisiblyDistinct(candidate, previous)) {
      curatedDeck.splice(probe, 1);
      return candidate;
    }
  }

  return curatedDeck.shift() ?? null;
}

/**
 * Hybrid Spray picker: draws from a shuffled 28-card curated deck most of the
 * time, and from a four-mood endless generator the rest, with no-repeat and
 * hue-jump guards so consecutive clicks always feel distinct.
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

  if (curatedDeck.length > 0 || CURATED_SPRAY_PAIRS.length > 0) {
    const preferCurated =
      curatedDeck.length > 0
        ? Math.random() < CURATED_DRAW_CHANCE
        : Math.random() < CURATED_DRAW_CHANCE;

    if (preferCurated) {
      next = tryAccept(drawCuratedPair(prior));
    }
  }

  if (!next) {
    next = tryAccept(generateAccessiblePair(prior));
  }

  if (!next) {
    next = tryAccept(drawCuratedPair(prior));
  }

  if (!next) {
    // Last-resort: any curated pair that is not an exact repeat.
    const fallbackPool = CURATED_SPRAY_PAIRS.filter(
      (pair) =>
        pairPassesAccessibility(pair) &&
        (!prior || !pairsEqual(pair, prior)) &&
        !isHousePair(pair),
    );
    next =
      fallbackPool[Math.floor(Math.random() * fallbackPool.length)] ??
      COBALT_CHARTREUSE;
  }

  lastReturnedPair = next;
  return next;
}
