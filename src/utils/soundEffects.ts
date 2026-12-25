const SFX_STORAGE_KEY = 'keepsake_sfx_muted';

let sharedCtx: AudioContext | null = null;
let cachedMuted: boolean | null = null;
let heartStepCounter = 0;

function readInitialMuted(): boolean {
  if (cachedMuted !== null) return cachedMuted;
  try {
    cachedMuted = window.localStorage.getItem(SFX_STORAGE_KEY) === '1';
  } catch {
    cachedMuted = false;
  }
  return cachedMuted;
}

export function isSfxMuted(): boolean {
  return readInitialMuted();
}

export function setSfxMuted(muted: boolean): void {
  cachedMuted = muted;
  try {
    window.localStorage.setItem(SFX_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore restricted storage environments
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedCtx) return sharedCtx;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    sharedCtx = new AudioCtx();
    return sharedCtx;
  } catch {
    return null;
  }
}

/**
 * Attempts to unlock the shared Web Audio context (safe inside gesture handlers
 * and silently ignored if the browser blocks pre-gesture playback).
 */
export function unlockAudioContext(): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined);
  }
  return ctx.state === 'running';
}

interface ToneOptions {
  freq: number;
  endFreq?: number;
  type?: OscillatorType;
  gain: number;
  duration: number;
  delay?: number;
  attack?: number;
}

function scheduleTone(ctx: AudioContext, opts: ToneOptions): void {
  const start = ctx.currentTime + (opts.delay ?? 0);
  const attack = opts.attack ?? 0.014;
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(opts.freq, start);
  if (opts.endFreq && opts.endFreq !== opts.freq) {
    osc.frequency.exponentialRampToValueAtTime(opts.endFreq, start + opts.duration);
  }

  gainNode.gain.setValueAtTime(0.0001, start);
  gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.gain), start + attack);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, start + opts.duration);

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + opts.duration + 0.03);
}

function withReadyContext(fn: (ctx: AudioContext) => void, requireAlreadyRunning = false): void {
  if (isSfxMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    if (requireAlreadyRunning) {
      void ctx.resume().catch(() => undefined);
      return;
    }
    void ctx
      .resume()
      .then(() => {
        if (!isSfxMuted()) fn(ctx);
      })
      .catch(() => undefined);
    return;
  }

  try {
    fn(ctx);
  } catch {
    // Gracefully skip audio on unsupported environments
  }
}

// Soft G-major pentatonic celesta notes for the flower bloom sequence
const BLOOM_SCALE = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0];

/** Soft harp/celesta petal bloom chime played during the flower opening sequence. */
export function playBloomNote(stepIndex: number): void {
  const freq = BLOOM_SCALE[Math.abs(stepIndex) % BLOOM_SCALE.length];
  withReadyContext((ctx) => {
    scheduleTone(ctx, {
      freq,
      type: 'sine',
      gain: 0.065,
      duration: 0.72,
      attack: 0.02,
    });
    scheduleTone(ctx, {
      freq: freq * 2,
      type: 'triangle',
      gain: 0.022,
      duration: 0.42,
      delay: 0.015,
      attack: 0.01,
    });
  }, true);
}

/** Shimmering ascending chord sweep when clicking anywhere to enter the phone. */
export function playBloomEnter(): void {
  withReadyContext((ctx) => {
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((freq, i) => {
      scheduleTone(ctx, {
        freq,
        type: i % 2 === 0 ? 'triangle' : 'sine',
        gain: 0.068 - i * 0.006,
        duration: 0.75,
        delay: i * 0.065,
        attack: 0.018,
      });
    });
  });
}

/** Warm cheerful two-tone retro pastel phone unlock chime. */
export function playUnlock(): void {
  withReadyContext((ctx) => {
    scheduleTone(ctx, {
      freq: 523.25,
      type: 'triangle',
      gain: 0.085,
      duration: 0.22,
      delay: 0,
      attack: 0.01,
    });
    scheduleTone(ctx, {
      freq: 783.99,
      type: 'sine',
      gain: 0.095,
      duration: 0.36,
      delay: 0.08,
      attack: 0.012,
    });
    scheduleTone(ctx, {
      freq: 1046.5,
      type: 'sine',
      gain: 0.045,
      duration: 0.38,
      delay: 0.14,
      attack: 0.012,
    });
  });
}

/** Soft upward pastel bubble pop when launching a phone app. */
export function playAppOpen(): void {
  withReadyContext((ctx) => {
    scheduleTone(ctx, {
      freq: 360,
      endFreq: 640,
      type: 'sine',
      gain: 0.075,
      duration: 0.12,
      attack: 0.008,
    });
    scheduleTone(ctx, {
      freq: 720,
      type: 'triangle',
      gain: 0.032,
      duration: 0.14,
      delay: 0.03,
      attack: 0.008,
    });
  });
}

/** Soft downward tactile pop when returning to the phone home screen. */
export function playAppClose(): void {
  withReadyContext((ctx) => {
    scheduleTone(ctx, {
      freq: 520,
      endFreq: 310,
      type: 'sine',
      gain: 0.065,
      duration: 0.11,
      attack: 0.008,
    });
  });
}

/** Sparkling crystalline heart burst pop with gentle harmonic pitch variety. */
export function playHeartPop(): void {
  const palette = [659.25, 739.99, 783.99, 880.0, 987.77];
  const base = palette[heartStepCounter % palette.length];
  heartStepCounter += 1;

  withReadyContext((ctx) => {
    scheduleTone(ctx, {
      freq: base,
      endFreq: base * 1.18,
      type: 'sine',
      gain: 0.072,
      duration: 0.16,
      attack: 0.008,
    });
    scheduleTone(ctx, {
      freq: base * 1.5,
      type: 'triangle',
      gain: 0.042,
      duration: 0.22,
      delay: 0.045,
      attack: 0.01,
    });
  });
}

/** Crisp, gentle 35mm film camera shutter click for the Photo Gallery. */
export function playPhotoShutter(): void {
  withReadyContext((ctx) => {
    // Brief filtered noise burst + subtle mechanical tick
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.045);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const env = Math.pow(1 - i / length, 2.6);
      data[i] = (Math.random() * 2 - 1) * env * 0.35;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    scheduleTone(ctx, {
      freq: 260,
      endFreq: 140,
      type: 'triangle',
      gain: 0.055,
      duration: 0.05,
      delay: 0.012,
      attack: 0.004,
    });
  });
}

/** Warm wooden marimba tap for Memory Map pin selection and dropping. */
export function playPinDrop(): void {
  withReadyContext((ctx) => {
    scheduleTone(ctx, {
      freq: 587.33,
      endFreq: 523.25,
      type: 'triangle',
      gain: 0.08,
      duration: 0.14,
      attack: 0.006,
    });
    scheduleTone(ctx, {
      freq: 880,
      type: 'sine',
      gain: 0.04,
      duration: 0.16,
      delay: 0.03,
      attack: 0.008,
    });
  });
}

/** Cheerful ascending triad when checking off a New Year's resolution. */
export function playGoalChime(): void {
  withReadyContext((ctx) => {
    const triad = [523.25, 659.25, 783.99];
    triad.forEach((freq, i) => {
      scheduleTone(ctx, {
        freq,
        type: 'sine',
        gain: 0.072,
        duration: 0.28,
        delay: i * 0.06,
        attack: 0.01,
      });
    });
  });
}

/** Subtle tactile tick for secondary buttons, tabs, and toggles. */
export function playSoftTap(): void {
  withReadyContext((ctx) => {
    scheduleTone(ctx, {
      freq: 460,
      endFreq: 390,
      type: 'sine',
      gain: 0.045,
      duration: 0.065,
      attack: 0.005,
    });
  });
}
