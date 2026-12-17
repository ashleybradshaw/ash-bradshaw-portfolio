"use client";

const CLICK_SRC = "/sounds/click-005.mp3";
const SWITCH_SRCS = [
  "/sounds/switch-005.mp3",
  "/sounds/switch-006.mp3",
  "/sounds/switch-007.mp3",
] as const;

const HOVER_GAP_MS = 80;
const CLICK_GAP_MS = 40;
const HOVER_GAIN = 0.18;
const CLICK_GAIN = 0.32;

type Slot = {
  raw: ArrayBuffer | null;
  decoded: AudioBuffer | null;
  decoding: Promise<void> | null;
};

function emptySlot(): Slot {
  return { raw: null, decoded: null, decoding: null };
}

const clickSlot = emptySlot();
const switchSlots = [emptySlot(), emptySlot(), emptySlot()];

let ctx: AudioContext | null = null;
let preloadStarted = false;
let lastHoverAt = 0;
let lastClickAt = 0;
let lastSwitchIndex = -1;
let unlockChain: Promise<void> = Promise.resolve();

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

async function fetchSlot(slot: Slot, src: string) {
  try {
    const response = await fetch(src);
    if (!response.ok) {
      return;
    }
    slot.raw = await response.arrayBuffer();
    if (ctx && ctx.state === "running") {
      await decodeSlot(slot);
    }
  } catch {
    // A missing file must not surface to the page.
  }
}

function decodeSlot(slot: Slot): Promise<void> {
  if (slot.decoded || !ctx || !slot.raw) {
    return Promise.resolve();
  }
  if (slot.decoding) {
    return slot.decoding;
  }

  const context = ctx;
  const raw = slot.raw;
  const task = context
    .decodeAudioData(raw.slice(0))
    .then((buffer) => {
      slot.decoded = buffer;
    })
    .catch(() => {
      // Leave the ArrayBuffer cached so a later gesture can try again.
    })
    .finally(() => {
      slot.decoding = null;
    });
  slot.decoding = task;
  return task;
}

function startBuffer(buffer: AudioBuffer, gainValue: number, rateMin: number, rateMax: number) {
  if (!ctx) {
    return;
  }
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rateMin + Math.random() * (rateMax - rateMin);
  gain.gain.value = gainValue;
  source.connect(gain);
  gain.connect(ctx.destination);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };
  source.start();
}

export function preloadUiSounds() {
  if (preloadStarted) {
    return;
  }
  preloadStarted = true;

  void (async () => {
    await fetchSlot(clickSlot, CLICK_SRC);
    const fineHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fineHover) {
      return;
    }
    await fetchSlot(switchSlots[0], SWITCH_SRCS[0]);
    await Promise.all([
      fetchSlot(switchSlots[1], SWITCH_SRCS[1]),
      fetchSlot(switchSlots[2], SWITCH_SRCS[2]),
    ]);
  })();
}

export function unlockUiAudio(): Promise<void> {
  unlockChain = unlockChain
    .then(async () => {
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
      await decodeSlot(clickSlot);
      await Promise.all(switchSlots.map((slot) => decodeSlot(slot)));
    })
    .catch(() => {
      // Resume or decode can fail before a gesture. The next gesture retries.
    });
  return unlockChain;
}

export function playUiSwitch() {
  if (reducedMotion()) {
    return;
  }

  const ready: number[] = [];
  for (let index = 0; index < switchSlots.length; index += 1) {
    if (switchSlots[index]?.decoded) {
      ready.push(index);
    }
  }
  if (ready.length === 0 || !ctx) {
    return;
  }

  const now = performance.now();
  if (now - lastHoverAt < HOVER_GAP_MS) {
    return;
  }

  let pick = ready[Math.floor(Math.random() * ready.length)] ?? ready[0];
  if (pick === undefined) {
    return;
  }
  if (ready.length >= 2 && pick === lastSwitchIndex) {
    const pool = ready.filter((index) => index !== lastSwitchIndex);
    pick = pool[Math.floor(Math.random() * pool.length)] ?? pick;
  }

  const buffer = switchSlots[pick]?.decoded;
  if (!buffer) {
    return;
  }

  lastHoverAt = now;
  lastSwitchIndex = pick;
  startBuffer(buffer, HOVER_GAIN, 0.96, 1.04);
}

export function playUiClick() {
  if (reducedMotion()) {
    return;
  }
  if (!clickSlot.decoded && !clickSlot.raw) {
    return;
  }

  const now = performance.now();
  if (now - lastClickAt < CLICK_GAP_MS) {
    return;
  }
  lastClickAt = now;

  if (clickSlot.decoded && ctx) {
    startBuffer(clickSlot.decoded, CLICK_GAIN, 0.98, 1.02);
    return;
  }

  void unlockUiAudio().then(() => {
    if (!clickSlot.decoded || !ctx) {
      return;
    }
    startBuffer(clickSlot.decoded, CLICK_GAIN, 0.98, 1.02);
  });
}
