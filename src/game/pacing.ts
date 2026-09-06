import type { LevelDefinition } from './types';
import { RUSH_WAVE_LENGTH } from './rushWave';

/**
 * Within-level pacing.
 *
 * A level used to be one flat stream of fans: the only variation came from the
 * player's own pressure spiking, which meant a player doing *well* never felt a
 * rhythm change at all. This module gives each level a shape —
 *
 *   warm-up → normal → RUSH → recovery → normal → FINAL RUSH
 *
 * — by arming the existing Rush Wave at scheduled points in the queue. No new
 * wave architecture: `scheduledWaveStarts` just says *when* to hand the same
 * `RushWave` to the shell, alongside the pressure-triggered waves that already
 * existed.
 */
export type LevelPhase = 'warmup' | 'normal' | 'rush' | 'recovery' | 'final';

/** Fans after a wave ends that still read as "recovery" (breathing room). */
const RECOVERY_FANS = 2;

/**
 * Where each level's rush waves sit, as fractions of the level length.
 *
 * Levels 1-2 are deliberately empty: they are the learning levels, and a
 * scheduled speed-up there would punish a player who is still finding the
 * buttons. From Level 3 the player gets one mid-level surge; from Level 6 a
 * second one lands near the end; the finale gets three.
 */
const WAVE_SCHEDULE: Record<number, number[]> = {
  1: [],
  2: [],
  3: [0.5],
  4: [0.5],
  5: [0.5],
  6: [0.38, 0.75],
  7: [0.39, 0.72],
  8: [0.27, 0.55, 0.82],
};

/**
 * Fan indices (0-based) at which a Rush Wave arms for this level.
 *
 * Guarantees, so the shell never has to defend against a nonsense schedule:
 *  - never fan 0 (the gentle opener stays gentle),
 *  - every wave has room to finish before the level ends,
 *  - waves never overlap (they are at least `RUSH_WAVE_LENGTH` apart).
 */
export function scheduledWaveStarts(level: LevelDefinition): number[] {
  const size = level.fansToProcess;
  const fractions = WAVE_SCHEDULE[level.id] ?? [];
  const latest = size - RUSH_WAVE_LENGTH;
  if (latest < 1) return [];

  const starts: number[] = [];
  for (const fraction of fractions) {
    const wanted = Math.round(size * fraction);
    const clamped = Math.min(latest, Math.max(1, wanted));
    const previous = starts[starts.length - 1];
    // Drop a wave that would overlap the one before it rather than shifting it
    // late — a squeezed-in wave at the very end reads as a bug, not a surge.
    if (previous !== undefined && clamped - previous < RUSH_WAVE_LENGTH) continue;
    starts.push(clamped);
  }
  return starts;
}

/**
 * Which phase the level is in at `fansProcessed`. Read-only: used for the
 * simulation's pacing assertions and available to UI that wants to name the
 * moment. The wave itself is what the player feels.
 */
export function phaseFor(fansProcessed: number, level: LevelDefinition): LevelPhase {
  const size = level.fansToProcess;
  const starts = scheduledWaveStarts(level);
  const finalStretch = fansProcessed >= size * 0.7;

  for (const start of starts) {
    if (fansProcessed >= start && fansProcessed < start + RUSH_WAVE_LENGTH) {
      return finalStretch ? 'final' : 'rush';
    }
    const end = start + RUSH_WAVE_LENGTH;
    if (fansProcessed >= end && fansProcessed < end + RECOVERY_FANS) return 'recovery';
  }

  const warmupEnd = Math.max(2, Math.floor(size * 0.25));
  if (fansProcessed < warmupEnd) return 'warmup';
  return 'normal';
}
