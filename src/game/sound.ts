/**
 * Placeholder audio — tiny WebAudio synth, zero assets, zero deps.
 *
 * Every cue is a short oscillator blip generated on the fly. This is
 * intentionally a *placeholder* layer: it gives the game arcade-style
 * feedback now, and can be swapped for real samples later without
 * touching any call sites.
 *
 * Design rules:
 *  - Never throw. Audio is a nice-to-have; a missing/blocked AudioContext
 *    must never break gameplay.
 *  - Lazy-init on first play() so we satisfy the browser autoplay policy
 *    (AudioContext can only start after a user gesture).
 *  - Respect a mute flag the caller controls from saved settings.
 */

let ctx: AudioContext | null = null;
let muted = false;
let master: GainNode | null = null;

/** Sync mute state from saved settings (called on load + toggle). */
export function setSoundEnabled(enabled: boolean): void {
  muted = !enabled;
}

export function isSoundEnabled(): boolean {
  return !muted;
}

function ensureContext(): AudioContext | null {
  if (muted) return null;
  if (ctx) return ctx;
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.18; // keep the whole layer gentle
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

interface Blip {
  freq: number;
  /** seconds */
  dur?: number;
  type?: OscillatorType;
  /** peak gain 0..1 before master */
  gain?: number;
  /** slide to this frequency over the note (for little chirps) */
  toFreq?: number;
}

function blip({ freq, dur = 0.09, type = 'sine', gain = 0.6, toFreq }: Blip): void {
  const audio = ensureContext();
  if (!audio || !master) return;
  try {
    // A suspended context (first gesture) resumes silently.
    if (audio.state === 'suspended') void audio.resume();
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (toFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, toFreq), now + dur);
    // Fast attack, smooth decay — a clean "pop" with no click.
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {
    // Swallow — audio must never break play.
  }
}

/* ---- Named cues used across the game ---- */

/** Correct routing. Pitch rises with the combo so streaks feel like a climb. */
export function playCorrect(combo: number): void {
  // Pentatonic-ish steps, clamped so it never gets shrill.
  const steps = [523, 587, 659, 784, 880, 988, 1047];
  const idx = Math.min(steps.length - 1, Math.floor(combo / 2));
  blip({ freq: steps[idx], type: 'triangle', dur: 0.08, gain: 0.5 });
}

/** Fast bonus — a bright little grace note layered on top. */
export function playFast(): void {
  blip({ freq: 1319, type: 'sine', dur: 0.06, gain: 0.32 });
}

/** Combo milestone — a two-note flourish, brighter the higher you are. */
export function playComboMilestone(multiplier: number): void {
  const base = 440 + multiplier * 90;
  blip({ freq: base, type: 'square', dur: 0.09, gain: 0.4 });
  window.setTimeout(() => blip({ freq: base * 1.5, type: 'square', dur: 0.11, gain: 0.42 }), 90);
}

/** Wrong routing — a soft, non-harsh downward buzz (never punishing). */
export function playWrong(): void {
  blip({ freq: 233, toFreq: 165, type: 'sawtooth', dur: 0.16, gain: 0.28 });
}

/** Timeout — a hollow low knock. */
export function playTimeout(): void {
  blip({ freq: 174, toFreq: 130, type: 'sine', dur: 0.2, gain: 0.3 });
}

/** Rush wave cleared — triumphant rising triad. */
export function playRushCleared(): void {
  [523, 659, 784].forEach((f, i) =>
    window.setTimeout(() => blip({ freq: f, type: 'triangle', dur: 0.12, gain: 0.4 }), i * 70),
  );
}

/** Level cleared — short victory arpeggio. */
export function playLevelClear(): void {
  [523, 659, 784, 1047].forEach((f, i) =>
    window.setTimeout(() => blip({ freq: f, type: 'triangle', dur: 0.14, gain: 0.4 }), i * 90),
  );
}
