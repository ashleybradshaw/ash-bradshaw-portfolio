/** Base plate image under the live shader (paired with `hero.webp` fallback). */
export function carterStoneHeroBaseSrc(heroImage: string) {
  if (heroImage.endsWith("/hero.webp")) {
    return heroImage.replace(/\/hero\.webp$/, "/hero-base.webp");
  }
  return heroImage.replace(/(\.[^./]+)$/, "-base$1");
}