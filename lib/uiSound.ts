"use client";

const SOURCES = [
  "/sounds/switch-005.mp3",
  "/sounds/switch-006.mp3",
  "/sounds/switch-007.mp3",
] as const;

const MIN_GAP_MS = 80;
const GAIN = 0.18;

const rawCache: Array<ArrayBuffer | null> = [null, null, null];
const decoded: Array<AudioBuffer | null> = [null, null, null];
const decoding: Array<Promise<void> | null> = [null, null, null];

let ctx: AudioContext | null = null;
let preloadStarted = false;
let lastPlayedAt = 0;
let lastIndex = -1;
let unlockChain: Promise<void> = Promise.resolve();

async function fetchOne(index: number) {
  try {
    const response = await fetch(SOURCES[index]);
    if (!response.ok) {
      return;
    }
    rawCache[index] = await response.arrayBuffer();
    if (ctx && ctx.state === "running") {
      await decodeIndex(index);
    }
  } catch {
    // A missing file must not surface to the page.
  }
}

function decodeIndex(index: number): Promise<void> {
  if (decoded[index] || !ctx || !rawCache[index]) {
    return Promise.resolve();
  }
  const pending = decoding[index];
  if (pending) {
    return pending;
  }

  const context = ctx;
  const raw = rawCache[index];
  if (!raw) {
    return Promise.resolve();
  }

  const task = context
    .decodeAudioData(raw.slice(0))
    .then((buffer) => {
      decoded[index] = buffer;
    })
    .catch(() => {
      // Leave the ArrayBuffer cached so a later gesture can try again.
    })
    .finally(() => {
      decoding[index] = null;
    });
  decoding[index] = task;
  return task;
}

export function preloadUiSounds() {
  if (preloadStarted) {
    return;
  }
  preloadStarted = true;

  void (async () => {
    await fetchOne(0);
    await Promise.all([fetchOne(1), fetchOne(2)]);
  })();
}

export function unlockUiAudio(): Promise<void> {
  unlockChain = unlockChain.then(async () => {
    const Ctor = window.AudioContext;
    if (!Ctor) {
      return;
    }
    if (!ctx) {
      ctx = new Ctor();
    }
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    await decodeIndex(0);
    await Promise.all([decodeIndex(1), decodeIndex(2)]);
  }).catch(() => {
    // Resume or decode can fail before a gesture. The next gesture retries.
  });
  return unlockChain;
}

export function playUiSwitch() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const ready: number[] = [];
  for (let index = 0; index < decoded.length; index += 1) {
    if (decoded[index]) {
      ready.push(index);
    }
  }
  if (ready.length === 0 || !ctx) {
    return;
  }

  const now = performance.now();
  if (now - lastPlayedAt < MIN_GAP_MS) {
    return;
  }

  let pick = ready[Math.floor(Math.random() * ready.length)] ?? ready[0];
  if (pick === undefined) {
    return;
  }
  if (ready.length >= 2 && pick === lastIndex) {
    const pool = ready.filter((index) => index !== lastIndex);
    pick = pool[Math.floor(Math.random() * pool.length)] ?? pick;
  }

  const buffer = decoded[pick];
  if (!buffer) {
    return;
  }

  lastPlayedAt = now;
  lastIndex = pick;

  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = 0.96 + Math.random() * 0.08;
  gain.gain.value = GAIN;
  source.connect(gain);
  gain.connect(ctx.destination);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };
  source.start();
}
