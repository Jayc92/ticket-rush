/**
 * Headless smoke test for the pure game engine — no DOM needed.
 * Run with: npx tsx scripts/engine-smoke.ts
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
import type { CorrectAction, GameState } from '../src/game/types';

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
// Every level's allowed issues must have at least one scenario available at that level.
for (const level of LEVELS) {
  const pool = FAN_SCENARIOS.filter(
    (s) => level.allowedIssues.includes(s.issueType) && s.minLevel <= level.id,
  );
  check(`level ${level.id} has a scenario pool (${pool.length})`, pool.length >= 4);
  const laneNeeded = new Set(pool.map((s) => s.correctAction));
  check(
    `level ${level.id} pool only needs enabled lanes`,
    [...laneNeeded].every((lane) => level.enabledActions.includes(lane)),
  );
}

// --- Perfect run through every level ---
for (const level of LEVELS) {
  const queue = buildFanQueue(level, FAN_SCENARIOS);
  check(`level ${level.id} queue length = ${level.fansToProcess}`, queue.length === level.fansToProcess);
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
  const level = LEVELS[2]; // Club Concert, pressurePerMiss 16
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
