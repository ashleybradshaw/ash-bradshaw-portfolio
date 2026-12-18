"use client";

// Pure Web Audio synth UI sounds. No MP3 fetch or decode, so the first
// tap or click inside a user gesture plays immediately.

const HOVER_GAP_MS = 75;
const CLICK_GAP_MS = 40;
const HOVER_GAIN = 0.18;
const CLICK_GAIN = 0.28;

const SWITCH_TONES = [
  { from: 128, to: 68 },
  { from: 146, to: 76 },
  { from: 166, to: 86 },
] as const;

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastHoverAt = 0;
let lastClickAt = 0;
let lastSwitchIndex = -1;

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function jitter() {
  return 1 + (Math.random() * 0.04 - 0.02);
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
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.05));
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
  } catch {
    ctx = null;
    noiseBuffer = null;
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

type ToneOptions = {
  type: OscillatorType;
  from: number;
  to: number;
  pitchTime: number;
  level: number;
  attack: number;
  decay: number;
  /** Optional static low-pass, or a sweep from -> to over the decay. */
  lowpass?: { from: number; to?: number };
};

function playTone(context: AudioContext, master: GainNode, start: number, o: ToneOptions) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  const chain: AudioNode[] = [gain];
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.from, start);
  osc.frequency.exponentialRampToValueAtTime(o.to, start + o.pitchTime);

  // Soft attack from silence, smooth exponential decay, and the oscillator
  // keeps running well past the decay so nothing is cut off.
  const peak = start + o.attack;
  const end = peak + o.decay;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(o.level, peak);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain);
  let tail: AudioNode = gain;
  if (o.lowpass) {
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.setValueAtTime(0.7, start);
    filter.frequency.setValueAtTime(o.lowpass.from, start);
    if (o.lowpass.to) {
      filter.frequency.exponentialRampToValueAtTime(o.lowpass.to, end);
    }
    gain.connect(filter);
    tail = filter;
    chain.push(filter);
  }
  tail.connect(master);
  disconnectOnEnd(osc, chain);
  osc.start(start);
  osc.stop(end + 0.12);
}

type NoiseOptions = {
  type: BiquadFilterType;
  frequency: number;
  q: number;
  level: number;
  duration: number;
};

function playNoiseTick(context: AudioContext, master: GainNode, start: number, o: NoiseOptions) {
  if (!noiseBuffer) {
    return;
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = noiseBuffer;

  filter.type = o.type;
  filter.frequency.setValueAtTime(o.frequency, start);
  filter.Q.setValueAtTime(o.q, start);

  const peak = start + 0.0012;
  const end = peak + o.duration;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(o.level, peak);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  disconnectOnEnd(source, [filter, gain]);
  source.start(start, Math.random() * 0.03);
  source.stop(end + 0.02);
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

export function playUiSwitch() {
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

    // Rotate through the three tones so the same one never repeats back to back.
    const step = 1 + Math.floor(Math.random() * (SWITCH_TONES.length - 1));
    const index = lastSwitchIndex < 0 ? Math.floor(Math.random() * SWITCH_TONES.length) : (lastSwitchIndex + step) % SWITCH_TONES.length;
    const tone = SWITCH_TONES[index] ?? SWITCH_TONES[0];

    lastHoverAt = now;
    lastSwitchIndex = index;

    const context = ctx;
    const start = context.currentTime + 0.001;
    const master = context.createGain();
    master.gain.setValueAtTime(HOVER_GAIN, start);
    master.connect(context.destination);

    const drift = jitter();
    // Warm fundamental body.
    playTone(context, master, start, {
      type: "triangle",
      from: tone.from * drift,
      to: tone.to * drift,
      pitchTime: 0.05,
      level: 1,
      attack: 0.003,
      decay: 0.08,
      lowpass: { from: 1400 },
    });
    // Quiet fifth above, filtered so it reads as resonance rather than a beep.
    playTone(context, master, start, {
      type: "sine",
      from: tone.from * 1.5 * drift,
      to: tone.to * 1.5 * drift,
      pitchTime: 0.05,
      level: 0.18,
      attack: 0.003,
      decay: 0.06,
      lowpass: { from: 1200, to: 360 },
    });
    // Soft damped wood contact.
    playNoiseTick(context, master, start, {
      type: "lowpass",
      frequency: 800,
      q: 0.8,
      level: 0.22,
      duration: 0.007,
    });

    window.setTimeout(() => master.disconnect(), 500);
  } catch {
    // Audio failures must not surface to the page.
  }
}

export function playUiClick() {
  try {
    if (reducedMotion()) {
      return;
    }

    const now = performance.now();
    if (now - lastClickAt < CLICK_GAP_MS) {
      return;
    }

    const context = getContext();
    if (!context) {
      return;
    }
    if (context.state !== "running") {
      // Fire resume inside the gesture, but schedule synchronously.
      tryResume(context);
    }

    lastClickAt = now;

    const start = context.currentTime + 0.001;
    const master = context.createGain();
    master.gain.setValueAtTime(CLICK_GAIN, start);
    master.connect(context.destination);

    const drift = jitter();
    // Warm damped body with a long, smooth tail.
    playTone(context, master, start, {
      type: "sine",
      from: 235 * drift,
      to: 148 * drift,
      pitchTime: 0.045,
      level: 1,
      attack: 0.002,
      decay: 0.08,
    });
    // Soft harmonic shimmer for depth on phone and desktop speakers.
    playTone(context, master, start, {
      type: "triangle",
      from: 352 * drift,
      to: 260 * drift,
      pitchTime: 0.045,
      level: 0.27,
      attack: 0.002,
      decay: 0.055,
      lowpass: { from: 1500 },
    });
    // Gentle contact transient.
    playNoiseTick(context, master, start, {
      type: "bandpass",
      frequency: 1400,
      q: 1.2,
      level: 0.3,
      duration: 0.005,
    });

    window.setTimeout(() => master.disconnect(), 500);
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
