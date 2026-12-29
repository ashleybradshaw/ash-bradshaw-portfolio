export const SITE_URL = "https://www.ashleybradshaw.co.uk";

export const SITE_NAME = "Ashley Bradshaw";

/** Document title for the home page (the metadata title default). */
export const HOME_TITLE =
  "Ashley Bradshaw | Product Designer & Design Engineer";

/** Full document title for a sub page, matching the "%s | Ashley Bradshaw" template. */
export function pageTitle(page: string) {
  return `${page} | ${SITE_NAME}`;
}

export const CONTENT_UPDATED = "2026-12-17";

export const AVAILABILITY_HASH = "availability";
export const CONTACT_PATH = "/contact";
export const CONTACT_URL = `${SITE_URL}${CONTACT_PATH}`;
export const CAL_BOOKING_PATH = "ashley-bradshaw-58q0ny/30min";
export const CAL_BOOKING_URL = `https://cal.com/${CAL_BOOKING_PATH}`;

export function isAvailabilityHref(href: string) {
  if (href === `#${AVAILABILITY_HASH}` || href === `/#${AVAILABILITY_HASH}`) {
    return true;
  }

  try {
    return new URL(href, SITE_URL).hash === `#${AVAILABILITY_HASH}`;
  } catch {
    return false;
  }
}

/**
 * RepDaily user count phrase, one source for every page (about 500 as of 17 Dec 2026).
 * Content files write {{REPDAILY_USERS}} and the markdown loaders swap in this phrase.
 */
export const REPDAILY_USERS = "around 500 users";

const CONTENT_TOKENS: Record<string, string> = {
  "{{REPDAILY_USERS}}": REPDAILY_USERS,
};

/** Replace shared copy tokens in raw markdown before it is parsed. */
export function applyContentTokens(raw: string) {
  for (const [token, value] of Object.entries(CONTENT_TOKENS)) {
    raw = raw.split(token).join(value);
  }
  return raw;
}
