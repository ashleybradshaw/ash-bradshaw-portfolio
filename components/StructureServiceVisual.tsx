"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useState } from "react";

const CapabilityStage = dynamic(
  () =>
    import("@/components/CapabilityStage").then((mod) => mod.CapabilityStage),
  { ssr: false },
);

type StructureServiceVisualProps = {
  src: string;
  alt: string;
};

export function StructureServiceVisual({
  src,
  alt,
}: StructureServiceVisualProps) {
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleReady = useCallback(() => {
    setLive(true);
  }, []);

  const handleUnavailable = useCallback(() => {
    setFailed(true);
    setLive(false);
  }, []);

  return (
    <div className="relative h-[209px] w-full overflow-hidden rounded-sm">
      <Image
        src={src}
        alt={alt}
        fill
        className={`object-cover object-center transition-opacity duration-[400ms] ease-in-out ${
          live && !failed ? "opacity-0 print:opacity-100" : "opacity-100"
        }`}
        sizes="(min-width: 1024px) 428px, 100vw"
      />
      {failed ? null : (
        <CapabilityStage
          illustration="structure"
          onReady={handleReady}
          onUnavailable={handleUnavailable}
        />
      )}
    </div>
  );
}
