type SavedScroll = {
  htmlOverflow: string;
  bodyOverflow: string;
  bodyPaddingRight: string;
  scrollY: number;
  href: string;
};

let locks = 0;
let saved: SavedScroll | null = null;
let unlockQueued = false;

function applyLock() {
  const html = document.documentElement;
  const { body } = document;
  saved = {
    htmlOverflow: html.style.overflow,
    bodyOverflow: body.style.overflow,
    bodyPaddingRight: body.style.paddingRight,
    scrollY: window.scrollY,
    href: window.location.href,
  };

  const scrollbarGap = window.innerWidth - html.clientWidth;
  html.style.overflow = "hidden";
  body.style.overflow = "hidden";
  if (scrollbarGap > 0) {
    body.style.paddingRight = `${scrollbarGap}px`;
  }
  window.dispatchEvent(new CustomEvent("ab-lenis", { detail: "lock" }));
}

function releaseLock() {
  if (!saved) {
    return;
  }

  const html = document.documentElement;
  const { body } = document;
  html.style.overflow = saved.htmlOverflow;
  body.style.overflow = saved.bodyOverflow;
  body.style.paddingRight = saved.bodyPaddingRight;
  // Keep a deliberate in-dialog navigation, otherwise restore the original place.
  if (window.location.href === saved.href) {
    window.scrollTo(0, saved.scrollY);
  }
  window.dispatchEvent(new CustomEvent("ab-lenis", { detail: "unlock" }));
  saved = null;
}

/** Shared, reference-counted page lock for the mobile menu and dialogs. */
export function lockScroll() {
  if (locks === 0) {
    applyLock();
  }
  locks += 1;
}

export function unlockScroll() {
  if (locks === 0) {
    return;
  }

  locks -= 1;
  if (locks > 0 || unlockQueued) {
    return;
  }

  // Menu close and dialog open can land in the same commit. Wait a microtask
  // so a following lock keeps the original overflow and scroll position.
  unlockQueued = true;
  queueMicrotask(() => {
    unlockQueued = false;
    if (locks === 0) {
      releaseLock();
    }
  });
}
