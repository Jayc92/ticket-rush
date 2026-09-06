/**
 * Endless Shift wave ramp — pure functions.
 *
 * Wave 1 is intentionally forgiving so a new run doesn't punch the player
 * in the mouth on their first click; the ramp kicks in from Wave 2.
 * The Endless shell imports these; the simulation harness imports them
 * to verify the wave math without spinning up React.
 */

/** Fans per wave. */
export const FANS_PER_WAVE = 10;

export interface Wave {
  /** 1-indexed for display and copy. */
  number: number;
  secondsPerFan: number;
  pressurePerMiss: number;
  passivePressurePerSec: number;
}

/** Wave tuning for the given number of fans already processed. */
export function waveFor(fansProcessed: number): Wave {
  const zero = Math.floor(fansProcessed / FANS_PER_WAVE);
  const number = zero + 1;
  // Wave 1 opens at the campaign's Level-1 pace (7s) rather than a slower
  // 9.5s. Endless is unlocked only after clearing the campaign, so a returning
  // veteran should feel Endless *continue* the pace they just mastered — not
  // drop below the tutorial. Still the gentlest wave; the ramp bites from W2.
  if (zero === 0) {
    return {
      number,
      secondsPerFan: 7,
      pressurePerMiss: 7,
      passivePressurePerSec: 0.4,
    };
  }
  // Wave 2 starts near the campaign mid-game (6.5s) and tightens past the
  // finale's 4.5s into genuinely hard territory, so Endless truly tests mastery.
  return {
    number,
    secondsPerFan: Math.max(3, 6.5 - (zero - 1) * 0.4),
    pressurePerMiss: Math.min(22, 11 + (zero - 1) * 0.9),
    passivePressurePerSec: Math.min(2, 0.7 + (zero - 1) * 0.12),
  };
}

/** How many more fans until the next wave (0 means we just crossed). */
export function fansUntilNextWave(fansProcessed: number): number {
  return FANS_PER_WAVE - (fansProcessed % FANS_PER_WAVE);
}
