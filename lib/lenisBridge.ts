type LenisScrollOptions = {
  immediate?: boolean;
  force?: boolean;
  offset?: number;
};

type LenisScroll = (
  target: number | HTMLElement,
  options?: LenisScrollOptions,
) => void;

let scrollWithLenis: LenisScroll | null = null;

export function registerLenisScroll(scroll: LenisScroll | null) {
  scrollWithLenis = scroll;
}

/** Scroll through the live Lenis instance. Returns false when Lenis is not running. */
export function scrollToWithLenis(target: number): boolean {
  if (!scrollWithLenis) {
    return false;
  }
  scrollWithLenis(target);
  return true;
}
