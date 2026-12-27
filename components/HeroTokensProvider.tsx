"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  relativeLuminance,
  deriveSprayTokens,
  getRandomAccessiblePair,
  HOUSE_PAIR,
  isHousePair,
  SPRAY_TOKEN_NAMES,
  type AccessibleColorPair,
} from "@/lib/accessibleColorPair";

export type HeroTokens = {
  bg: string;
  text: string;
  accent: string;
};

export type SprayOrigin = {
  x: number;
  y: number;
};

type HeroTokensContextValue = {
  tokens: HeroTokens;
  isHouse: boolean;
  randomize: (origin?: SprayOrigin) => void;
  reset: () => void;
};

const HeroTokensContext = createContext<HeroTokensContextValue | null>(null);

const SPRAY_STORAGE_KEY = "ab-spray-pair";
const HEX = /^#[0-9a-f]{6}$/i;

type ViewTransitionLike = {
  finished: Promise<void>;
  skipTransition: () => void;
};

type DocumentWithViewTransition = Document & {
  startViewTransition?: (
    update: () => void | Promise<void>,
  ) => ViewTransitionLike;
};

let activeSprayTransition: ViewTransitionLike | null = null;

/** Spray choice lives in sessionStorage so it survives full page loads and reloads within the tab. */
function readStoredPair(): AccessibleColorPair | null {
  try {
    const raw = window.sessionStorage.getItem(SPRAY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AccessibleColorPair> | null;
    if (
      !parsed ||
      typeof parsed.bg !== "string" ||
      typeof parsed.text !== "string" ||
      !HEX.test(parsed.bg) ||
      !HEX.test(parsed.text)
    ) {
      return null;
    }
    const pair = { bg: parsed.bg, text: parsed.text };
    return isHousePair(pair) ? null : pair;
  } catch {
    return null;
  }
}

function writeStoredPair(pair: AccessibleColorPair | null) {
  try {
    if (pair) {
      window.sessionStorage.setItem(
        SPRAY_STORAGE_KEY,
        JSON.stringify({ ...pair, tokens: deriveSprayTokens(pair) }),
      );
    } else {
      window.sessionStorage.removeItem(SPRAY_STORAGE_KEY);
    }
  } catch {
    // Storage unavailable (private mode or blocked); the in-memory state still works.
  }
}

function applyPair(pair: AccessibleColorPair) {
  const root = document.documentElement;
  // The Career Arc scrim multiplies its accent over the portrait. A light accent
  // darkens under multiply and drops dark overlay text below AA, so it blends normally.
  if (relativeLuminance(pair.text) > relativeLuminance(pair.bg)) {
    root.setAttribute("data-accent-light", "");
  } else {
    root.removeAttribute("data-accent-light");
  }
  if (isHousePair(pair)) {
    root.setAttribute("data-house", "");
    for (const name of SPRAY_TOKEN_NAMES) {
      root.style.removeProperty(name);
    }
    return;
  }
  root.removeAttribute("data-house");
  const derived = deriveSprayTokens(pair);
  for (const name of SPRAY_TOKEN_NAMES) {
    root.style.setProperty(name, derived[name]);
  }
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function setSprayOrigin(origin?: SprayOrigin) {
  const root = document.documentElement;
  const x = origin?.x ?? Math.max(24, window.innerWidth - 56);
  const y = origin?.y ?? 32;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  root.style.setProperty("--spray-origin-x", `${Math.round(x)}px`);
  root.style.setProperty("--spray-origin-y", `${Math.round(y)}px`);
  root.style.setProperty("--spray-radius", `${Math.ceil(radius + 24)}px`);
}

const storeListeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedPair: AccessibleColorPair = HOUSE_PAIR;

function subscribeStoredPair(listener: () => void) {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
}

function getStoredPairSnapshot(): AccessibleColorPair {
  let raw: string | null = null;
  try {
    raw = window.sessionStorage.getItem(SPRAY_STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedPair = readStoredPair() ?? HOUSE_PAIR;
  }
  return cachedPair;
}

function getServerPairSnapshot(): AccessibleColorPair {
  return HOUSE_PAIR;
}

function notifyStoredPair() {
  for (const listener of storeListeners) listener();
}

function commitPair(pair: AccessibleColorPair) {
  writeStoredPair(isHousePair(pair) ? null : pair);
  applyPair(pair);
  notifyStoredPair();
}

export function HeroTokensProvider({ children }: { children: ReactNode }) {
  const pair = useSyncExternalStore(
    subscribeStoredPair,
    getStoredPairSnapshot,
    getServerPairSnapshot,
  );
  const [announcement, setAnnouncement] = useState("");
  const announceTimer = useRef<number | null>(null);

  const tokens = useMemo<HeroTokens>(
    () => ({ bg: pair.bg, text: pair.text, accent: pair.text }),
    [pair],
  );
  const isHouse = isHousePair(pair);

  useLayoutEffect(() => {
    applyPair(pair);
  }, [pair]);

  useEffect(() => {
    return () => {
      if (announceTimer.current !== null) {
        window.clearTimeout(announceTimer.current);
      }
    };
  }, []);

  const announce = useCallback(() => {
    setAnnouncement("");
    if (announceTimer.current !== null) {
      window.clearTimeout(announceTimer.current);
    }
    announceTimer.current = window.setTimeout(() => {
      announceTimer.current = null;
      setAnnouncement("New colour palette applied");
    }, 30);
  }, []);

  const randomize = useCallback((origin?: SprayOrigin) => {
    const next = getRandomAccessiblePair();
    const applyNext = () => {
      flushSync(() => {
        commitPair(next);
      });
    };

    const doc = document as DocumentWithViewTransition;
    const canBloom =
      typeof doc.startViewTransition === "function" && !prefersReducedMotion();

    if (!canBloom) {
      commitPair(next);
      announce();
      return;
    }

    try {
      activeSprayTransition?.skipTransition();
      setSprayOrigin(origin);
      document.documentElement.setAttribute("data-spray-vt", "");
      const transition = doc.startViewTransition(() => {
        applyNext();
      });
      activeSprayTransition = transition;
      void transition.finished.finally(() => {
        if (activeSprayTransition === transition) {
          activeSprayTransition = null;
          document.documentElement.removeAttribute("data-spray-vt");
        }
      });
    } catch {
      document.documentElement.removeAttribute("data-spray-vt");
      commitPair(next);
    }

    announce();
  }, [announce]);

  const reset = useCallback(() => {
    writeStoredPair(null);
    notifyStoredPair();
    if (announceTimer.current !== null) {
      window.clearTimeout(announceTimer.current);
      announceTimer.current = null;
    }
    setAnnouncement("");
  }, []);

  const value = useMemo(
    () => ({ tokens, isHouse, randomize, reset }),
    [isHouse, randomize, reset, tokens],
  );

  return (
    <HeroTokensContext.Provider value={value}>
      <div className="flex min-h-full min-w-0 flex-1 flex-col">
        {children}
        <span className="sr-only" aria-live="polite">
          {announcement}
        </span>
      </div>
    </HeroTokensContext.Provider>
  );
}

export function useHeroTokens() {
  const context = useContext(HeroTokensContext);
  if (!context) {
    throw new Error("useHeroTokens must be used within HeroTokensProvider");
  }
  return context;
}

/**
 * Inline script for the root layout. Runs before first paint on full page loads
 * and reloads, so a stored Spray colour never flashes the default house cream.
 * The provider then syncs its React state from the same stored pair.
 */
export const SPRAY_RESTORE_SCRIPT = `(function(){try{var d=JSON.parse(sessionStorage.getItem("ab-spray-pair")||"null");if(!d||!d.tokens)return;var t=d.tokens,s=document.documentElement.style;${JSON.stringify(SPRAY_TOKEN_NAMES)}.forEach(function(n){if(typeof t[n]==="string")s.setProperty(n,t[n]);});document.documentElement.removeAttribute("data-house");if(typeof d.bg==="string"&&typeof d.text==="string"){var L=function(h){var c=[1,3,5].map(function(i){var v=parseInt(h.slice(i,i+2),16)/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);});return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];};if(L(d.text)>L(d.bg))document.documentElement.setAttribute("data-accent-light","");}}catch(e){}})();`;
