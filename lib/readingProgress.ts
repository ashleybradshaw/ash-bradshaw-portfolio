const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export type ReadingProgressMeasure = {
  progress: number;
  top: number;
  height: number;
  distance: number;
};

/** Same body-progress math the nav reading runner uses. */
export function measureReadingProgress(
  target: HTMLElement,
): ReadingProgressMeasure {
  const rect = target.getBoundingClientRect();
  const viewport = window.innerHeight;
  const scrollY = window.scrollY;
  const top = rect.top + scrollY;
  const distance = rect.height - viewport;
  let progress: number;

  if (distance <= 0) {
    progress = rect.bottom <= viewport ? 1 : 0;
  } else {
    progress = clamp01((scrollY - top) / distance);
  }

  if (rect.bottom <= viewport) {
    progress = 1;
  }

  return { progress, top, height: rect.height, distance };
}

/** Progress value at which a section start meets the runner's measure. */
export function sectionTickProgress(
  section: HTMLElement,
  measure: ReadingProgressMeasure,
) {
  const sectionTop = section.getBoundingClientRect().top + window.scrollY;
  if (measure.distance <= 0) {
    return measure.height <= 0
      ? 0
      : clamp01((sectionTop - measure.top) / measure.height);
  }

  return clamp01((sectionTop - measure.top) / measure.distance);
}
