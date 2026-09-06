/**
 * Headless smoke test for the pure game engine — no DOM needed.
 *
 * Run it with the repo's own esbuild (a real dependency, so this works with no
 * network and no extra install):
 *
 *   npx esbuild scripts/engine-smoke.ts --bundle --format=esm --outfile=/tmp/smoke.mjs \
 *     && node /tmp/smoke.mjs
 *
 * `npx tsx scripts/engine-smoke.ts` also works when tsx happens to be available,
 * but tsx is not a dependency of this project, so the esbuild form above is the
 * reproducible one.
 *
 * Scope: this file smoke-tests the ENGINE (queue building, resolution, scoring,
 * pressure, failure paths). Scenario fairness, the misleading-pill invariants and
 * the difficulty curve live in `scripts/simulate.ts` — don't duplicate them here.
 *
 * Architecture note: difficulty is gated by scenario COMPLEXITY tiers
 * (`level.complexityWeights`) plus lane frequency (`level.laneWeights`). There is
 * no per-scenario `minLevel` field and no lane-unlock progression — every
 * campaign level keeps all five lanes live.
 */
import { LEVELS } from '../src/data/levels';
import { FAN_SCENARIOS } from '../src/data/fanTypes';
import { QUIZ_FACTS } from '../src/data/quizFacts';
import {
  advanceFan,
  buildFanQueue,
  createLevelState,
  resolveAction,
  resolveTimeout,
  tick,
} from '../src/game/gameEngine';
import { starsForLevel } from '../src/game/scoring';
import { DEFAULT_UPGRADES } from '../src/game/storage';
import {
  COMPLEXITY_ORDER,
  type CorrectAction,
  type GameState,
  type LevelDefinition,
  type ScenarioComplexity,
} from '../src/game/types';

let failures = 0;
function check(name: string, condition: boolean): void {
  if (!condition) {
    failures++;
    console.error(`✗ ${name}`);
  } else {
    console.log(`✓ ${name}`);
  }
}

const upgrades = { ...DEFAULT_UPGRADES };

const FIVE_LANES: CorrectAction[] = ['scan', 'vip', 'helpdesk', 'ada', 'fraud'];

/** Complexity tiers a level may draw from — mirrors `buildFanQueue`. */
function allowedTiersFor(level: LevelDefinition): ScenarioComplexity[] {
  return COMPLEXITY_ORDER.filter((t) => (level.complexityWeights[t] ?? 0) > 0);
}

// --- Data integrity ---
check('at least 25 unique fan scenarios', FAN_SCENARIOS.length >= 25);
check(
  'scenario ids unique',
  new Set(FAN_SCENARIOS.map((s) => s.id)).size === FAN_SCENARIOS.length,
);
check('8 levels defined', LEVELS.length === 8);
check('at least 4 quizzes', QUIZ_FACTS.length >= 4);
check(
  'quiz correct indexes valid',
  QUIZ_FACTS.every((q) => q.choices[q.correctIndex] !== undefined),
);
// Each level must have a real pool under the CURRENT gate: allowed issue types
// intersected with the complexity tiers that level's `complexityWeights` open up.
for (const level of LEVELS) {
  const tiers = allowedTiersFor(level);
  check(`level ${level.id} opens at least one complexity tier`, tiers.length > 0);

  const pool = FAN_SCENARIOS.filter(
    (s) => level.allowedIssues.includes(s.issueType) && tiers.includes(s.complexity),
  );
  check(`level ${level.id} has a scenario pool (${pool.length})`, pool.length >= 4);

  // Post-lane-unlock philosophy: all five lanes stay live in every campaign
  // level, and the pool must be able to supply all five. (The old check that the
  // pool "only needs enabled lanes" is vacuous now that no lane is ever disabled
  // — and it passed even when the pool was empty, which is how this file's rot
  // went unnoticed.)
  check(
    `level ${level.id} exposes all five lanes`,
    FIVE_LANES.every((lane) => level.enabledActions.includes(lane)),
  );
  const lanesAvailable = new Set(pool.map((s) => s.correctAction));
  check(
    `level ${level.id} pool covers all five lanes (${lanesAvailable.size}/5)`,
    FIVE_LANES.every((lane) => lanesAvailable.has(lane)),
  );
}

// --- Perfect run through every level ---
for (const level of LEVELS) {
  const queue = buildFanQueue(level, FAN_SCENARIOS);
  check(`level ${level.id} queue length = ${level.fansToProcess}`, queue.length === level.fansToProcess);
  // The complexity gate is what `minLevel` used to be: no fan may appear at a
  // level whose `complexityWeights` do not open that fan's tier.
  const tiers = allowedTiersFor(level);
  const offTier = queue.filter((f) => !tiers.includes(f.complexity));
  check(
    `level ${level.id} queue respects its complexity tiers${offTier.length ? ` (leaked ${offTier.map((f) => `${f.id}:${f.complexity}`).join(', ')})` : ''}`,
    offTier.length === 0,
  );
  let state: GameState = createLevelState(level, upgrades, queue[0], 0);
  for (let i = 0; i < level.fansToProcess; i++) {
    const fan = state.currentFan;
    if (!fan) break;
    const result = resolveAction(state, level, upgrades, fan.correctAction);
    state = advanceFan(result.state, level, upgrades, queue);
  }
  const stars = starsForLevel(state);
  check(
    `level ${level.id} perfect run → complete, 3 stars (got phase=${state.phase}, stars=${stars.stars})`,
    state.phase === 'levelComplete' && stars.stars === 3 && stars.perfect,
  );
}

// --- Failure path: repeated wrong answers max out pressure ---
{
  const level = LEVELS[2]; // Neon Basement Show, pressurePerMiss 16
  const queue = buildFanQueue(level, FAN_SCENARIOS);
  let state: GameState = createLevelState(level, upgrades, queue[0], 0);
  let safety = 50;
  while (state.phase === 'playing' && state.currentFan && safety-- > 0) {
    const fan = state.currentFan;
    const wrong: CorrectAction = fan.correctAction === 'scan' ? 'vip' : 'scan';
    const result = resolveAction(state, level, upgrades, wrong);
    check(`wrong answer scored -50 (got ${result.pointsDelta})`, result.pointsDelta === -50);
    state = advanceFan(result.state, level, upgrades, queue);
    if (state.phase !== 'playing') break;
  }
  check(`all-wrong run fails the level (phase=${state.phase})`, state.phase === 'levelFailed');
  check('failed run happiness floor respected', state.happiness >= 0);
}

// --- Timeout path ---
{
  const level = LEVELS[0];
  const queue = buildFanQueue(level, FAN_SCENARIOS);
  let state: GameState = createLevelState(level, upgrades, queue[0], 0);
  const ticked = tick(state, level, upgrades, 100); // huge dt → timer expires
  check('tick reports timeout when timer expires', ticked.timedOut);
  const result = resolveTimeout(ticked.state, level, upgrades);
  check(`timeout scored -75 (got ${result.pointsDelta})`, result.pointsDelta === -75);
  check('timeout breaks combo', result.state.combo === 0);
}

// --- Staff training shield ---
{
  const level = LEVELS[0];
  const trained = { ...upgrades, staffTraining: 1 };
  const queue = buildFanQueue(level, FAN_SCENARIOS);
  let state: GameState = createLevelState(level, trained, queue[0], 0);
  const result = resolveAction(state, level, trained, 'vip'); // wrong on purpose
  check('first mistake shielded with staff training', result.outcome === 'shielded' && result.pointsDelta === 0);
  const second = resolveAction(result.state, level, trained, 'vip');
  check('second mistake not shielded', second.outcome === 'wrong');
}

// --- Combo multiplier kicks in ---
{
  const level = LEVELS[0];
  const queue = buildFanQueue(level, FAN_SCENARIOS);
  let state: GameState = createLevelState(level, upgrades, queue[0], 0);
  let lastPoints = 0;
  for (let i = 0; i < 6; i++) {
    const fan = state.currentFan;
    if (!fan) break;
    const result = resolveAction(state, level, upgrades, fan.correctAction);
    lastPoints = result.pointsDelta;
    state = advanceFan(result.state, level, upgrades, queue);
  }
  // 6th correct: combo was 5 → multiplier x2 → 150*2=300 (fast) or 100*2=200.
  check(`combo multiplier applied on 6th correct (got ${lastPoints})`, lastPoints >= 200);
}

console.log(failures === 0 ? '\nAll engine smoke checks passed.' : `\n${failures} check(s) FAILED`);
process.exit(failures === 0 ? 0 : 1);
