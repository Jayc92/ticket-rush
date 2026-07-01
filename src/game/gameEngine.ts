import type {
  CorrectAction,
  FanScenario,
  GameState,
  LevelDefinition,
  ResolveResult,
  UpgradeState,
} from './types';
import {
  COMBO_STEP,
  FAST_THRESHOLD,
  HAPPINESS_GAIN_CORRECT,
  HAPPINESS_HIT_TIMEOUT,
  HAPPINESS_HIT_WRONG,
  POINTS_TIMEOUT,
  POINTS_WRONG,
  pointsForCorrect,
} from './scoring';
import {
  effectivePassivePressure,
  effectivePressurePerMiss,
  effectiveSecondsPerFan,
} from './difficulty';

export const MAX_PRESSURE = 100;
export const MAX_HAPPINESS = 100;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/**
 * Deterministic-ish scenario picker: shuffles the eligible pool per level so
 * runs feel varied but every issue type the level teaches shows up.
 */
export function buildFanQueue(
  level: LevelDefinition,
  allScenarios: FanScenario[],
  rng: () => number = Math.random,
): FanScenario[] {
  const eligible = allScenarios.filter(
    (s) => level.allowedIssues.includes(s.issueType) && s.minLevel <= level.id,
  );
  const queue: FanScenario[] = [];
  let pool = shuffle(eligible, rng);
  // Guarantee the newly-introduced mechanic appears early (teaching moment).
  if (level.introducesAction) {
    const teachIndex = pool.findIndex((s) => s.correctAction === level.introducesAction);
    if (teachIndex > 1) {
      const [teach] = pool.splice(teachIndex, 1);
      pool.splice(1, 0, teach);
    }
  }
  while (queue.length < level.fansToProcess) {
    if (pool.length === 0) pool = shuffle(eligible, rng);
    queue.push(pool.shift() as FanScenario);
  }
  return queue;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createLevelState(
  level: LevelDefinition,
  upgrades: UpgradeState,
  firstFan: FanScenario,
  carriedCoins: number,
): GameState {
  return {
    phase: 'playing',
    levelId: level.id,
    score: 0,
    combo: 0,
    coins: carriedCoins,
    happiness: 80,
    pressure: 0,
    fansProcessed: 0,
    currentFan: firstFan,
    fanTimer: effectiveSecondsPerFan(level, upgrades),
    stats: { correct: 0, wrong: 0, timeouts: 0, bestCombo: 0, fastBonusCount: 0 },
    mistakeShieldAvailable: upgrades.staffTraining > 0,
  };
}

/** Advance the per-fan countdown by `dt` seconds. Returns timeout result when expired. */
export function tick(
  state: GameState,
  level: LevelDefinition,
  upgrades: UpgradeState,
  dt: number,
): { state: GameState; timedOut: boolean } {
  if (state.phase !== 'playing' || !state.currentFan) return { state, timedOut: false };
  const fanTimer = state.fanTimer - dt;
  const pressure = clamp(
    state.pressure + effectivePassivePressure(level, upgrades) * dt,
    0,
    MAX_PRESSURE,
  );
  if (fanTimer <= 0) {
    return { state: { ...state, fanTimer: 0, pressure }, timedOut: true };
  }
  return { state: { ...state, fanTimer, pressure }, timedOut: false };
}

/** Resolve the player's lane choice for the current fan. */
export function resolveAction(
  state: GameState,
  level: LevelDefinition,
  upgrades: UpgradeState,
  chosen: CorrectAction,
): ResolveResult {
  const fan = state.currentFan;
  if (!fan || state.phase !== 'playing') {
    return { state, outcome: 'wrong', pointsDelta: 0, fastBonus: false, comboMilestone: false };
  }

  const totalTime = effectiveSecondsPerFan(level, upgrades);

  if (chosen === fan.correctAction) {
    const fast = state.fanTimer / totalTime >= FAST_THRESHOLD;
    const points = pointsForCorrect(state.combo, fast, chosen, upgrades);
    const combo = state.combo + 1;
    const comboMilestone = combo % COMBO_STEP === 0;
    const next: GameState = {
      ...state,
      score: state.score + points,
      combo,
      happiness: clamp(state.happiness + HAPPINESS_GAIN_CORRECT, 0, MAX_HAPPINESS),
      pressure: clamp(state.pressure - 2, 0, MAX_PRESSURE),
      stats: {
        ...state.stats,
        correct: state.stats.correct + 1,
        bestCombo: Math.max(state.stats.bestCombo, combo),
        fastBonusCount: state.stats.fastBonusCount + (fast ? 1 : 0),
      },
    };
    return { state: next, outcome: 'correct', pointsDelta: points, fastBonus: fast, comboMilestone };
  }

  // Staff Training absorbs the first mistake of the level.
  if (state.mistakeShieldAvailable) {
    const next: GameState = { ...state, combo: 0, mistakeShieldAvailable: false };
    return {
      state: next,
      outcome: 'shielded',
      pointsDelta: 0,
      fastBonus: false,
      comboMilestone: false,
      explanation: fan.explanation,
    };
  }

  const next: GameState = {
    ...state,
    score: state.score + POINTS_WRONG,
    combo: 0,
    happiness: clamp(state.happiness - HAPPINESS_HIT_WRONG, 0, MAX_HAPPINESS),
    pressure: clamp(state.pressure + effectivePressurePerMiss(level, upgrades), 0, MAX_PRESSURE),
    stats: { ...state.stats, wrong: state.stats.wrong + 1 },
  };
  return {
    state: next,
    outcome: 'wrong',
    pointsDelta: POINTS_WRONG,
    fastBonus: false,
    comboMilestone: false,
    explanation: fan.explanation,
  };
}

/** Apply a timeout (fan waited too long). */
export function resolveTimeout(
  state: GameState,
  level: LevelDefinition,
  upgrades: UpgradeState,
): ResolveResult {
  const fan = state.currentFan;
  const next: GameState = {
    ...state,
    score: state.score + POINTS_TIMEOUT,
    combo: 0,
    happiness: clamp(state.happiness - HAPPINESS_HIT_TIMEOUT, 0, MAX_HAPPINESS),
    pressure: clamp(
      state.pressure + effectivePressurePerMiss(level, upgrades) * 1.25,
      0,
      MAX_PRESSURE,
    ),
    stats: { ...state.stats, timeouts: state.stats.timeouts + 1 },
  };
  return {
    state: next,
    outcome: 'timeout',
    pointsDelta: POINTS_TIMEOUT,
    fastBonus: false,
    comboMilestone: false,
    explanation: fan?.explanation,
  };
}

/** Move to the next fan in the queue (or mark the level finished/failed). */
export function advanceFan(
  state: GameState,
  level: LevelDefinition,
  upgrades: UpgradeState,
  queue: FanScenario[],
): GameState {
  if (state.pressure >= MAX_PRESSURE) {
    return { ...state, phase: 'levelFailed', currentFan: null };
  }
  const fansProcessed = state.fansProcessed + 1;
  if (fansProcessed >= level.fansToProcess) {
    return { ...state, fansProcessed, phase: 'levelComplete', currentFan: null };
  }
  return {
    ...state,
    fansProcessed,
    currentFan: queue[fansProcessed] ?? null,
    fanTimer: effectiveSecondsPerFan(level, upgrades),
  };
}
