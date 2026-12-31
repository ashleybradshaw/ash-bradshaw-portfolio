type GalleryEntry = {
  video: HTMLVideoElement;
  ratio: number;
};

const entries = new Map<HTMLVideoElement, GalleryEntry>();

function syncGalleryPlayback() {
  let best: GalleryEntry | null = null;

  for (const entry of entries.values()) {
    if (entry.ratio < 0.35) {
      continue;
    }
    if (!best || entry.ratio > best.ratio) {
      best = entry;
    }
  }

  for (const entry of entries.values()) {
    if (best && entry.video === best.video) {
      void entry.video.play().catch(() => {
        // Autoplay can still be blocked; the poster stays visible.
      });
    } else {
      entry.video.pause();
    }
  }
}

/** Report how much of a gallery clip is in view. Only the most visible clip plays. */
export function reportGalleryVisibility(
  video: HTMLVideoElement,
  ratio: number,
) {
  entries.set(video, { video, ratio });
  syncGalleryPlayback();
}

export function releaseGalleryVideo(video: HTMLVideoElement) {
  entries.delete(video);
  video.pause();
  syncGalleryPlayback();
}
