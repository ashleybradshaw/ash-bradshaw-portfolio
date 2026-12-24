import { hexToHsl, hslToHex, mixHex } from "@/lib/accessibleColorPair";

export type CapabilityPalette = {
  onCream: string;
  accent: string;
  bg: string;
  darkClay: string;
  midClay: string;
  paleClay: string;
  baseClay: string;
  glassAttenuation: string;
  glassCore: string;
  shadow: string;
};

const CREAM_PAGE = "#FFF9E6";
const CREAM_CLAY = "#EAE2D3";
const PALE_CLAY = "#F6F1E3";
const HOUSE_ON_CREAM = "#13014C";
const HOUSE_ACCENT = "#13014C";
const HOUSE_BG = "#FF0E00";

const HEX = /^#?[0-9a-f]{6}$/i;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normaliseHex(value: string, fallback: string) {
  const trimmed = value.trim();
  if (!HEX.test(trimmed)) {
    return fallback;
  }
  return trimmed.startsWith("#") ? trimmed.toUpperCase() : `#${trimmed.toUpperCase()}`;
}

function readToken(name: string, fallback: string) {
  if (typeof document === "undefined") {
    return fallback;
  }
  return normaliseHex(
    getComputedStyle(document.documentElement).getPropertyValue(name),
    fallback,
  );
}

/** Dark clay keeps Spray hue, then clamps saturation and lightness into an ink-like range. */
export function deriveDarkClay(onCream: string) {
  const { h, s } = hexToHsl(onCream);
  return hslToHex(h, clamp(s, 20, 45), clamp(hexToHsl(onCream).l, 12, 18));
}

export function deriveMidClay(onCream: string) {
  return mixHex(onCream, CREAM_CLAY, 0.135);
}

export function readCapabilityPalette(): CapabilityPalette {
  const onCream = readToken("--hero-on-cream", HOUSE_ON_CREAM);
  const accent = readToken("--hero-accent", HOUSE_ACCENT);
  const bg = readToken("--hero-bg", HOUSE_BG);
  const darkClay = deriveDarkClay(onCream);

  return {
    onCream,
    accent,
    bg,
    darkClay,
    midClay: deriveMidClay(onCream),
    paleClay: PALE_CLAY,
    baseClay: PALE_CLAY,
    glassAttenuation: mixHex(mixHex(accent, bg, 0.7), "#FFF7EA", 0.36),
    glassCore: mixHex(mixHex(accent, bg, 0.74), "#FFEFD2", 0.58),
    shadow: mixHex(darkClay, CREAM_PAGE, 0.28),
  };
}

export function paletteKey(palette: CapabilityPalette) {
  return [
    palette.onCream,
    palette.accent,
    palette.bg,
    palette.darkClay,
    palette.midClay,
  ].join("|");
}
