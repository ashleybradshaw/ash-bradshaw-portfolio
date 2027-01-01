/** Preload one hero poster or first frame. Other media stays lazy. */
export function HeroPreload({ href }: { href: string }) {
  return (
    <link rel="preload" as="image" href={href} fetchPriority="high" />
  );
}
