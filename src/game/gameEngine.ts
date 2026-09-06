import type {
  CorrectAction,
  FanScenario,
  GameState,
  LevelDefinition,
  ResolveResult,
  ScenarioComplexity,
  UpgradeState,
} from './types';
import { COMPLEXITY_ORDER } from './types';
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

const ALL_LANES: CorrectAction[] = ['scan', 'vip', 'helpdesk', 'ada', 'fraud'];

/**
 * Build a level's fan queue.
 *
 * Difficulty is shaped by *frequency and complexity*, never by disabling lanes:
 *  - `level.laneWeights` set the lane MIX for the whole level. The mix is
 *    allocated first and the coverage guarantee only repairs it afterward, so a
 *    Scan-led Level 1 stays Scan-led at ~45% instead of being diluted down.
 *  - `level.complexityWeights` gate which read-difficulty tiers may appear, so
 *    Level 1 is all-`obvious` while the finale draws across every tier.
 *  - Every lane with eligible scenarios is guaranteed to appear at least once,
 *    so all five lanes are exercised in every level including Level 1.
 *  - The first fan is always a Scan, and an `obvious` one when available — a
 *    gentle opener that never punishes a player still finding the buttons.
 *
 * Deterministic under a seeded `rng`.
 */
export function buildFanQueue(
  level: LevelDefinition,
  allScenarios: FanScenario[],
  rng: () => number = Math.random,
): FanScenario[] {
  const size = level.fansToProcess;
  const tierWeight = (t: ScenarioComplexity): number => level.complexityWeights[t] ?? 0;
  const allowedTiers = COMPLEXITY_ORDER.filter((t) => tierWeight(t) > 0);

  const eligible = allScenarios.filter(
    (s) => level.allowedIssues.includes(s.issueType) && allowedTiers.includes(s.complexity),
  );

  // Group eligible scenarios by lane, then by complexity tier within the lane.
  const byLane = new Map<CorrectAction, Map<ScenarioComplexity, FanScenario[]>>();
  for (const s of eligible) {
    const tiers = byLane.get(s.correctAction) ?? new Map<ScenarioComplexity, FanScenario[]>();
    const list = tiers.get(s.complexity) ?? [];
    list.push(s);
    tiers.set(s.complexity, list);
    byLane.set(s.correctAction, tiers);
  }

  // Effective weight per lane: explicit weight if given, else 1. A lane with
  // no eligible scenarios contributes nothing regardless of weight.
  const weightFor = (lane: CorrectAction): number => {
    if (!byLane.has(lane)) return 0;
    const w = level.laneWeights?.[lane];
    return w === undefined ? 1 : w;
  };
  const activeLanes = ALL_LANES.filter((l) => weightFor(l) > 0);

  // Per-(lane, tier) rotating bag: spreads variety and avoids repeating the
  // same scenario text until that tier's pool is exhausted.
  const bags = new Map<string, FanScenario[]>();
  const drawFrom = (lane: CorrectAction, tier: ScenarioComplexity): FanScenario => {
    const key = `${lane}:${tier}`;
    let bag = bags.get(key);
    if (!bag || bag.length === 0) {
      bag = shuffle(byLane.get(lane)?.get(tier) as FanScenario[], rng);
      bags.set(key, bag);
    }
    return bag.shift() as FanScenario;
  };

  // ---- Decide the exact lane MULTISET for the whole level ----
  // Allocate ALL slots by weight first (largest-remainder / Hare quota) so the
  // realized mix matches the designed percentages, then repair coverage. Doing
  // coverage first would distort small levels badly: on a 9-fan Level 1 it ate
  // 5 of the 9 slots before the weights were ever consulted.
  const laneCounts = allocateByWeight(activeLanes, weightFor, size);

  // Coverage repair: any active lane that got zero slots takes one from the
  // largest lane that can spare it. Keeps all five lanes present in every level.
  for (const lane of activeLanes) {
    if ((laneCounts.get(lane) ?? 0) > 0) continue;
    const donor = [...laneCounts.entries()]
      .filter(([l, n]) => l !== lane && n >= 2)
      .sort((a, b) => b[1] - a[1])[0];
    if (!donor) break;
    laneCounts.set(donor[0], donor[1] - 1);
    laneCounts.set(lane, 1);
  }

  // The opener is a Scan, so Scan needs at least one slot.
  const hasScanOpener = byLane.has('scan') && (laneCounts.get('scan') ?? 0) > 0;
  const coverageLanes = activeLanes.filter((l) => l !== 'scan');

  // ---- Order the lanes for good teaching + rhythm ----
  const laneOrder = orderLanes(laneCounts, coverageLanes, hasScanOpener, size, rng);

  // ---- Realize each lane slot into a concrete scenario ----
  return laneOrder.map((lane, index) => {
    // Slot 0 is the gentle opener: prefer the easiest read this lane offers.
    const tier =
      index === 0
        ? easiestTierFor(lane, byLane, allowedTiers)
        : pickTier(lane, byLane, allowedTiers, tierWeight, rng);
    return drawFrom(lane, tier);
  });
}

/**
 * Largest-remainder (Hare quota) allocation of `size` slots across `lanes` in
 * proportion to their weights. Deterministic: the same weights always produce
 * the same counts, so a level's designed mix is not left to chance.
 */
function allocateByWeight(
  lanes: CorrectAction[],
  weightFor: (lane: CorrectAction) => number,
  size: number,
): Map<CorrectAction, number> {
  const counts = new Map<CorrectAction, number>();
  if (lanes.length === 0 || size <= 0) return counts;
  const total = lanes.reduce((sum, l) => sum + weightFor(l), 0);
  const exact = lanes.map((lane) => ({ lane, quota: (weightFor(lane) / total) * size }));
  let used = 0;
  for (const { lane, quota } of exact) {
    const floor = Math.floor(quota);
    counts.set(lane, floor);
    used += floor;
  }
  const leftovers = exact
    .map(({ lane, quota }) => ({ lane, frac: quota - Math.floor(quota) }))
    .sort((a, b) => b.frac - a.frac);
  let slot = size - used;
  for (let i = 0; slot > 0; i = (i + 1) % leftovers.length) {
    counts.set(leftovers[i].lane, (counts.get(leftovers[i].lane) ?? 0) + 1);
    slot--;
  }
  return counts;
}

/** Tiers this lane actually has scenarios for, within what the level allows. */
function tiersAvailable(
  lane: CorrectAction,
  byLane: Map<CorrectAction, Map<ScenarioComplexity, FanScenario[]>>,
  allowedTiers: ScenarioComplexity[],
): ScenarioComplexity[] {
  const tiers = byLane.get(lane);
  if (!tiers) return [];
  return allowedTiers.filter((t) => (tiers.get(t)?.length ?? 0) > 0);
}

function easiestTierFor(
  lane: CorrectAction,
  byLane: Map<CorrectAction, Map<ScenarioComplexity, FanScenario[]>>,
  allowedTiers: ScenarioComplexity[],
): ScenarioComplexity {
  const available = tiersAvailable(lane, byLane, allowedTiers);
  // `allowedTiers` is already in easiest-first order.
  return available[0];
}

/**
 * Draw a complexity tier for one slot, weighted by the level's mix and limited
 * to tiers this lane can actually supply. A lane missing the drawn tier falls
 * back to the nearest tier it has — always downward first, so a level never
 * serves a read harder than it declared.
 */
function pickTier(
  lane: CorrectAction,
  byLane: Map<CorrectAction, Map<ScenarioComplexity, FanScenario[]>>,
  allowedTiers: ScenarioComplexity[],
  tierWeight: (t: ScenarioComplexity) => number,
  rng: () => number,
): ScenarioComplexity {
  const available = tiersAvailable(lane, byLane, allowedTiers);
  if (available.length === 1) return available[0];
  const total = available.reduce((sum, t) => sum + tierWeight(t), 0);
  let roll = rng() * total;
  for (const t of available) {
    roll -= tierWeight(t);
    if (roll <= 0) return t;
  }
  return available[available.length - 1];
}

/**
 * Turn a lane multiset into an ordered lane sequence that teaches well AND
 * plays with good rhythm:
 *
 *  - Fan 1 is the Scan opener (a gentle, obvious start).
 *  - Each covered lane's FIRST appearance is scheduled into a randomized
 *    "early window" (roughly the first ~60% of the level, never the final
 *    fan), so a new player meets every lane early — but never in a fixed slot.
 *    This is the difference between "I met VIP, Help, ADA, Fraud while I was
 *    still learning" and "Fraud didn't show up until the last fan."
 *  - No lane ever appears three times in a row (kills the tap-tap-tap loop).
 *  - The remaining fans fill the leftover slots, kept varied and balanced.
 *
 * Deterministic under `rng`.
 */
function orderLanes(
  laneCounts: Map<CorrectAction, number>,
  coverageLanes: CorrectAction[],
  hasScanOpener: boolean,
  size: number,
  rng: () => number,
): CorrectAction[] {
  // Remaining count of each lane still to be placed.
  const remaining = new Map(laneCounts);
  const take = (lane: CorrectAction) => remaining.set(lane, (remaining.get(lane) ?? 0) - 1);

  const seq: (CorrectAction | null)[] = new Array(size).fill(null);
  let cursor = 0;

  // Fan 1: scan opener.
  if (hasScanOpener && size > 0) {
    seq[0] = 'scan';
    take('scan');
    cursor = 1;
  }

  // Schedule each covered lane's first appearance into a distinct early slot.
  // Window: slots [cursor .. earlyEnd], where earlyEnd covers ~60% of the
  // level but always leaves the final fan out (so first-appearances are never
  // scripted to the last slot). Guarantee room for every coverage lane.
  const coverage = shuffle(coverageLanes, rng);
  const windowEnd = Math.max(
    cursor + coverage.length - 1,
    Math.min(size - 2, Math.floor(size * 0.6)),
  );
  const openSlots: number[] = [];
  for (let i = cursor; i <= windowEnd && i < size; i++) openSlots.push(i);
  const chosen = shuffle(openSlots, rng).slice(0, coverage.length).sort((a, b) => a - b);
  coverage.forEach((lane, idx) => {
    const slot = chosen[idx];
    if (slot !== undefined && seq[slot] === null && (remaining.get(lane) ?? 0) > 0) {
      seq[slot] = lane;
      take(lane);
    }
  });

  // Would placing `lane` at index `i` create three-of-a-kind with any
  // already-decided neighbors (left pair, right pair, or straddling middle)?
  const makesTriple = (lane: CorrectAction, i: number): boolean => {
    const at = (k: number) => (k >= 0 && k < size ? seq[k] : null);
    return (
      (at(i - 1) === lane && at(i - 2) === lane) || // _ X X [X]
      (at(i + 1) === lane && at(i + 2) === lane) || // [X] X X _
      (at(i - 1) === lane && at(i + 1) === lane) // X [X] X
    );
  };

  // Fill every remaining empty slot. Greedy by most-remaining keeps the mix
  // balanced; the makesTriple guard preserves the no-3-in-a-row rhythm.
  for (let i = 0; i < size; i++) {
    if (seq[i] !== null) continue;
    const candidates = [...remaining.entries()]
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1] || (rng() < 0.5 ? -1 : 1));
    const safe = candidates.find(([lane]) => !makesTriple(lane, i));
    const [lane] = safe ?? candidates[0];
    seq[i] = lane;
    take(lane);
  }

  // Repair pass: if any 3-run slipped through (rare, when the greedy fill had
  // no non-triple option at placement time), swap the middle fan with a later
  // fan whose lane fits both spots. Bounded and deterministic.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < size - 1; i++) {
      if (seq[i] !== seq[i - 1] || seq[i] !== seq[i + 1]) continue;
      const run = seq[i];
      for (let j = 0; j < size; j++) {
        if (j >= i - 1 && j <= i + 1) continue;
        const cand = seq[j];
        if (cand === run) continue;
        // cand must be safe at i, and run must be safe at j.
        const safeAtI =
          seq[i - 1] !== cand && seq[i + 1] !== cand &&
          !(seq[i - 2] === cand && seq[i - 1] === cand);
        const safeAtJ =
          (j <= 0 || seq[j - 1] !== run) && (j >= size - 1 || seq[j + 1] !== run);
        if (safeAtI && safeAtJ) {
          seq[i] = cand;
          seq[j] = run;
          break;
        }
      }
    }
  }

  return seq as CorrectAction[];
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
