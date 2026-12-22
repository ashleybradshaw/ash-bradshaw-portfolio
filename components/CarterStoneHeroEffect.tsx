"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { CarterStoneHeroShader } from "@/components/CarterStoneHeroShader";
import { CarterStoneWordmark } from "@/components/CarterStoneWordmark";
import type { Project } from "@/lib/content/types";
import { carterStoneHeroBaseSrc } from "@/lib/carter-stone-hero";
import { projectHeroAlt } from "@/lib/projectHeroAlt";

type CarterStoneHeroEffectProps = {
  project: Pick<
    Project,
    "heroImage" | "heroAlt" | "title" | "objectPosition"
  >;
  priority?: boolean;
  sizes: string;
  imageClassName?: string;
};

export function CarterStoneHeroEffect({
  project,
  priority,
  sizes,
  imageClassName = "object-cover",
}: CarterStoneHeroEffectProps) {
  const [shaderActive, setShaderActive] = useState(false);
  const handleShaderActive = useCallback((active: boolean) => {
    setShaderActive(active);
  }, []);

  const baseSrc = carterStoneHeroBaseSrc(project.heroImage);
  const objectPosition = project.objectPosition ?? "center center";
  const alt = projectHeroAlt(project);

  return (
    <>
      <Image
        src={shaderActive ? baseSrc : project.heroImage}
        alt={alt}
        fill
        priority={priority}
        className={imageClassName}
        style={{ objectPosition }}
        sizes={sizes}
      />
      <CarterStoneHeroShader
        onActiveChange={handleShaderActive}
        className="absolute inset-0 z-[1]"
      />
      <CarterStoneWordmark className="z-[2]" />
    </>
  );
}
