import type { GameState, LevelStats, StarResult, UpgradeState } from './types';

export const POINTS_CORRECT = 100;
export const POINTS_FAST_BONUS = 50;
export const POINTS_WRONG = -50;
export const POINTS_TIMEOUT = -75;
export const PERFECT_LEVEL_BONUS = 500;
export const QUIZ_REWARD_POINTS = 150;

/** A correct answer counts as "fast" if at least this fraction of time remains. */
export const FAST_THRESHOLD = 0.6;

export const COMBO_STEP = 5;
export const HAPPINESS_HIT_WRONG = 12;
export const HAPPINESS_HIT_TIMEOUT = 16;
export const HAPPINESS_GAIN_CORRECT = 3;

/** Highest multiplier a player can reach — the ceiling to chase. */
export const MAX_COMBO_MULTIPLIER = 5;

/**
 * Combo multiplier: x1 below 5, x2 at 5+, x3 at 10+, x4 at 15+, x5 at 20+.
 * The x5 tier (added this pass) gives sustained streaks a reason to keep going
 * past the old x4 wall — a reward buff, not a difficulty change.
 */
export function comboMultiplier(combo: number): number {
  return Math.min(MAX_COMBO_MULTIPLIER, 1 + Math.floor(combo / COMBO_STEP));
}

/**
 * Escalating callout for a combo milestone. Each 5-step milestone gets its
 * own name so hitting 10 feels different from hitting 5 — the "one more
 * combo" hook. Returns null when `combo` is not on a milestone boundary.
 */
export function comboMilestoneName(combo: number): string | null {
  if (combo === 0 || combo % COMBO_STEP !== 0) return null;
  switch (combo) {
    case 5:
      return 'Warmed Up';
    case 10:
      return 'On a Roll';
    case 15:
      return 'Locked In';
    case 20:
      return 'Gate Legend';
    default:
      // 25, 30, 40… — every milestone past the cap keeps the crowd roaring.
      return 'Unstoppable';
  }
}

/** Points for one correct routing, including upgrade bonuses for special lanes. */
export function pointsForCorrect(
  combo: number,
  fast: boolean,
  lane: string,
  upgrades: UpgradeState,
): number {
  let base = POINTS_CORRECT + (fast ? POINTS_FAST_BONUS : 0);
  // Lane-specific upgrade bonuses: +10% per upgrade level on matching lanes.
  if (lane === 'helpdesk') base += base * 0.1 * upgrades.mobileKiosk;
  if (lane === 'fraud') base += base * 0.1 * upgrades.fraudFilters;
  if (lane === 'ada') base += base * 0.1 * upgrades.adaConcierge;
  return Math.round(base * comboMultiplier(combo));
}

/** Coins earned for a level: scales with score and accuracy. */
export function coinsForLevel(score: number, accuracy: number): number {
  const base = Math.max(0, Math.floor(score / 100));
  const accuracyBonus = accuracy >= 0.9 ? 10 : accuracy >= 0.75 ? 5 : 0;
  return base + accuracyBonus;
}

export function accuracyOf(stats: LevelStats): number {
  const attempts = stats.correct + stats.wrong + stats.timeouts;
  return attempts === 0 ? 0 : stats.correct / attempts;
}

/**
 * Star rating blends accuracy, fan happiness, and combo so players can't
 * grind stars with slow-but-safe play alone.
 */
export function starsForLevel(state: GameState): StarResult {
  const accuracy = accuracyOf(state.stats);
  const perfect = state.stats.wrong === 0 && state.stats.timeouts === 0;

  let stars: 0 | 1 | 2 | 3 = 0;
  if (accuracy >= 0.5) stars = 1;
  if (accuracy >= 0.75 && state.happiness >= 40) stars = 2;
  if (accuracy >= 0.9 && state.happiness >= 60 && state.stats.bestCombo >= COMBO_STEP) stars = 3;
  return { stars, accuracy, perfect };
}
