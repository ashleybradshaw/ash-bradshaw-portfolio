"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

export type NavTrailData = {
  /** Route the trail was registered on, so a stale trail never leaks to another page. */
  pathname: string;
  parentHref: string;
  parentLabel: string;
  current: string;
  /** id of the element whose scroll progress drives the reading runner. */
  progressId: string;
};

type NavTrailContextValue = {
  trail: NavTrailData | null;
  setTrail: (trail: NavTrailData | null) => void;
};

const NavTrailContext = createContext<NavTrailContextValue | null>(null);

/** Holds the article trail for the nav. Mounted once in the root layout. */
export function NavTrailProvider({ children }: { children: ReactNode }) {
  const [trail, setTrail] = useState<NavTrailData | null>(null);
  const value = useMemo(() => ({ trail, setTrail }), [trail]);

  return (
    <NavTrailContext.Provider value={value}>
      {children}
    </NavTrailContext.Provider>
  );
}

/** Trail for the current route, or null. Returns null outside the provider. */
export function useNavTrail(): NavTrailData | null {
  const context = useContext(NavTrailContext);
  const pathname = usePathname();

  if (!context?.trail || context.trail.pathname !== pathname) {
    return null;
  }

  return context.trail;
}

type NavTrailProps = Omit<NavTrailData, "pathname">;

/**
 * Rendered by an article page. Registers the trail while mounted and clears it
 * on unmount or route change, so leaving an article removes the runner and crumb.
 */
export function NavTrail({
  parentHref,
  parentLabel,
  current,
  progressId,
}: NavTrailProps) {
  const context = useContext(NavTrailContext);
  const setTrail = context?.setTrail;
  const pathname = usePathname();

  useEffect(() => {
    if (!setTrail) {
      return;
    }

    setTrail({ pathname, parentHref, parentLabel, current, progressId });
    return () => setTrail(null);
  }, [setTrail, pathname, parentHref, parentLabel, current, progressId]);

  return null;
}
