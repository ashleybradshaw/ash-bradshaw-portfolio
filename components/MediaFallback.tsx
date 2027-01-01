"use client";

import { RotateCw } from "lucide-react";

type MediaFallbackProps = {
  alt: string;
  onRetry: () => void;
};

/** Soft off-cream tile shown when both the clip and its poster fail. */
export function MediaFallback({ alt, onRetry }: MediaFallbackProps) {
  return (
    <div
      className="media-fallback"
      role="img"
      aria-label={alt}
      data-media-fallback=""
    >
      <p className="media-fallback-alt type-small">{alt}</p>
      <button type="button" className="media-fallback-retry type-link" onClick={onRetry}>
        <RotateCw size={12} strokeWidth={1.75} aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}
