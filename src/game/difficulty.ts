import type { LevelDefinition, UpgradeState } from './types';

/**
 * Difficulty helpers: levels define their own pacing, and upgrades soften it.
 * Kept separate from the engine so tuning lives in one place.
 */

/** Seconds the player gets per fan, after Faster Scanners upgrade. */
export function effectiveSecondsPerFan(level: LevelDefinition, upgrades: UpgradeState): number {
  // +0.5s per scanner upgrade level, capped so late levels stay tense.
  return Math.min(level.secondsPerFan + upgrades.fasterScanners * 0.5, level.secondsPerFan + 1.5);
}

/** Pressure added on a miss, after Better Signage upgrade. */
export function effectivePressurePerMiss(level: LevelDefinition, upgrades: UpgradeState): number {
  // Signage reduces gate chaos: -8% miss pressure per level, floor of 60%.
  const factor = Math.max(0.6, 1 - upgrades.betterSignage * 0.08);
  return level.pressurePerMiss * factor;
}

/** Passive pressure per second while a fan waits. */
export function effectivePassivePressure(level: LevelDefinition, upgrades: UpgradeState): number {
  const factor = Math.max(0.7, 1 - upgrades.betterSignage * 0.05);
  return level.passivePressurePerSecond * factor;
}
