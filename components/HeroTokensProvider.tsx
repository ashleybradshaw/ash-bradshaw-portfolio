"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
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

type HeroTokensContextValue = {
  tokens: HeroTokens;
  isHouse: boolean;
  randomize: () => void;
  reset: () => void;
};

const HeroTokensContext = createContext<HeroTokensContextValue | null>(null);

export function HeroTokensProvider({ children }: { children: ReactNode }) {
  const [pair, setPair] = useState<AccessibleColorPair>(HOUSE_PAIR);
  const [announcement, setAnnouncement] = useState("");
  const announceTimer = useRef<number | null>(null);

  const tokens = useMemo<HeroTokens>(
    () => ({ bg: pair.bg, text: pair.text, accent: pair.text }),
    [pair],
  );
  const isHouse = isHousePair(pair);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (isHousePair(pair)) {
      for (const name of SPRAY_TOKEN_NAMES) {
        root.style.removeProperty(name);
      }
      return;
    }

    const derived = deriveSprayTokens(pair);
    for (const name of SPRAY_TOKEN_NAMES) {
      root.style.setProperty(name, derived[name]);
    }
  }, [pair]);

  useEffect(() => {
    return () => {
      if (announceTimer.current !== null) {
        window.clearTimeout(announceTimer.current);
      }
    };
  }, []);

  const randomize = useCallback(() => {
    setPair(getRandomAccessiblePair());
    setAnnouncement("");
    if (announceTimer.current !== null) {
      window.clearTimeout(announceTimer.current);
    }
    announceTimer.current = window.setTimeout(() => {
      announceTimer.current = null;
      setAnnouncement("New colour palette applied");
    }, 30);
  }, []);

  const reset = useCallback(() => {
    setPair(HOUSE_PAIR);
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
