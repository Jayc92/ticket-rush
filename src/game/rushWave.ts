/**
 * Lightweight Rush Wave state.
 *
 * A Rush Wave is a short window (3–5 fans) triggered when line pressure
 * climbs into the rush/critical tier. During the window:
 *  - the current fan's decision time is trimmed by ~15%,
 *  - each mistake inside the window doubles line-pressure pressure,
 *  - clearing the window with no wrong/timeout awards a small bonus.
 *
 * All wave state lives outside the engine so scoring, save data, and
 * the reducer surface stay untouched.
 */

export interface RushWave {
  /** How many fans still need to be processed inside this wave. */
  fansLeft: number;
  /** Wrong routings + timeouts accumulated during the wave. */
  mistakes: number;
}

/** Wave defaults — kept in one place so tuning is easy. */
export const RUSH_WAVE_LENGTH = 4;
export const RUSH_WAVE_TIME_MULT = 0.85;
export const RUSH_WAVE_PRESSURE_MULT = 1.25;
/** Score awarded when a wave is cleared cleanly. */
export const RUSH_WAVE_BONUS_POINTS = 250;
/** Coins awarded when a wave is cleared cleanly. */
export const RUSH_WAVE_BONUS_COINS = 8;

/** Should `tier` arm a wave when we cross into it? */
export function isWaveTier(tier: string): boolean {
  return tier === 'rush' || tier === 'critical';
}

/** Result of consuming one fan while a wave is active. */
export interface WaveTick {
  next: RushWave | null;
  /** Outcome of the wave — null while still in progress. */
  outcome: null | 'cleared' | 'broken';
}

/** Advance the wave counter after a fan resolves. */
export function tickWave(
  wave: RushWave,
  outcome: 'correct' | 'wrong' | 'timeout' | 'shielded',
): WaveTick {
  const mistakes =
    wave.mistakes + (outcome === 'wrong' || outcome === 'timeout' ? 1 : 0);
  const fansLeft = wave.fansLeft - 1;

  if (fansLeft <= 0) {
    return {
      next: null,
      outcome: mistakes === 0 ? 'cleared' : 'broken',
    };
  }
  return { next: { fansLeft, mistakes }, outcome: null };
}
