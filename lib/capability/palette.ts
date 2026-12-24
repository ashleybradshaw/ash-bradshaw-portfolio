import {
  hexToHsl,
  hslToHex,
  mixHex,
  relativeLuminance,
} from "@/lib/accessibleColorPair";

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
  plinth: string;
  rail: string;
  accentSatin: string;
  pip: string;
  brightSpray: string;
  wallCream: string;
};

const CREAM_CLAY = "#EAE2D3";
const PALE_CLAY = "#F6F1E3";
const HOUSE_ON_CREAM = "#13014C";
const HOUSE_ACCENT = "#13014C";
const HOUSE_BG = "#FF0E00";
const SAND_SHADOW = "#E4DCC4";
const SAND_PLINTH = "#ECE5D0";
const SAND_RAIL = "#DDD5BE";
const WALL_CREAM = "#F4EEE0";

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

/**
 * Dark clay keeps Spray hue, then lifts lightness and saturation so the
 * blocks stay editorial on cream while the active Spray colour remains visible.
 */
export function deriveDarkClay(onCream: string) {
  const { h, s, l } = hexToHsl(onCream);
  const saturation = 45 + (clamp(s, 0, 100) / 100) * 27;
  const lightness = clamp(l < 20 ? 22 : l, 20, 28);
  return hslToHex(h, clamp(saturation, 45, 72), lightness);
}

export function deriveMidClay(onCream: string) {
  return mixHex(onCream, CREAM_CLAY, 0.135);
}

export function readCapabilityPalette(): CapabilityPalette {
  const onCream = readToken("--hero-on-cream", HOUSE_ON_CREAM);
  const accent = readToken("--hero-accent", HOUSE_ACCENT);
  const bg = readToken("--hero-bg", HOUSE_BG);
  const darkClay = deriveDarkClay(onCream);
  const sprayAccent = mixHex(accent, bg, 0.78);
  const brightSpray =
    relativeLuminance(bg) >= relativeLuminance(accent) ? bg : accent;

  return {
    onCream,
    accent,
    bg,
    darkClay,
    midClay: deriveMidClay(onCream),
    paleClay: PALE_CLAY,
    baseClay: PALE_CLAY,
    glassAttenuation: mixHex(mixHex(accent, bg, 0.7), "#FFF7EA", 0.42),
    glassCore: mixHex(brightSpray, "#FFF4E4", 0.78),
    shadow: SAND_SHADOW,
    plinth: SAND_PLINTH,
    rail: SAND_RAIL,
    accentSatin: mixHex(sprayAccent, "#FFF6E8", 0.9),
    pip: mixHex(sprayAccent, darkClay, 0.55),
    brightSpray,
    wallCream: WALL_CREAM,
  };
}

export function paletteKey(palette: CapabilityPalette) {
  return [
    palette.onCream,
    palette.accent,
    palette.bg,
    palette.darkClay,
    palette.midClay,
    palette.accentSatin,
    palette.brightSpray,
  ].join("|");
}
