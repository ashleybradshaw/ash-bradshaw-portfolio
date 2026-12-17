"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const RevealField = dynamic(() => import("@/components/RevealField"), {
  ssr: false,
});

export function PortraitRevealGate() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setOn(!reduce.matches);
    };

    sync();
    reduce.addEventListener("change", sync);
    return () => {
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
