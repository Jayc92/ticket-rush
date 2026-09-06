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
import { COMPLEXITY_ORDER } from '../src/game/types';
import type {
  CorrectAction,
  FanScenario,
  ScenarioComplexity,
  TicketIssueType,
  UpgradeState,
} from '../src/game/types';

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
  const tiers = COMPLEXITY_ORDER.filter((t) => (lvl.complexityWeights[t] ?? 0) > 0);
  const eligible = FAN_SCENARIOS.filter(
    (s) => lvl.allowedIssues.includes(s.issueType) && tiers.includes(s.complexity),
  );
  expect(eligible.length > 0, `level ${lvl.id} has eligible scenarios (${eligible.length})`);
}
expect(MAX_PRESSURE === 100, 'pressure cap is 100');

// -----------------------------------------------------------------------
// PROGRESSION PHILOSOPHY: all lanes live, difficulty via frequency
// -----------------------------------------------------------------------
console.log('\n=== PROGRESSION (all lanes live) ===');
const FIVE_LANES = ['scan', 'vip', 'helpdesk', 'ada', 'fraud'];
for (const lvl of LEVELS) {
  const exposesAll = FIVE_LANES.every((l) => lvl.enabledActions.includes(l as never));
  expect(exposesAll, `level ${lvl.id} exposes all five lanes (no disabled buttons)`);
}
// Level 1's built queue should cover every lane at least once...
const q1 = buildFanQueue(LEVELS[0], FAN_SCENARIOS, makeRng(7));
const q1Lanes = new Set(q1.map((f) => f.correctAction));
expect(q1Lanes.size === 5, `level 1 queue surfaces all 5 lanes (got ${[...q1Lanes].join(',')})`);
// ...and Scan must be the plurality lane (a gentle warm-up) but strictly UNDER
// half the queue. Under half is the load-bearing part: one star needs 50%
// accuracy, so a player who taps nothing but Scan cannot reach the one-star
// line. L1 stays forgiving without being passable on autopilot.
const scanCount = q1.filter((f) => f.correctAction === 'scan').length;
const maxOther = Math.max(
  ...['vip', 'helpdesk', 'ada', 'fraud'].map(
    (l) => q1.filter((f) => f.correctAction === l).length,
  ),
);
expect(
  scanCount < q1.length / 2,
  `level 1 Scan share is under half, so spam-Scan misses 1 star (${scanCount}/${q1.length})`,
);
expect(scanCount > maxOther, `level 1 Scan dominates every other lane (${scanCount} vs ${maxOther})`);
// The opener is always an obvious Scan.
expect(q1[0]?.correctAction === 'scan', 'level 1 opens on a Scan');
// Later levels grow the non-scan share vs. Level 1.
const q6 = buildFanQueue(LEVELS[5], FAN_SCENARIOS, makeRng(7));
const l1NonScanShare = q1.filter((f) => f.correctAction !== 'scan').length / q1.length;
const l6NonScanShare = q6.filter((f) => f.correctAction !== 'scan').length / q6.length;
expect(l6NonScanShare > l1NonScanShare, 'secondary lanes appear more often by Level 6');

// Early-window teaching: on L1 every lane's FIRST appearance lands early
// (never the final fan) and its position varies across seeds — guaranteed
// early but never scripted to a fixed slot.
{
  const firstPos: Record<string, Set<number>> = { vip: new Set(), helpdesk: new Set(), ada: new Set(), fraud: new Set() };
  let latestFirst = 0;
  for (let seed = 1; seed <= 50; seed++) {
    const lanes = buildFanQueue(LEVELS[0], FAN_SCENARIOS, makeRng(seed)).map((f) => f.correctAction);
    const secondaryLanes: CorrectAction[] = ['vip', 'helpdesk', 'ada', 'fraud'];
    for (const lane of secondaryLanes) {
      const pos = lanes.indexOf(lane) + 1; // 1-based
      firstPos[lane].add(pos);
      latestFirst = Math.max(latestFirst, pos);
    }
  }
  expect(
    latestFirst < LEVELS[0].fansToProcess,
    `L1 first appearances never land on the final fan (latest = ${latestFirst}/${LEVELS[0].fansToProcess})`,
  );
  expect(
    Object.values(firstPos).every((set) => set.size >= 2),
    'L1 first-appearance slots vary across seeds (not scripted to a fixed position)',
  );
}

// -----------------------------------------------------------------------
// DECISION RHYTHM: no lane appears 3x in a row (kills "tap tap tap")
// -----------------------------------------------------------------------
console.log('\n=== DECISION RHYTHM ===');
const longestRun = (lanes: string[]): number => {
  let max = 1;
  let cur = 1;
  for (let i = 1; i < lanes.length; i++) {
    cur = lanes[i] === lanes[i - 1] ? cur + 1 : 1;
    if (cur > max) max = cur;
  }
  return max;
};
let worstRun = 1;
for (const lvl of LEVELS) {
  for (const seed of [11, 22, 33, 44, 55, 66, 77, 88]) {
    const lanes = buildFanQueue(lvl, FAN_SCENARIOS, makeRng(seed)).map((f) => f.correctAction);
    worstRun = Math.max(worstRun, longestRun(lanes));
  }
}
expect(worstRun <= 2, `no lane ever repeats 3x in a row across levels/seeds (worst run = ${worstRun})`);

// -----------------------------------------------------------------------
// PACING CURVE: timer tightens smoothly, no dead-air windows
// -----------------------------------------------------------------------
console.log('\n=== PACING CURVE ===');
const times = LEVELS.map((l) => l.secondsPerFan);
expect(
  times.every((t, i) => i === 0 || t <= times[i - 1]),
  `decision window never gets slower level-to-level (${times.join(' → ')}s)`,
);
expect(times[0] === 8, `Level 1 opens on the designed 8s window (${times[0]}s)`);
expect(
  times[times.length - 1] === 4.25,
  `finale lands on the designed 4.25s window (${times[times.length - 1]}s)`,
);
const passives = LEVELS.map((l) => l.passivePressurePerSecond);
expect(
  passives.every((p, i) => i === 0 || p >= passives[i - 1]),
  `passive pressure ramps up level-to-level (${passives.join(' → ')})`,
);

console.log('\n=== DATA CHECKS (cont.) ===');
// Every scenario must have a friendly explanation — the fakeout tells live
// here, so a missing one would make a "bad" (unclear) fakeout.
expect(
  FAN_SCENARIOS.every((s) => s.explanation && s.explanation.length > 10),
  'every scenario carries an explanation (fakeout tell)',
);

// -----------------------------------------------------------------------
// COMBO ESCALATION (game feel)
// -----------------------------------------------------------------------
console.log('\n=== COMBO ESCALATION ===');
import {
  comboMultiplier,
  comboMilestoneName,
  MAX_COMBO_MULTIPLIER,
} from '../src/game/scoring';
expect(comboMultiplier(0) === 1, 'combo x1 at 0');
expect(comboMultiplier(5) === 2, 'combo x2 at 5');
expect(comboMultiplier(10) === 3, 'combo x3 at 10');
expect(comboMultiplier(15) === 4, 'combo x4 at 15');
expect(comboMultiplier(20) === 5, 'combo reaches x5 at 20 (new ceiling)');
expect(comboMultiplier(40) === MAX_COMBO_MULTIPLIER, 'combo clamps at the max multiplier');
expect(comboMilestoneName(4) === null, 'no callout off a milestone');
expect(comboMilestoneName(5) === 'Warmed Up', 'milestone 5 named');
expect(comboMilestoneName(20) === 'Gate Legend', 'milestone 20 named');
expect(comboMilestoneName(25) === 'Unstoppable', 'past-cap milestones keep a name');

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
// Endless is unlocked only after the campaign, so Wave 1 must not feel slower
// than the tutorial Level 1 — it should continue the pace, not drop below it.
expect(
  w1.secondsPerFan <= LEVELS[0].secondsPerFan,
  `Endless Wave 1 pace (${w1.secondsPerFan}s) is no slower than Level 1 (${LEVELS[0].secondsPerFan}s)`,
);
expect(fansUntilNextWave(0) === FANS_PER_WAVE, 'fresh wave counts down from 10');
expect(fansUntilNextWave(3) === 7, 'after 3 fans, 7 remain in the wave');
expect(fansUntilNextWave(10) === FANS_PER_WAVE, 'crossing to a new wave resets the countdown');

// Endless pluralization rule sanity — we render "1 fan" for exactly one.
const label = (n: number) => `${n} ${n === 1 ? 'fan' : 'fans'}`;
expect(label(1) === '1 fan', 'endless label singularizes at 1');
expect(label(0) === '0 fans', 'endless label uses plural at 0');
expect(label(42) === '42 fans', 'endless label uses plural above 1');

// -----------------------------------------------------------------------
// COMPLEXITY TIERS — the difficulty gate that replaced per-scenario minLevel
// -----------------------------------------------------------------------
console.log('\n=== COMPLEXITY TIERS ===');
const SEEDS = [1, 7, 13, 29, 42, 77, 101, 256, 999, 1234];
/** Every tier that actually shows up in built queues for a level. */
const realizedTiers = (levelIndex: number): Set<ScenarioComplexity> => {
  const out = new Set<ScenarioComplexity>();
  for (const seed of SEEDS) {
    for (const fan of buildFanQueue(LEVELS[levelIndex], FAN_SCENARIOS, makeRng(seed))) {
      out.add(fan.complexity);
    }
  }
  return out;
};
const realized = LEVELS.map((_, i) => realizedTiers(i));

expect(
  FAN_SCENARIOS.every((s) => COMPLEXITY_ORDER.includes(s.complexity)),
  'every scenario carries a valid complexity tier',
);
// L1 must be entirely unmistakable: a first-timer never meets a fakeout.
expect(
  realized[0].size === 1 && realized[0].has('obvious'),
  `Level 1 is 100% obvious reads (got ${[...realized[0]].join(',')})`,
);
// L2 introduces standard reads but still no tricks.
expect(
  !realized[1].has('fakeout') && !realized[1].has('complex'),
  `Level 2 has no fakeouts or complex reads (got ${[...realized[1]].join(',')})`,
);
expect(realized[1].has('standard'), 'Level 2 introduces standard reads');
// First appearances of the harder tiers are pinned to the designed levels.
const firstLevelWith = (tier: ScenarioComplexity): number =>
  realized.findIndex((set) => set.has(tier)) + 1;
expect(firstLevelWith('fakeout') === 3, `fakeouts first appear at Level 3 (got ${firstLevelWith('fakeout')})`);
expect(firstLevelWith('complex') === 5, `complex reads first appear at Level 5 (got ${firstLevelWith('complex')})`);
// Difficulty must never walk backwards: the hardest tier a level can serve is
// monotonic non-decreasing, and so is the declared weight on hard tiers.
const hardestIndex = realized.map((set) =>
  Math.max(...[...set].map((t) => COMPLEXITY_ORDER.indexOf(t))),
);
expect(
  hardestIndex.every((h, i) => i === 0 || h >= hardestIndex[i - 1]),
  `hardest tier never regresses level-to-level (${hardestIndex.join(' → ')})`,
);
const hardShare = LEVELS.map(
  (l) =>
    ((l.complexityWeights.fakeout ?? 0) + (l.complexityWeights.complex ?? 0)) /
    COMPLEXITY_ORDER.reduce((sum, t) => sum + (l.complexityWeights[t] ?? 0), 0),
);
expect(
  hardShare.every((h, i) => i === 0 || h >= hardShare[i - 1]),
  `hard-tier weight never decreases (${hardShare.map((h) => Math.round(h * 100) + '%').join(' → ')})`,
);
const obviousShare = LEVELS.map(
  (l) =>
    (l.complexityWeights.obvious ?? 0) /
    COMPLEXITY_ORDER.reduce((sum, t) => sum + (l.complexityWeights[t] ?? 0), 0),
);
expect(
  obviousShare.every((o, i) => i === 0 || o <= obviousShare[i - 1]),
  `obvious-tier weight never increases (${obviousShare.map((o) => Math.round(o * 100) + '%').join(' → ')})`,
);
// A level must never serve a read harder than it declared.
let overshoot = 0;
for (let i = 0; i < LEVELS.length; i++) {
  const declared = COMPLEXITY_ORDER.filter((t) => (LEVELS[i].complexityWeights[t] ?? 0) > 0);
  for (const tier of realized[i]) if (!declared.includes(tier)) overshoot++;
}
expect(overshoot === 0, `no level serves a tier it did not declare (${overshoot} violations)`);

// -----------------------------------------------------------------------
// ALL FIVE LANES REALIZED — not just enabled, actually present in the queue
// -----------------------------------------------------------------------
console.log('\n=== ALL LANES REALIZED ===');
let laneCoverageMisses = 0;
for (let i = 0; i < LEVELS.length; i++) {
  for (const seed of SEEDS) {
    const lanes = new Set(
      buildFanQueue(LEVELS[i], FAN_SCENARIOS, makeRng(seed)).map((f) => f.correctAction),
    );
    if (lanes.size !== 5) laneCoverageMisses++;
  }
}
expect(
  laneCoverageMisses === 0,
  `every level realizes all 5 lanes on every seed (${laneCoverageMisses} misses across ${LEVELS.length * SEEDS.length} queues)`,
);
// Scan's share must fall as the campaign progresses (difficulty by mix).
const scanShare = LEVELS.map((_, i) => {
  const total = SEEDS.reduce((sum, seed) => {
    const q = buildFanQueue(LEVELS[i], FAN_SCENARIOS, makeRng(seed));
    return sum + q.filter((f) => f.correctAction === 'scan').length / q.length;
  }, 0);
  return total / SEEDS.length;
});
expect(
  scanShare.every((s, i) => i === 0 || s <= scanShare[i - 1] + 0.01),
  `Scan share never grows level-to-level (${scanShare.map((s) => Math.round(s * 100) + '%').join(' → ')})`,
);
// Every lane needs enough unmistakable fans to open a level with and to fill
// Level 1 — starved pools are what made early levels degenerate before.
for (const lane of FIVE_LANES as CorrectAction[]) {
  const obvious = FAN_SCENARIOS.filter(
    (s) => s.correctAction === lane && s.complexity === 'obvious',
  );
  expect(obvious.length >= 3, `lane ${lane} has >= 3 distinct obvious scenarios (${obvious.length})`);
}

// -----------------------------------------------------------------------
// SPAM-SCAN: tapping one lane forever must never earn a star
// -----------------------------------------------------------------------
console.log('\n=== SPAM-SCAN DEFENCE ===');
function playSpam(levelIndex: number, lane: CorrectAction, seed: number) {
  const level = LEVELS[levelIndex];
  const queue = buildFanQueue(level, FAN_SCENARIOS, makeRng(seed));
  let s = createLevelState(level, NO_UPGRADES, queue[0], 0);
  s = { ...s, phase: 'playing' as const };
  let safety = 0;
  while (s.phase === 'playing' && safety++ < 500) {
    if (!s.currentFan) break;
    const r = resolveAction(s, level, NO_UPGRADES, lane);
    s = advanceFan(r.state, level, NO_UPGRADES, queue);
  }
  return starsForLevel(s);
}
let spamStars = 0;
let worstSpamAccuracy = 0;
for (let i = 0; i < LEVELS.length; i++) {
  for (const seed of SEEDS) {
    const r = playSpam(i, 'scan', seed);
    spamStars = Math.max(spamStars, r.stars);
    worstSpamAccuracy = Math.max(worstSpamAccuracy, r.accuracy);
  }
}
expect(
  spamStars === 0,
  `spam-Scan earns 0 stars on every level and seed (best was ${spamStars} stars, peak accuracy ${Math.round(worstSpamAccuracy * 100)}%)`,
);

// -----------------------------------------------------------------------
// FAIRNESS — the five learnable patterns each map to exactly one lane
// -----------------------------------------------------------------------
console.log('\n=== FAIRNESS PATTERNS ===');
/**
 * Each learnable pattern, as a predicate over the fan's own words plus the one
 * lane it must resolve to. Predicates rather than loose keywords, because the
 * point is that a *cue* maps to exactly one lane: "transfer accepted" and
 * "transfer never accepted" share a word and must never share a lane.
 */
const PATTERNS: { label: string; match: (text: string) => boolean; lane: CorrectAction }[] = [
  {
    // The duplicate rule outranks the transfer rule: an accepted transfer is a
    // real ticket *unless* the same barcode is live somewhere else too. Both
    // halves are taught in `obvious` fans, and the exception spells itself out
    // on the card ("both copies are live"), so combining them is a `complex`
    // read rather than hidden information.
    label: 'accepted transfer, single live copy → Scan',
    match: (t) =>
      /transfer/i.test(t) &&
      /accepted|completed/i.test(t) &&
      !/never accepted|pending|second account|both copies/i.test(t),
    lane: 'scan',
  },
  {
    label: 'one barcode live in two accounts → Fraud Review',
    match: (t) => /second account|both copies/i.test(t),
    lane: 'fraud',
  },
  {
    label: 'unaccepted / pending transfer → Help Desk',
    match: (t) => /transfer/i.test(t) && /never accepted|pending/i.test(t),
    lane: 'helpdesk',
  },
  {
    label: 'duplicate scan → Fraud Review',
    match: (t) => /already scanned|duplicate ticket|same barcode/i.test(t),
    lane: 'fraud',
  },
  {
    label: 'gate mismatch → Help Desk',
    match: (t) => /says gate \w+, but/i.test(t),
    lane: 'helpdesk',
  },
  {
    label: 'companion seating → ADA Access',
    match: (t) => /companion seat/i.test(t),
    lane: 'ada',
  },
  {
    label: 'VIP access on the pass → VIP',
    match: (t) => /vip (check-in|entrance|access)/i.test(t),
    lane: 'vip',
  },
];
for (const pattern of PATTERNS) {
  const hits = FAN_SCENARIOS.filter((s) =>
    pattern.match(`${s.scenario} ${s.seatInfo} ${s.ticketType}`),
  );
  expect(hits.length > 0, `pattern present in the data: ${pattern.label} (${hits.length} fans)`);
  const wrongLane = hits.filter((s) => s.correctAction !== pattern.lane);
  expect(
    wrongLane.length === 0,
    `pattern maps to exactly one lane: ${pattern.label}${
      wrongLane.length ? ` — broken by ${wrongLane.map((s) => s.id).join(',')}` : ''
    }`,
  );
}
// Every fan must resolve to exactly one of the five lanes, and carry the
// explanation that makes the correct read learnable after the fact.
expect(
  FAN_SCENARIOS.every((s) => (FIVE_LANES as CorrectAction[]).includes(s.correctAction)),
  'every scenario resolves to one of the five real lanes',
);

// -----------------------------------------------------------------------
// WITHIN-LEVEL PACING — scheduled rush waves shape each level
// -----------------------------------------------------------------------
console.log('\n=== PACING PHASES ===');
import { scheduledWaveStarts, phaseFor } from '../src/game/pacing';
const starts = LEVELS.map((l) => scheduledWaveStarts(l));
expect(starts[0].length === 0, 'Level 1 has no scheduled rush (learning level)');
expect(starts[1].length === 0, 'Level 2 has no scheduled rush (learning level)');
expect(
  starts.slice(2).every((s) => s.length >= 1),
  `Levels 3-8 all get at least one scheduled rush (${starts.map((s) => s.length).join(',')})`,
);
expect(starts[5].length === 2, `Level 6 gets two rushes (got ${starts[5].length})`);
expect(starts[6].length === 2, `Level 7 gets two rushes (got ${starts[6].length})`);
expect(starts[7].length === 3, `Level 8 gets three rushes (got ${starts[7].length})`);
let badSchedule = 0;
for (let i = 0; i < LEVELS.length; i++) {
  for (let j = 0; j < starts[i].length; j++) {
    // Never on the opener, and always enough room to finish inside the level.
    if (starts[i][j] < 1) badSchedule++;
    if (starts[i][j] + RUSH_WAVE_LENGTH > LEVELS[i].fansToProcess) badSchedule++;
    // Never overlapping the previous wave.
    if (j > 0 && starts[i][j] - starts[i][j - 1] < RUSH_WAVE_LENGTH) badSchedule++;
  }
}
expect(
  badSchedule === 0,
  `scheduled rushes never open a level, overlap, or run past the end (${badSchedule} violations)`,
);
// Every level opens in warm-up and every scheduled rush is reachable.
expect(
  LEVELS.every((l) => phaseFor(0, l) === 'warmup'),
  'every level opens in the warm-up phase',
);
expect(
  LEVELS.every((l, i) => starts[i].every((s) => ['rush', 'final'].includes(phaseFor(s, l)))),
  'every scheduled start reports a rush or final-rush phase',
);
expect(
  starts[7].some((s) => phaseFor(s, LEVELS[7]) === 'final'),
  'the finale ends on a final-rush phase',
);

// -----------------------------------------------------------------------
// ONBOARDING MIGRATION — tours for new players, never for veterans
// -----------------------------------------------------------------------
console.log('\n=== ONBOARDING MIGRATION ===');
// A legacy save that has clearly been played must NOT be ambushed by a tour.
storage['ticket-rush-save-v1'] = JSON.stringify(oldSave);
const veteran = loadSave();
expect(
  veteran.onboarding.homeTourDone && veteran.onboarding.hudTourDone,
  'legacy played save has both tours marked done (no ambush after update)',
);
// A genuinely fresh save gets both tours.
delete storage['ticket-rush-save-v1'];
const newcomer = loadSave();
expect(
  !newcomer.onboarding.homeTourDone && !newcomer.onboarding.hudTourDone,
  'fresh save has both tours pending',
);
// A legacy save with no play history at all is treated as new.
storage['ticket-rush-save-v1'] = JSON.stringify({ settings: { sound: true } });
const untouched = loadSave();
expect(
  !untouched.onboarding.homeTourDone,
  'legacy save with no play history still gets the tour',
);
// A partially-written onboarding block merges over defaults rather than
// throwing away the missing half.
storage['ticket-rush-save-v1'] = JSON.stringify({
  ...oldSave,
  onboarding: { homeTourDone: true },
});
const partial = loadSave();
expect(
  partial.onboarding.homeTourDone && partial.onboarding.hudTourDone === false,
  'partial onboarding block merges over defaults',
);

// -----------------------------------------------------------------------
// OPERATOR RANK — medals feed rank, and no save can lose a title
// -----------------------------------------------------------------------
console.log('\n=== OPERATOR RANK ===');
import { operatorRank, totalMedals } from '../src/game/rank';
import { MEDAL_ORDER, MEDALS_PER_LEVEL } from '../src/game/medals';
const blankSave = defaultSave();
expect(operatorRank(blankSave).title === 'Trainee', 'a blank save ranks Trainee');
expect(operatorRank(blankSave).points === 0, 'a blank save has 0 rank points');
// Stars-only save: rank points must equal stars exactly, so the old ladder is
// reproduced and nobody is demoted by this update.
const starsOnly = {
  ...defaultSave(),
  starsByLevel: { 1: 3, 2: 3, 3: 3, 4: 2, 5: 2 },
};
expect(totalMedals(starsOnly) === 0, 'a stars-only save has no medals');
expect(operatorRank(starsOnly).points === 13, 'stars-only rank points equal the star total');
expect(
  operatorRank(starsOnly).title === 'Lead Usher',
  `stars-only save keeps its old title (got ${operatorRank(starsOnly).title})`,
);
// Medals must actually move the needle.
const withMedals = {
  ...starsOnly,
  recordsByLevel: {
    1: { bestScore: 0, bestStars: 3 as const, bestCombo: 0, perfectClear: true, calmClear: true, medals: [...MEDAL_ORDER] },
    2: { bestScore: 0, bestStars: 3 as const, bestCombo: 0, perfectClear: true, calmClear: true, medals: [...MEDAL_ORDER] },
  },
};
expect(totalMedals(withMedals) === 2 * MEDALS_PER_LEVEL, 'medals are counted across levels');
expect(
  operatorRank(withMedals).points > operatorRank(starsOnly).points,
  'earning medals raises rank points',
);
expect(
  operatorRank(withMedals).tier > operatorRank(starsOnly).tier,
  'enough medals promote you a tier (medals are not cosmetic)',
);
// Rank can never regress: points are stars + medals, so >= stars always.
expect(
  operatorRank(withMedals).points >= operatorRank(withMedals).stars,
  'rank points are never below the star total',
);
// The ceiling is reachable but not trivially: max points = 24 stars + 32 medals.
const maxed = {
  ...defaultSave(),
  starsByLevel: Object.fromEntries(LEVELS.map((l) => [l.id, 3])),
  recordsByLevel: Object.fromEntries(
    LEVELS.map((l) => [
      l.id,
      { bestScore: 0, bestStars: 3 as const, bestCombo: 0, perfectClear: true, calmClear: true, medals: [...MEDAL_ORDER] },
    ]),
  ),
};
expect(operatorRank(maxed).points === 56, `a fully mastered save reaches 56 points (got ${operatorRank(maxed).points})`);
expect(operatorRank(maxed).nextAt === null, 'the top rank has no next threshold');
expect(
  operatorRank(maxed).title !== operatorRank(starsOnly).title,
  'full mastery reaches a title stars alone cannot',
);
// Stars alone must NOT reach the top tier — otherwise medals are decoration.
const allStarsNoMedals = { ...defaultSave(), starsByLevel: Object.fromEntries(LEVELS.map((l) => [l.id, 3])) };
expect(
  operatorRank(allStarsNoMedals).nextAt !== null,
  '3-starring everything still leaves rank to climb via medals',
);

// =======================================================================
// PILL HONESTY — the ticket pill says what the ticket LOOKS like, and on
// hard fans that is deliberately not the same as what to DO about it.
//
// The exploit this section exists to kill: before `apparentIssueType`, the
// pill's colour equalled the correct lane on 43/43 scenarios, so a player who
// memorised five colours could clear the campaign without reading a word.
// =======================================================================
console.log('\n=== PILL vs ANSWER: architecture ===');

/** Mirrors `pillVariant()` in FanCard.tsx — the pill treatment each type renders as. */
const PILL_VARIANT: Record<TicketIssueType, string> = {
  valid: 'pill-valid',
  transfer: 'pill-valid',
  vip: 'pill-vip',
  'app-issue': 'pill-helpdesk',
  'account-issue': 'pill-helpdesk',
  'wrong-entrance': 'pill-helpdesk',
  ada: 'pill-ada',
  companion: 'pill-ada',
  screenshot: 'pill-fraud',
  duplicate: 'pill-fraud',
  fake: 'pill-fraud',
  'suspicious-resale': 'pill-fraud',
  'bot-pattern': 'pill-fraud',
};
/** The lane each pill colour "obviously" points at — what a colour-memoriser taps. */
const VARIANT_LANE: Record<string, CorrectAction> = {
  'pill-valid': 'scan',
  'pill-vip': 'vip',
  'pill-helpdesk': 'helpdesk',
  'pill-ada': 'ada',
  'pill-fraud': 'fraud',
};
const apparentOf = (s: FanScenario): TicketIssueType => s.apparentIssueType ?? s.issueType;
/** The lane the visible pill implies. */
const pillLane = (s: FanScenario): CorrectAction => VARIANT_LANE[PILL_VARIANT[apparentOf(s)]];
/** True when the pill points at a different lane than the correct action. */
const isMismatch = (s: FanScenario): boolean => pillLane(s) !== s.correctAction;

// The engine's invariant: the RESOLVING type always agrees with the answer.
// This is what keeps `allowedIssues` filtering honest and the judge unchanged.
const resolvingDisagree = FAN_SCENARIOS.filter(
  (s) => VARIANT_LANE[PILL_VARIANT[s.issueType]] !== s.correctAction,
);
expect(
  resolvingDisagree.length === 0,
  `every scenario's resolving issueType still agrees with its correctAction${
    resolvingDisagree.length ? ` — broken by ${resolvingDisagree.map((s) => s.id).join(',')}` : ''
  }`,
);

// (1) + (2) Early levels must teach the visual language truthfully, so the
// deception is confined to the two hard tiers by construction.
for (const tier of ['obvious', 'standard'] as ScenarioComplexity[]) {
  const leaky = FAN_SCENARIOS.filter((s) => s.complexity === tier && s.apparentIssueType);
  expect(
    leaky.length === 0,
    `no ${tier} scenario carries an apparentIssueType${
      leaky.length ? ` — ${leaky.map((s) => s.id).join(',')}` : ''
    }`,
  );
  const mism = FAN_SCENARIOS.filter((s) => s.complexity === tier && isMismatch(s));
  expect(mism.length === 0, `no ${tier} scenario's pill points at the wrong lane`);
}

// (4) + (5) Some hard fans mislead; not all of them do. Difficulty still has to
// come from pace, mix and pressure, not from deception everywhere.
for (const tier of ['fakeout', 'complex'] as ScenarioComplexity[]) {
  const pool = FAN_SCENARIOS.filter((s) => s.complexity === tier);
  const mism = pool.filter(isMismatch);
  expect(mism.length > 0, `${tier} tier has misleading pills (${mism.length}/${pool.length})`);
  expect(
    mism.length < pool.length,
    `${tier} tier still has truthful-pill fans (${pool.length - mism.length}/${pool.length})`,
  );
  expect(
    mism.length / pool.length <= 0.8,
    `${tier} deception rate stays under 80% (${Math.round((mism.length / pool.length) * 100)}%)`,
  );
}

// Accessibility is never the deception: an ADA-looking pill always means ADA.
const adaBait = FAN_SCENARIOS.filter(
  (s) => PILL_VARIANT[apparentOf(s)] === 'pill-ada' && s.correctAction !== 'ada',
);
expect(
  adaBait.length === 0,
  `an accessible-seating pill always routes to ADA${
    adaBait.length ? ` — broken by ${adaBait.map((s) => s.id).join(',')}` : ''
  }`,
);

// -----------------------------------------------------------------------
// (6) FAIRNESS AUDIT — every misleading pill is signed off with the exact
// decisive clue that proves the answer. The table must cover the mismatch
// set exactly, so a new deception cannot be added without auditing it.
// -----------------------------------------------------------------------
console.log('\n=== FAIRNESS AUDIT: decisive clues ===');
const CLUE_AUDIT: Record<string, { tempts: CorrectAction; clue: string }> = {
  // fakeout
  'valid-8': { tempts: 'fraud', clue: 'New dynamic barcode active' },
  'valid-9': { tempts: 'fraud', clue: 'single order in her own name' },
  'vip-6': { tempts: 'vip', clue: 'admission ticket is standard entry' },
  'help-9': { tempts: 'scan', clue: 'ticket requires Gate D' },
  'fraud-9': { tempts: 'scan', clue: 'no dynamic barcode is in her account' },
  'vip-10': { tempts: 'scan', clue: 'stamped GUEST LIST — PREMIUM ENTRANCE' },
  'help-10': { tempts: 'vip', clue: 'dated for tomorrow night' },
  'ada-9': { tempts: 'scan', clue: 'flagged WHEELCHAIR SPACE' },
  'fraud-12': { tempts: 'vip', clue: 'no hologram and no matching order' },
  'vip-14': { tempts: 'fraud', clue: 'needs issuing at premium check-in' },
  'valid-11': { tempts: 'fraud', clue: 'barcode is sharp and the order matches' },
  // complex
  'valid-6': { tempts: 'fraud', clue: 'barcode was re-issued to her account' },
  'vip-5': { tempts: 'scan', clue: 'VIP lounge ACCESS add-on' },
  'help-7': { tempts: 'scan', clue: 'names the venue across the street' },
  'fraud-11': { tempts: 'scan', clue: 'both copies are live' },
  'ada-10': { tempts: 'scan', clue: 'approved accessible relocation' },
  'fraud-13': { tempts: 'helpdesk', clue: 'already scanned an hour ago' },
};
const mismatchIds = FAN_SCENARIOS.filter(isMismatch)
  .map((s) => s.id)
  .sort();
const auditedIds = Object.keys(CLUE_AUDIT).sort();
expect(
  mismatchIds.join(',') === auditedIds.join(','),
  `every misleading pill is audited (${mismatchIds.length} mismatched, ${auditedIds.length} audited)`,
);
for (const [id, audit] of Object.entries(CLUE_AUDIT)) {
  const fan = FAN_SCENARIOS.find((s) => s.id === id);
  if (!fan) {
    expect(false, `audited scenario ${id} exists`);
    continue;
  }
  expect(
    fan.scenario.includes(audit.clue),
    `${id}: decisive clue is on the card ("${audit.clue}")`,
  );
  // The pill must point at the tempting lane, and the temptation must be a real
  // lane that is NOT the answer — otherwise there is nothing to resist.
  expect(
    pillLane(fan) === audit.tempts && audit.tempts !== fan.correctAction,
    `${id}: pill tempts ${audit.tempts}, answer is ${fan.correctAction}`,
  );
  expect(fan.explanation.length >= 40, `${id}: teaches the read afterwards in the explanation`);
}

// A misleading pill is only fair if its words are ambiguous across the pool —
// if a label mapped to exactly one lane, memorising labels would replace
// memorising colours. Every label worn by a mismatched fan must be shared.
const labelLanes = new Map<string, Set<CorrectAction>>();
for (const s of FAN_SCENARIOS) {
  if (!labelLanes.has(s.ticketType)) labelLanes.set(s.ticketType, new Set());
  labelLanes.get(s.ticketType)!.add(s.correctAction);
}
const oracleLabels = FAN_SCENARIOS.filter(isMismatch)
  .map((s) => s.ticketType)
  .filter((label) => labelLanes.get(label)!.size < 2);
expect(
  oracleLabels.length === 0,
  `no misleading fan wears a label that maps to one lane${
    oracleLabels.length ? ` — ${[...new Set(oracleLabels)].join(', ')}` : ''
  }`,
);

// -----------------------------------------------------------------------
// (3) DIFFICULTY CURVE — how often a level actually shows a misleading pill.
// Measured on real generated queues, averaged over every seed.
// -----------------------------------------------------------------------
console.log('\n=== MISLEADING-PILL FREQUENCY BY LEVEL ===');
const mismatchShare = LEVELS.map((_, i) => {
  let total = 0;
  for (const seed of SEEDS) {
    const q = buildFanQueue(LEVELS[i], FAN_SCENARIOS, makeRng(seed));
    total += q.filter(isMismatch).length / q.length;
  }
  return total / SEEDS.length;
});
console.log(
  mismatchShare.map((s, i) => `  L${i + 1}: ${(s * 100).toFixed(1)}%`).join('\n'),
);
// Target bands from the design brief (targets, not rigid quotas — the bands
// below are the brief's numbers with a 3pt tolerance for queue-generation noise).
const BANDS: [number, number][] = [
  [0, 0],
  [0, 0.03],
  [0.07, 0.18],
  [0.12, 0.23],
  [0.17, 0.28],
  [0.22, 0.33],
  [0.27, 0.38],
  [0.32, 0.43],
];
for (let i = 0; i < LEVELS.length; i++) {
  const [lo, hi] = BANDS[i];
  expect(
    mismatchShare[i] >= lo && mismatchShare[i] <= hi,
    `L${i + 1} misleading-pill share ${(mismatchShare[i] * 100).toFixed(1)}% is inside ${(lo * 100).toFixed(0)}-${(hi * 100).toFixed(0)}%`,
  );
}
expect(mismatchShare[0] === 0, 'Level 1 never shows a misleading pill');
expect(mismatchShare[1] <= 0.03, `Level 2 is effectively free of them (${(mismatchShare[1] * 100).toFixed(1)}%)`);
// Rises across L3-L8. Allowed to plateau by a point (lane mix moves too), never
// to fall back, and the span from L3 to L8 must be substantial.
for (let i = 3; i < LEVELS.length; i++) {
  expect(
    mismatchShare[i] >= mismatchShare[i - 1] - 0.01,
    `L${i + 1} is no less misleading than L${i} (${(mismatchShare[i] * 100).toFixed(1)}% vs ${(mismatchShare[i - 1] * 100).toFixed(1)}%)`,
  );
}
expect(
  mismatchShare[7] - mismatchShare[2] >= 0.18,
  `deception grows at least 18pt from L3 to L8 (${((mismatchShare[7] - mismatchShare[2]) * 100).toFixed(1)}pt)`,
);

// -----------------------------------------------------------------------
// (7) + (8) THE TWO PLAYERS. Informed play reads the scenario; pill-only play
// routes on the visible pill and nothing else. The gap between them IS the
// mastery model.
// -----------------------------------------------------------------------
console.log('\n=== INFORMED vs PILL-ONLY ===');
function playStrategy(levelIndex: number, seed: number, choose: (fan: FanScenario) => CorrectAction) {
  const level = LEVELS[levelIndex];
  const queue = buildFanQueue(level, FAN_SCENARIOS, makeRng(seed));
  let s = createLevelState(level, NO_UPGRADES, queue[0], 0);
  s = { ...s, phase: 'playing' as const };
  let safety = 0;
  while (s.phase === 'playing' && safety++ < 500) {
    if (!s.currentFan) break;
    const r = resolveAction(s, level, NO_UPGRADES, choose(s.currentFan));
    s = advanceFan(r.state, level, NO_UPGRADES, queue);
  }
  return { ...starsForLevel(s), phase: s.phase };
}
const informed = (fan: FanScenario) => fan.correctAction;
const pillOnly = (fan: FanScenario) => pillLane(fan);

type Summary = { stars: number; bestStars: number; accuracy: number; cleared: number };
const summarise = (levelIndex: number, choose: (fan: FanScenario) => CorrectAction): Summary => {
  let stars = 0;
  let bestStars = 0;
  let accuracy = 0;
  let cleared = 0;
  for (const seed of SEEDS) {
    const r = playStrategy(levelIndex, seed, choose);
    stars += r.stars;
    bestStars = Math.max(bestStars, r.stars);
    accuracy += r.accuracy;
    if (r.phase === 'levelComplete') cleared++;
  }
  return {
    stars: stars / SEEDS.length,
    bestStars,
    accuracy: accuracy / SEEDS.length,
    cleared: cleared / SEEDS.length,
  };
};
const informedBy = LEVELS.map((_, i) => summarise(i, informed));
const pillOnlyBy = LEVELS.map((_, i) => summarise(i, pillOnly));
for (let i = 0; i < LEVELS.length; i++) {
  const a = informedBy[i];
  const b = pillOnlyBy[i];
  console.log(
    `  L${i + 1}  informed: ${(a.accuracy * 100).toFixed(0)}% acc, ${a.stars.toFixed(1)}★, cleared ${(a.cleared * 100).toFixed(0)}%` +
      `   |   pill-only: ${(b.accuracy * 100).toFixed(0)}% acc, ${b.stars.toFixed(1)}★, cleared ${(b.cleared * 100).toFixed(0)}%`,
  );
}
// (8) Perfect informed play still clears everything at full marks.
for (let i = 0; i < LEVELS.length; i++) {
  expect(informedBy[i].cleared === 1, `informed play clears L${i + 1} on every seed`);
  expect(informedBy[i].stars === 3, `informed play 3-stars L${i + 1} on every seed`);
}
// (7) Pill-only play is fine while the game is teaching, then falls apart.
expect(pillOnlyBy[0].accuracy === 1, 'pill-only is perfect on L1 — the pill is the lesson there');
for (let i = 2; i < LEVELS.length; i++) {
  expect(
    pillOnlyBy[i].accuracy < informedBy[i].accuracy,
    `informed beats pill-only on L${i + 1} (${(informedBy[i].accuracy * 100).toFixed(0)}% vs ${(pillOnlyBy[i].accuracy * 100).toFixed(0)}%)`,
  );
}
// "Strong results" means 3 stars.
//
// L3-L5 are still gentle on purpose — at a 12-19% misleading-pill rate a lucky
// seed can contain none at all, and a pill-only player 3-stars it. That is the
// correct outcome: making early levels deception-proof would mean making them
// deceptive. What must not survive is *relying* on the pill, so the requirement
// there is that the average falls clearly short of informed play.
for (let i = 2; i < 5; i++) {
  expect(
    pillOnlyBy[i].stars <= 2.7,
    `pill-only cannot count on 3 stars at L${i + 1} (averages ${pillOnlyBy[i].stars.toFixed(1)}★)`,
  );
}
// From L6 on, a 3-star is out of reach on every single seed.
for (let i = 5; i < LEVELS.length; i++) {
  expect(
    pillOnlyBy[i].bestStars < 3,
    `pill-only cannot 3-star L${i + 1} on any seed (best ${pillOnlyBy[i].bestStars}★)`,
  );
}
// And the finale is simply out of reach: too many misleading pills to survive.
expect(
  pillOnlyBy[7].cleared === 0,
  `pill-only never survives L8 (cleared ${(pillOnlyBy[7].cleared * 100).toFixed(0)}% of seeds)`,
);
expect(
  pillOnlyBy[7].stars <= 1,
  `pill-only averages at most 1 star on L8 (${pillOnlyBy[7].stars.toFixed(1)}★)`,
);
// Across the whole campaign a colour-memoriser leaves a third of the stars behind.
const pillOnlyStarTotal = pillOnlyBy.reduce((n, r) => n + r.stars, 0);
const informedStarTotal = informedBy.reduce((n, r) => n + r.stars, 0);
expect(
  pillOnlyStarTotal <= informedStarTotal * 0.7,
  `pill-only leaves >=30% of campaign stars unreachable (${pillOnlyStarTotal.toFixed(1)}★ vs ${informedStarTotal.toFixed(1)}★)`,
);

// -----------------------------------------------------------------------
// (10) + (11) Training and Endless are untouched by this change.
// -----------------------------------------------------------------------
console.log('\n=== TRAINING + ENDLESS UNCHANGED ===');
expect(
  trainingSteps.every((s) => !s.fan.apparentIssueType),
  'no training fan carries a misleading pill — the tutorial is always honest',
);
expect(
  trainingSteps.every((s) => !isMismatch(s.fan)),
  "every training fan's pill points at the lane the coach is teaching",
);
// Endless shuffles the whole pool, so it just needs every fan to be playable.
expect(
  FAN_SCENARIOS.every((s) => s.ticketType.length > 0 && s.explanation.length > 0),
  'every fan in the Endless pool renders a pill and can teach its answer',
);
expect(FAN_SCENARIOS.length >= 50, `Endless pool grew with the new fans (${FAN_SCENARIOS.length})`);

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
