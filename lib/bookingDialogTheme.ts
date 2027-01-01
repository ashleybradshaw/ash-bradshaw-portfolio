import {
  contrastRatio,
  CREAM,
  CREAM_RULE,
  hexToHsl,
  hexToRgb,
  INK,
  mixHex,
  TAUPE_INK,
} from "@/lib/accessibleColorPair";

export const BOOKING_CREAM = CREAM;
export const BOOKING_INK = INK;
export const BOOKING_MUTED = TAUPE_INK;
export const BOOKING_BORDER = CREAM_RULE;
export const BOOKING_NAVY = "#13014C";
/** Available day cells: 8% ink mixed into page cream. */
export const BOOKING_DAY_BG = mixHex(INK, CREAM, 0.08);
/** Unavailable and weekend cells: taupe at a lower emphasis. */
export const BOOKING_UNAVAILABLE_BG = mixHex("#A59F8A", CREAM, 0.28);

const AA = 4.5;
const HEX = /^#[0-9a-f]{6}$/i;

function normaliseHex(value: string) {
  const trimmed = value.trim();
  return HEX.test(trimmed) ? trimmed.toUpperCase() : null;
}

function rgbChroma(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  return Math.max(r, g, b) - Math.min(r, g, b);
}

function isCreamOrNearCream(hex: string) {
  if (hex === CREAM || hex === "#FFFFF0" || hex === CREAM_RULE) {
    return true;
  }

  const { l } = hexToHsl(hex);
  return l >= 82 && rgbChroma(hex) <= 32;
}

function darkeningYieldsGrey(hex: string) {
  return hexToHsl(hex).s < 18 || rgbChroma(hex) < 28;
}

/**
 * Accent is the live Spray hero background. Cream text sits on today, the
 * selected day, and hovered slots. Default cream and other near-cream or very
 * light heroes darken to grey or taupe, so those use brand navy instead.
 * Real spray hues, such as a light green, still darken with ink until AA.
 */
export function resolveBookingAccent(heroBg: string) {
  const hero = normaliseHex(heroBg) ?? CREAM;
  if (contrastRatio(CREAM, hero) >= AA) {
    return hero;
  }

  if (isCreamOrNearCream(hero)) {
    return BOOKING_NAVY;
  }

  for (let amount = 0.04; amount <= 1; amount += 0.02) {
    const darkened = mixHex(INK, hero, amount).toUpperCase();
    if (contrastRatio(CREAM, darkened) >= AA) {
      return darkeningYieldsGrey(darkened) ? BOOKING_NAVY : darkened;
    }
  }

  return BOOKING_NAVY;
}

export function bookingCalThemeVars(accent: string) {
  return {
    "cal-brand": accent,
    "cal-brand-emphasis": accent,
    "cal-brand-text": CREAM,
    "cal-brand-subtle": CREAM_RULE,
    "cal-brand-accent": CREAM,
    "cal-text": INK,
    "cal-text-emphasis": INK,
    "cal-text-subtle": TAUPE_INK,
    "cal-text-muted": TAUPE_INK,
    "cal-text-inverted": CREAM,
    "cal-bg": CREAM,
    "cal-bg-emphasis": BOOKING_DAY_BG,
    "cal-bg-subtle": BOOKING_DAY_BG,
    "cal-bg-muted": BOOKING_UNAVAILABLE_BG,
    "cal-bg-inverted": INK,
    "cal-border": CREAM_RULE,
    "cal-border-emphasis": CREAM_RULE,
    "cal-border-subtle": CREAM_RULE,
    "cal-border-muted": CREAM_RULE,
    "cal-border-booker": "transparent",
    "cal-border-booker-width": "0px",
    radius: "0.25rem",
  } as const;
}
