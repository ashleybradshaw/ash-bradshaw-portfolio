"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const RevealField = dynamic(() => import("@/components/RevealField"), {
  ssr: false,
});

export function PortraitRevealGate() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setOn(hover.matches && !reduce.matches);
    };

    sync();
    hover.addEventListener("change", sync);
    reduce.addEventListener("change", sync);
    return () => {
      hover.removeEventListener("change", sync);
      reduce.removeEventListener("change", sync);
    };
  }, []);

  if (!on) {
    return null;
  }

  return (
    <RevealField
      src="/ashley-portrait.webp"
      width={2800}
      height={2061}
      focus={[0.5, 0.68]}
      className="pointer-events-none absolute inset-0"
    />
  );
}
