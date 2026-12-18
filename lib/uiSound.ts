"use client";

// Coded tick kit: short Web Audio UI sounds built in code. No MP3 fetch or
// decode for taps, so the first press inside a user gesture plays immediately.
//
// - Tap: bandpassed noise tick at 3 kHz plus a sine body gliding 820 to 620 Hz,
//   with an optional quiet second tick at 4.5 kHz. About 25ms, peak about -21 dBFS.
// - Toggle (spray, menu, Career Arc rows): the same tick plus a short rising
//   sine 660 to 880 Hz. About 40ms, peak about -22 dBFS.
// - Hover: the tap tick about 10 dB quieter (about -30 dBFS), only on elements
//   marked data-ui-sound-hover.
// Every sound runs through a 300 Hz highpass on the bus so nothing rumbles.

const CLICK_GAP_MS = 40;
const HOVER_GAP_MS = 150;

/** Bus level that lands the tap peak near -21 dBFS (tuned by offline render). */
const TAP_LEVEL = 0.115;
const TOGGLE_LEVEL = 0.128;
/** Hover is the tap about 10 dB down. */
const HOVER_LEVEL = TAP_LEVEL * 0.32;

const BUS_HIGHPASS_HZ = 300;

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

let ctx: AudioContext | null = null;
let lastClickAt = 0;
let lastHoverAt = 0;

export type UiSoundKind = "tap" | "toggle" | "hover";

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Random pitch within ±4%. */
function pitchJitter() {
  return 1 + (Math.random() * 0.08 - 0.04);
}

/** Random level within ±10%. */
function levelJitter() {
  return 1 + (Math.random() * 0.2 - 0.1);
}

function getContext(): AudioContext | null {
  if (ctx) {
    return ctx;
  }
  if (typeof window === "undefined") {
    return null;
  }
  const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  try {
    ctx = new Ctor();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tryResume(context: AudioContext) {
  if (context.state === "running" || context.state === "closed") {
    return;
  }
  try {
    void context.resume().catch(() => {
      // Resume can be refused outside a gesture. The next gesture retries.
    });
  } catch {
    // Older engines may throw synchronously. Never surface it.
  }
}

function disconnectOnEnd(source: AudioScheduledSourceNode, nodes: AudioNode[]) {
  source.onended = () => {
    source.disconnect();
    for (const node of nodes) {
      node.disconnect();
    }
  };
}

function makeNoiseBuffer(context: BaseAudioContext) {
  const length = Math.max(1, Math.floor(context.sampleRate * 0.06));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

type ToneOptions = {
  from: number;
  to: number;
  pitchTime: number;
  level: number;
  attack: number;
  decay: number;
};

function scheduleTone(context: BaseAudioContext, bus: AudioNode, start: number, o: ToneOptions) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(o.from, start);
  osc.frequency.exponentialRampToValueAtTime(o.to, start + o.pitchTime);

  const peak = start + o.attack;
  const end = peak + o.decay;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(o.level, peak);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain);
  gain.connect(bus);
  disconnectOnEnd(osc, [gain]);
  osc.start(start);
  osc.stop(end + 0.01);
}

type NoiseOptions = {
  frequency: number;
  q: number;
  level: number;
  attack: number;
  decay: number;
};

function scheduleNoiseTick(
  context: BaseAudioContext,
  bus: AudioNode,
  noise: AudioBuffer,
  start: number,
  o: NoiseOptions,
) {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = noise;

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(o.frequency, start);
  filter.Q.setValueAtTime(o.q, start);

  const peak = start + o.attack;
  const end = peak + o.decay;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(o.level, peak);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  disconnectOnEnd(source, [filter, gain]);
  source.start(start, Math.random() * 0.03);
  source.stop(end + 0.01);
}

/**
 * Schedules one sound of the kit on any BaseAudioContext (live or offline) and
 * returns the bus node. Exported so the kit can be rendered offline for checks.
 */
export function scheduleUiSound(
  context: BaseAudioContext,
  destination: AudioNode,
  kind: UiSoundKind,
  options: { start?: number; vary?: boolean } = {},
) {
  const start = options.start ?? context.currentTime;
  const vary = options.vary ?? true;
  const pitch = vary ? pitchJitter() : 1;
  const level = vary ? levelJitter() : 1;

  const bus = context.createGain();
  const highpass = context.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.setValueAtTime(BUS_HIGHPASS_HZ, start);
  highpass.Q.setValueAtTime(0.707, start);
  bus.connect(highpass);
  highpass.connect(destination);

  const noise = makeNoiseBuffer(context);
  const base = (kind === "toggle" ? TOGGLE_LEVEL : kind === "hover" ? HOVER_LEVEL : TAP_LEVEL) * level;
  bus.gain.setValueAtTime(base, start);

  // Contact tick: 3 kHz bandpassed noise, 1ms attack, 4ms decay.
  scheduleNoiseTick(context, bus, noise, start, {
    frequency: 3000 * pitch,
    q: 1.5,
    level: 2,
    attack: 0.001,
    decay: 0.004,
  });
  // Quiet second tick at 4.5 kHz, 2ms.
  scheduleNoiseTick(context, bus, noise, start + 0.002, {
    frequency: 4500 * pitch,
    q: 1.5,
    level: 0.7,
    attack: 0.0005,
    decay: 0.002,
  });

  if (kind === "toggle") {
    // Rising sine 660 to 880 Hz, about 40ms.
    scheduleTone(context, bus, start, {
      from: 660 * pitch,
      to: 880 * pitch,
      pitchTime: 0.03,
      level: 0.55,
      attack: 0.002,
      decay: 0.036,
    });
  } else {
    // Sine body gliding 820 to 620 Hz over 15ms, 1ms attack, 22ms decay.
    scheduleTone(context, bus, start, {
      from: 820 * pitch,
      to: 620 * pitch,
      pitchTime: 0.015,
      level: 0.5,
      attack: 0.001,
      decay: 0.022,
    });
  }

  return { bus, highpass };
}

function play(kind: UiSoundKind) {
  const context = getContext();
  if (!context) {
    return;
  }
  if (context.state !== "running") {
    // Fire resume inside the gesture, but schedule synchronously.
    tryResume(context);
  }
  const { bus, highpass } = scheduleUiSound(context, context.destination, kind, {
    start: context.currentTime + 0.001,
  });
  window.setTimeout(() => {
    bus.disconnect();
    highpass.disconnect();
  }, 500);
}

/** Kept for API compatibility. The synth has nothing to preload. */
export function preloadUiSounds() {}

/** True once audio is unlocked and running. */
export function isUiAudioRunning() {
  return ctx !== null && ctx.state === "running";
}

export function unlockUiAudio(): Promise<void> {
  try {
    const context = getContext();
    if (!context || context.state === "running" || context.state === "closed") {
      return Promise.resolve();
    }
    return context.resume().catch(() => {
      // Resume can be refused outside a gesture. The next gesture retries.
    });
  } catch {
    return Promise.resolve();
  }
}

/** Hover tick: the tap, about 10 dB quieter. Callers gate it to opted-in elements. */
export function playUiHover() {
  try {
    if (!ctx || reducedMotion()) {
      return;
    }
    if (ctx.state !== "running") {
      tryResume(ctx);
      return;
    }
    const now = performance.now();
    if (now - lastHoverAt < HOVER_GAP_MS) {
      return;
    }
    lastHoverAt = now;
    play("hover");
  } catch {
    // Audio failures must not surface to the page.
  }
}

/** Press sound for taps, or the toggle variant for on/off controls. */
export function playUiClick(kind: "tap" | "toggle" = "tap") {
  try {
    if (reducedMotion()) {
      return;
    }
    const now = performance.now();
    if (now - lastClickAt < CLICK_GAP_MS) {
      return;
    }
    lastClickAt = now;
    play(kind);
  } catch {
    // Audio failures must not surface to the page.
  }
}

const COPY_EMAIL_SRC = "/sounds/orc-male-goodbye-01.mp3";
const COPY_EMAIL_GAIN = 0.55;

let copyRaw: ArrayBuffer | null = null;
let copyBuffer: AudioBuffer | null = null;
let copyFetch: Promise<void> | null = null;
let copyDecode: Promise<void> | null = null;
let copySource: AudioBufferSourceNode | null = null;
let copyElement: HTMLAudioElement | null = null;

/** Fetch the Copy Email easter-egg clip ahead of the first click. */
export function preloadCopyEmailSound() {
  if (copyRaw || copyFetch || typeof window === "undefined") {
    return;
  }
  copyFetch = fetch(COPY_EMAIL_SRC)
    .then((response) => (response.ok ? response.arrayBuffer() : null))
    .then((raw) => {
      if (raw) {
        copyRaw = raw;
      }
    })
    .catch(() => {
      // A missing file must not surface to the page.
    })
    .finally(() => {
      copyFetch = null;
    });
}

function decodeCopyEmail(context: AudioContext) {
  if (copyBuffer || !copyRaw || copyDecode) {
    return;
  }
  copyDecode = context
    .decodeAudioData(copyRaw.slice(0))
    .then((buffer) => {
      copyBuffer = buffer;
    })
    .catch(() => {
      // Keep the raw bytes; the element fallback still works.
    })
    .finally(() => {
      copyDecode = null;
    });
}

function stopCopyEmail() {
  if (copySource) {
    try {
      copySource.stop();
    } catch {
      // Already stopped.
    }
    copySource.disconnect();
    copySource = null;
  }
  if (copyElement) {
    try {
      copyElement.pause();
      copyElement.currentTime = 0;
    } catch {
      // Ignore.
    }
  }
}

function playCopyElement() {
  try {
    if (!copyElement) {
      copyElement = new Audio(COPY_EMAIL_SRC);
      copyElement.preload = "auto";
    }
    copyElement.volume = COPY_EMAIL_GAIN;
    copyElement.currentTime = 0;
    void copyElement.play().catch(() => {
      // Playback can be refused; never surface it.
    });
  } catch {
    // Ignore.
  }
}

/**
 * Copy Email easter egg. Plays on the first click even if the clip is not
 * decoded yet: falls back to an HTMLAudioElement started inside the gesture.
 */
export function playCopyEmailSound() {
  try {
    if (reducedMotion()) {
      return;
    }
    stopCopyEmail();

    const context = getContext();
    if (!context) {
      playCopyElement();
      return;
    }
    if (context.state !== "running") {
      tryResume(context);
    }

    if (copyBuffer) {
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = copyBuffer;
      gain.gain.value = COPY_EMAIL_GAIN;
      source.connect(gain);
      gain.connect(context.destination);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (copySource === source) {
          copySource = null;
        }
      };
      copySource = source;
      source.start();
      return;
    }

    // Not decoded yet: play through the element inside this gesture so the
    // first click is never silent, and decode in the background for next time.
    if (!copyRaw) {
      preloadCopyEmailSound();
    }
    playCopyElement();
    if (copyRaw) {
      decodeCopyEmail(context);
    } else if (copyFetch) {
      void copyFetch.then(() => decodeCopyEmail(context));
    }
  } catch {
    // Audio failures must not surface to the page.
  }
}
