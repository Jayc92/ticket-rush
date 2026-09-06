import type { GameState, LevelDefinition, LevelRecord, MedalId } from './types';

/** Every medal, in display order. */
export const MEDAL_ORDER: MedalId[] = [
  'perfect-entry',
  'calm-gate',
  'hot-streak',
  'fast-hands',
];

/**
 * Medals available at each venue. Surfaced as "Mastery n/4" so the player can
 * see there is something left to collect at a level they already 3-starred.
 */
export const MEDALS_PER_LEVEL = MEDAL_ORDER.length;

/** Combo threshold that earns Hot Streak. */
export const HOT_STREAK_THRESHOLD = 10;

/** Pressure ceiling below which the Calm Gate medal is awarded. */
export const CALM_GATE_PRESSURE = 25;

/**
 * Compute which medals a completed run earned. Pure — no state mutation.
 * Returns the medals in stable order so the UI renders consistently.
 */
export function computeMedals(state: GameState, level: LevelDefinition): MedalId[] {
  const out: MedalId[] = [];
  const perfect = state.stats.wrong === 0 && state.stats.timeouts === 0;
  const calm = state.pressure < CALM_GATE_PRESSURE;
  const hotStreak = state.stats.bestCombo >= HOT_STREAK_THRESHOLD;
  // "Fast Hands": at least half the correct routings landed in the fast window
  //   AND accuracy over 85%. Small enough to feel earnable but not a giveaway.
  const attempts =
    state.stats.correct + state.stats.wrong + state.stats.timeouts;
  const acc = attempts === 0 ? 0 : state.stats.correct / attempts;
  const fastRatio =
    state.stats.correct === 0 ? 0 : state.stats.fastBonusCount / state.stats.correct;
  const fastHands = acc >= 0.85 && fastRatio >= 0.5;

  if (perfect) out.push('perfect-entry');
  if (calm) out.push('calm-gate');
  if (hotStreak) out.push('hot-streak');
  if (fastHands) out.push('fast-hands');
  return out;
  // level param intentionally unused today — kept in the signature so
  // future per-level medal rules have a clean slot.
  void level;
}

/** UI copy for each medal id. */
export const MEDAL_META: Record<MedalId, { label: string; hint: string }> = {
  'perfect-entry': {
    label: 'Perfect Entry',
    hint: 'No wrong routings, no timeouts.',
  },
  'calm-gate': {
    label: 'Calm Gate',
    hint: `Finished with pressure below ${CALM_GATE_PRESSURE}.`,
  },
  'hot-streak': {
    label: 'Hot Streak',
    hint: `Chained ${HOT_STREAK_THRESHOLD}+ correct routings.`,
  },
  'fast-hands': {
    label: 'Fast Hands',
    hint: 'Half your routings hit the fast window.',
  },
};

/**
 * Merge freshly-earned medals into a previously-stored level record.
 * Only the *first-time* medals should trigger the "new" ribbon in the UI.
 */
export function mergeMedals(prev: MedalId[], next: MedalId[]): {
  merged: MedalId[];
  newlyEarned: MedalId[];
} {
  const known = new Set(prev);
  const newlyEarned = next.filter((m) => !known.has(m));
  const merged = [...prev, ...newlyEarned];
  return { merged, newlyEarned };
}

/** Bump-or-create the stored record with a fresh run's data. */
export function updateLevelRecord(
  prev: LevelRecord | undefined,
  run: {
    score: number;
    stars: 0 | 1 | 2 | 3;
    bestCombo: number;
    pressure: number;
    perfect: boolean;
    medals: MedalId[];
  },
): { record: LevelRecord; newlyEarned: MedalId[] } {
  const base: LevelRecord = prev ?? {
    bestScore: 0,
    bestStars: 0,
    bestCombo: 0,
    perfectClear: false,
    calmClear: false,
    medals: [],
  };
  const { merged, newlyEarned } = mergeMedals(base.medals, run.medals);
  const record: LevelRecord = {
    bestScore: Math.max(base.bestScore, run.score),
    bestStars: Math.max(base.bestStars, run.stars) as 0 | 1 | 2 | 3,
    bestCombo: Math.max(base.bestCombo, run.bestCombo),
    perfectClear: base.perfectClear || run.perfect,
    calmClear: base.calmClear || run.pressure < CALM_GATE_PRESSURE,
    medals: merged,
    fastestAvgMs: base.fastestAvgMs,
  };
  return { record, newlyEarned };
}
