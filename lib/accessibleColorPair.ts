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

/** Ashley's favourite Spray pair, kept in the curated pool so it can actually land. */
export const COBALT_CHARTREUSE: AccessibleColorPair = {
  bg: "#060888",
  text: "#D7E24C",
};

export const CURATED_SPRAY_PAIRS: readonly AccessibleColorPair[] = [
  COBALT_CHARTREUSE,
];

const WCAG_AA_CONTRAST = 4.5;
const WCAG_AAA_PREFER = 7;
const MAX_ATTEMPTS = 120;
const CURATED_CHANCE = 0.28;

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

function randomHex(lightnessMin: number, lightnessMax: number) {
  return hslToHex(
    Math.random() * 360,
    55 + Math.random() * 40,
    lightnessMin + Math.random() * (lightnessMax - lightnessMin),
  );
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

function curatedPair(): AccessibleColorPair | null {
  const accessible = CURATED_SPRAY_PAIRS.filter(
    (pair) => contrastRatio(pair.bg, pair.text) >= WCAG_AA_CONTRAST,
  );
  if (accessible.length === 0) {
    return null;
  }
  return accessible[Math.floor(Math.random() * accessible.length)] ?? null;
}

export function getRandomAccessiblePair(): AccessibleColorPair {
  if (Math.random() < CURATED_CHANCE) {
    const curated = curatedPair();
    if (curated) {
      return curated;
    }
  }

  let aaFallback: AccessibleColorPair | null = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const bg = randomHex(8, 92);
    const text = randomHex(4, 96);
    const contrast = contrastRatio(bg, text);
    if (contrast < WCAG_AA_CONTRAST) {
      continue;
    }
    if (contrast >= WCAG_AAA_PREFER) {
      return { bg, text };
    }
    if (!aaFallback) {
      aaFallback = { bg, text };
    }
  }

  return aaFallback ?? HOUSE_PAIR;
}
