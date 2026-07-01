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
  if (zero === 0) {
    return {
      number,
      secondsPerFan: 9.5,
      pressurePerMiss: 6,
      passivePressurePerSec: 0.3,
    };
  }
  return {
    number,
    secondsPerFan: Math.max(3, 8 - (zero - 1) * 0.4),
    pressurePerMiss: Math.min(22, 10 + (zero - 1) * 0.9),
    passivePressurePerSec: Math.min(2, 0.55 + (zero - 1) * 0.12),
  };
}

/** How many more fans until the next wave (0 means we just crossed). */
export function fansUntilNextWave(fansProcessed: number): number {
  return FANS_PER_WAVE - (fansProcessed % FANS_PER_WAVE);
}
