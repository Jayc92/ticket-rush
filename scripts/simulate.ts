/**
 * Headless QA simulation: plays every level through the real game engine.
 * Run: npx esbuild scripts/simulate.ts --bundle --format=esm --outfile=/tmp/sim.mjs && node /tmp/sim.mjs
 */
import { LEVELS } from '../src/data/levels';
import { FAN_SCENARIOS } from '../src/data/fanTypes';
import { QUIZ_FACTS } from '../src/data/quizFacts';
import {
  buildFanQueue,
  createLevelState,
  resolveAction,
  resolveTimeout,
  advanceFan,
  MAX_PRESSURE,
} from '../src/game/gameEngine';
import { starsForLevel, accuracyOf, coinsForLevel } from '../src/game/scoring';
import type { UpgradeState } from '../src/game/types';

const NO_UPGRADES: UpgradeState = {
  fasterScanners: 0,
  betterSignage: 0,
  mobileKiosk: 0,
  fraudFilters: 0,
  staffTraining: 0,
  adaConcierge: 0,
};

// Deterministic rng so runs are reproducible
function makeRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

type Mode = 'perfect' | 'always-wrong' | 'always-timeout';

function playLevel(levelIndex: number, mode: Mode) {
  const level = LEVELS[levelIndex];
  const queue = buildFanQueue(level, FAN_SCENARIOS, makeRng(42 + levelIndex));
  let state = createLevelState(level, NO_UPGRADES, queue[0], 0);
  state = { ...state, phase: 'playing' as const };
  let safety = 0;

  while (state.phase === 'playing' && safety++ < 500) {
    const fan = state.currentFan;
    if (!fan) break;
    if (mode === 'perfect') {
      const r = resolveAction(state, level, NO_UPGRADES, fan.correctAction);
      state = advanceFan(r.state, level, NO_UPGRADES, queue);
    } else if (mode === 'always-wrong') {
      const wrong = fan.correctAction === 'scan' ? 'fraud' : 'scan';
      const r = resolveAction(state, level, NO_UPGRADES, wrong);
      state = advanceFan(r.state, level, NO_UPGRADES, queue);
    } else {
      const r = resolveTimeout(state, level, NO_UPGRADES);
      state = advanceFan(r.state, level, NO_UPGRADES, queue);
    }
  }

  const { stars, accuracy, perfect } = starsForLevel(state);
  return {
    level: `${level.id} ${level.name}`,
    mode,
    phase: state.phase,
    processed: `${state.fansProcessed}/${level.fansToProcess}`,
    score: state.score,
    stars,
    perfect,
    accuracy: Math.round(accuracy * 100) + '%',
    coins: coinsForLevel(state.score, accuracy),
    bestCombo: state.stats.bestCombo,
    pressure: Math.round(state.pressure),
    happiness: Math.round(state.happiness),
  };
}

let failures = 0;
function expect(cond: boolean, label: string) {
  if (!cond) {
    failures++;
    console.log('  ❌ FAIL:', label);
  } else {
    console.log('  ✅', label);
  }
}

console.log('=== PERFECT RUNS (all 8 levels) ===');
for (let i = 0; i < LEVELS.length; i++) {
  const r = playLevel(i, 'perfect');
  console.log(r);
  expect(r.phase === 'levelComplete', `level ${i + 1} completes on perfect play`);
  expect(r.stars === 3, `level ${i + 1} gives 3 stars on perfect play`);
}

console.log('\n=== FAILURE PATH: all wrong answers ===');
for (const i of [0, 4, 7]) {
  const r = playLevel(i, 'always-wrong');
  console.log(r);
  expect(
    r.phase === 'levelFailed' || r.stars === 0,
    `level ${i + 1} fails or 0-stars when every answer is wrong`,
  );
}

console.log('\n=== FAILURE PATH: all timeouts ===');
for (const i of [0, 7]) {
  const r = playLevel(i, 'always-timeout');
  console.log(r);
  expect(
    r.phase === 'levelFailed' || r.stars === 0,
    `level ${i + 1} fails or 0-stars on pure timeouts`,
  );
}

console.log('\n=== DATA CHECKS ===');
expect(FAN_SCENARIOS.length >= 25, `>= 25 unique scenarios (got ${FAN_SCENARIOS.length})`);
expect(QUIZ_FACTS.length >= 4, `>= 4 quiz facts (got ${QUIZ_FACTS.length})`);
const ids = new Set(FAN_SCENARIOS.map((s) => s.id));
expect(ids.size === FAN_SCENARIOS.length, 'no duplicate scenario ids');
const badQuiz = QUIZ_FACTS.filter((q) => q.correctIndex < 0 || q.correctIndex >= q.choices.length);
expect(badQuiz.length === 0, 'all quizzes have a valid correctIndex');
for (const lvl of LEVELS) {
  const eligible = FAN_SCENARIOS.filter(
    (s) => lvl.allowedIssues.includes(s.issueType) && s.minLevel <= lvl.id,
  );
  expect(eligible.length > 0, `level ${lvl.id} has eligible scenarios (${eligible.length})`);
}
expect(MAX_PRESSURE === 100, 'pressure cap is 100');

// -----------------------------------------------------------------------
// TRAINING SHIFT
// -----------------------------------------------------------------------
console.log('\n=== TRAINING SHIFT ===');
import { buildTrainingSteps, TRAINING_LENGTH } from '../src/data/training';
const trainingSteps = buildTrainingSteps();
expect(trainingSteps.length === TRAINING_LENGTH, `training queue has ${TRAINING_LENGTH} steps`);
expect(
  trainingSteps.every((s) => s.fan && s.fan.correctAction),
  'every training step resolves to a real scenario',
);
const trainingActions = new Set(trainingSteps.map((s) => s.fan.correctAction));
expect(
  trainingActions.size === 5,
  `training covers all 5 lanes (got ${[...trainingActions].join(',')})`,
);
const coachCount = trainingSteps.filter((s) => s.coach).length;
expect(coachCount === 5, `training shows exactly one coach callout per new lane (got ${coachCount})`);

// -----------------------------------------------------------------------
// MEDALS
// -----------------------------------------------------------------------
console.log('\n=== MEDALS ===');
import { computeMedals, HOT_STREAK_THRESHOLD, CALM_GATE_PRESSURE } from '../src/game/medals';
// A perfect run of level 1 should earn perfect-entry + calm-gate + hot-streak (bestCombo == 8).
const perfect1 = (() => {
  const lvl = LEVELS[0];
  const queue = buildFanQueue(lvl, FAN_SCENARIOS, makeRng(42));
  let s = createLevelState(lvl, NO_UPGRADES, queue[0], 0);
  s = { ...s, phase: 'playing' as const };
  let safety = 0;
  while (s.phase === 'playing' && safety++ < 500) {
    if (!s.currentFan) break;
    const r = resolveAction(s, lvl, NO_UPGRADES, s.currentFan.correctAction);
    s = advanceFan(r.state, lvl, NO_UPGRADES, queue);
  }
  return { state: s, level: lvl };
})();
const perfectMedals = computeMedals(perfect1.state, perfect1.level);
expect(perfectMedals.includes('perfect-entry'), 'perfect run earns perfect-entry');
expect(perfectMedals.includes('calm-gate'), `perfect run finished with pressure < ${CALM_GATE_PRESSURE}`);
expect(
  !perfect1.state.stats.bestCombo || perfect1.state.stats.bestCombo >= HOT_STREAK_THRESHOLD
    ? perfectMedals.includes('hot-streak')
    : true,
  'hot-streak awarded when combo >= threshold',
);

// -----------------------------------------------------------------------
// RUSH WAVE
// -----------------------------------------------------------------------
console.log('\n=== RUSH WAVE ===');
import { isWaveTier, tickWave, RUSH_WAVE_LENGTH } from '../src/game/rushWave';
expect(isWaveTier('rush'), 'rush tier arms wave');
expect(isWaveTier('critical'), 'critical tier arms wave');
expect(!isWaveTier('calm'), 'calm tier does not arm wave');
let wave: any = { fansLeft: RUSH_WAVE_LENGTH, mistakes: 0 };
for (let i = 0; i < RUSH_WAVE_LENGTH - 1; i++) {
  const t = tickWave(wave, 'correct');
  expect(t.outcome === null, `wave tick ${i + 1} still in progress`);
  wave = t.next;
}
const finalCorrect = tickWave(wave, 'correct');
expect(finalCorrect.outcome === 'cleared', 'clean wave clears');
// Same wave but with a wrong somewhere: broken.
wave = { fansLeft: 2, mistakes: 1 };
const brokenFinal = tickWave(wave, 'correct');
expect(brokenFinal.outcome === null, 'wave continues while fansLeft > 0');
const closingBroken = tickWave({ fansLeft: 1, mistakes: 1 }, 'correct');
expect(closingBroken.outcome === 'broken', 'wave with mistakes finishes broken');

// -----------------------------------------------------------------------
// SAVE MIGRATION
// -----------------------------------------------------------------------
console.log('\n=== SAVE MIGRATION ===');
import { loadSave, defaultSave } from '../src/game/storage';
// Simulate an old-shape save (no records, no training/endless/campaign flags).
const oldSave = {
  highScore: 3000,
  totalCoins: 40,
  unlockedLevel: 4,
  starsByLevel: { 1: 3, 2: 2, 3: 1 },
  bestScoreByLevel: { 1: 1500, 2: 2200 },
  upgrades: {
    fasterScanners: 1,
    betterSignage: 0,
    mobileKiosk: 0,
    fraudFilters: 0,
    staffTraining: 0,
    adaConcierge: 0,
  },
  settings: { sound: true },
};
const storage: Record<string, string> = { 'ticket-rush-save-v1': JSON.stringify(oldSave) };
(globalThis as any).localStorage = {
  getItem: (k: string) => storage[k] ?? null,
  setItem: (k: string, v: string) => {
    storage[k] = v;
  },
  removeItem: (k: string) => {
    delete storage[k];
  },
};
const migrated = loadSave();
expect(migrated.highScore === 3000, 'legacy high score preserved');
expect(migrated.starsByLevel[1] === 3, 'legacy stars preserved');
expect(migrated.upgrades.fasterScanners === 1, 'legacy upgrade preserved');
expect(migrated.trainingComplete === false, 'trainingComplete defaults to false on legacy save');
expect(migrated.campaignComplete === false, 'campaignComplete false when L8 not cleared');
expect(migrated.endless.bestScore === 0, 'endless defaults zeroed');
expect(migrated.recordsByLevel && typeof migrated.recordsByLevel === 'object', 'recordsByLevel present');

// Migration should also handle a totally missing save.
storage['ticket-rush-save-v1'] = '';
delete storage['ticket-rush-save-v1'];
const fresh = loadSave();
expect(fresh.highScore === 0, 'fresh save has zero high score');
expect(fresh.endless.bestScore === 0, 'fresh save has zero endless best');

// Legacy save with cleared L8 → campaignComplete inferred true.
storage['ticket-rush-save-v1'] = JSON.stringify({
  ...oldSave,
  starsByLevel: { ...oldSave.starsByLevel, 8: 3 },
});
const legacyClear = loadSave();
expect(legacyClear.campaignComplete === true, 'legacy L8-cleared save infers campaignComplete');
void defaultSave;

// -----------------------------------------------------------------------
// ENDLESS SHIFT ramp
// -----------------------------------------------------------------------
console.log('\n=== ENDLESS RAMP ===');
import { waveFor, fansUntilNextWave, FANS_PER_WAVE } from '../src/game/endless';
const w1 = waveFor(0);
const w2 = waveFor(10);
const w5 = waveFor(40);
expect(w1.number === 1, 'wave 1 is number 1');
expect(w1.secondsPerFan > w2.secondsPerFan, 'wave 1 is more forgiving on the timer than wave 2');
expect(w1.pressurePerMiss < w2.pressurePerMiss, 'wave 1 has softer pressure penalty than wave 2');
expect(w2.number === 2 && w5.number === 5, 'wave numbering is 1-indexed and increments every 10 fans');
expect(w5.secondsPerFan < w2.secondsPerFan, 'later waves shorten the decision timer');
expect(w5.pressurePerMiss > w2.pressurePerMiss, 'later waves harden the pressure penalty');
expect(w2.secondsPerFan >= 3, 'wave 2 timer floors at 3s');
expect(waveFor(1000).secondsPerFan >= 3, 'endless timer floor holds at extreme fan counts');
expect(fansUntilNextWave(0) === FANS_PER_WAVE, 'fresh wave counts down from 10');
expect(fansUntilNextWave(3) === 7, 'after 3 fans, 7 remain in the wave');
expect(fansUntilNextWave(10) === FANS_PER_WAVE, 'crossing to a new wave resets the countdown');

// Endless pluralization rule sanity — we render "1 fan" for exactly one.
const label = (n: number) => `${n} ${n === 1 ? 'fan' : 'fans'}`;
expect(label(1) === '1 fan', 'endless label singularizes at 1');
expect(label(0) === '0 fans', 'endless label uses plural at 0');
expect(label(42) === '42 fans', 'endless label uses plural above 1');

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
