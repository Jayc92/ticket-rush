import type { CorrectAction, LevelDefinition, TicketIssueType } from '../game/types';

/**
 * Campaign progression philosophy:
 *
 * Training Shift teaches the five lanes one at a time. The campaign then keeps
 * ALL FIVE LANES LIVE from Level 1 — no lane button is ever disabled, and every
 * level's queue contains all five lanes. Difficulty is shaped by four knobs:
 *
 *   1. LANE FREQUENCY   — `laneWeights` set the mix. Level 1 is Scan-led but
 *      never Scan-only (Scan is ~45%, so five straight taps of Scan cannot
 *      clear it); later levels flatten toward an even five-lane split.
 *   2. SCENARIO COMPLEXITY — `complexityWeights` gate which read-difficulty
 *      tiers appear. L1-L2 are all-`obvious`/`standard`; `fakeout` enters at
 *      L3; `complex` at L5. This replaced the old per-scenario `minLevel` gate.
 *   3. REACTION WINDOW  — `secondsPerFan` shrinks 8s → 4.25s across the run.
 *   4. PRESSURE         — `pressurePerMiss` and `passivePressurePerSecond` ramp,
 *      so the same mistake costs more later and idling costs more too.
 *
 * Within a level, pacing phases (warm-up → rush → recovery → final rush) are
 * driven by `src/game/pacing.ts`, which arms the existing Rush Wave system at
 * scheduled points instead of only when pressure spikes.
 *
 * The intended shape: every level should be losable, and no level should be
 * winnable by repeating one lane.
 */

/** All five lanes stay available in every campaign level. */
const ALL_ACTIONS: CorrectAction[] = ['scan', 'vip', 'helpdesk', 'ada', 'fraud'];

/** Every issue type is allowed; `complexityWeights` control what appears when. */
const ALL_ISSUES: TicketIssueType[] = [
  'valid',
  'transfer',
  'vip',
  'wrong-entrance',
  'app-issue',
  'account-issue',
  'ada',
  'companion',
  'screenshot',
  'duplicate',
  'fake',
  'suspicious-resale',
  'bot-pattern',
];

export const LEVELS: LevelDefinition[] = [
  {
    id: 1,
    name: 'Cozy Bean Sessions',
    venue: 'The Cozy Bean',
    venueEmoji: '☕',
    // Identity: MEET ALL FIVE LANES. Scan-led but not Scan-only — five of the
    // nine fans need a different lane, and every one of them is unmistakable.
    // The 8s window is the most generous in the game: time to actually read.
    tagline: 'Learn the lanes. Scan-led — with every kind of fan in the line.',
    fansToProcess: 9,
    secondsPerFan: 8,
    pressurePerMiss: 14,
    passivePressurePerSecond: 0.5,
    enabledActions: ALL_ACTIONS,
    allowedIssues: ALL_ISSUES,
    // ~45% Scan. Tapping only Scan tops out around 44% accuracy — below the
    // one-star line — so the level cannot be beaten by spamming one lane.
    laneWeights: { scan: 45, helpdesk: 15, vip: 15, ada: 15, fraud: 10 },
    // Nothing but unmistakable fans: the ticket type states the answer.
    complexityWeights: { obvious: 100 },
    introText:
      'All five lanes are open. Most fans just need a Scan — but VIP, Help Desk, ADA, and Fraud all show up tonight. Read the ticket, tap the lane.',
  },
  {
    id: 2,
    name: 'Lantern Theater Night',
    venue: 'Lantern Playhouse',
    venueEmoji: '🎭',
    // Identity: ONE STEP OF THINKING. Standard reads join the obvious ones
    // (locked accounts, pending transfers) and the clock tightens by a second.
    tagline: 'The queue picks up. Some tickets need a moment of thought.',
    fansToProcess: 11,
    secondsPerFan: 7,
    pressurePerMiss: 15,
    passivePressurePerSecond: 0.7,
    enabledActions: ALL_ACTIONS,
    allowedIssues: ALL_ISSUES,
    laneWeights: { scan: 36, helpdesk: 20, vip: 16, ada: 16, fraud: 12 },
    // Mostly obvious, with a real share of one-step-inference reads.
    complexityWeights: { obvious: 65, standard: 35 },
    introText:
      'Curtain call — the line moves faster now. Some tickets take a beat to read: loading issues and wrong gates head to Help Desk.',
    quizAfter: true,
  },
  {
    id: 3,
    name: 'Neon Basement Show',
    venue: 'Neon Basement',
    venueEmoji: '🪩',
    // Identity: THE FIRST FAKEOUTS. VIP-led night, and the first level where
    // a fan's tone points one way while their ticket points another.
    tagline: 'VIP night — and the first fakeouts. Trust the ticket, not the panic.',
    fansToProcess: 12,
    secondsPerFan: 6.5,
    pressurePerMiss: 16,
    passivePressurePerSecond: 0.9,
    enabledActions: ALL_ACTIONS,
    allowedIssues: ALL_ISSUES,
    laneWeights: { scan: 32, vip: 26, helpdesk: 16, ada: 14, fraud: 12 },
    // Fakeouts enter here — a small, learnable dose.
    complexityWeights: { obvious: 40, standard: 45, fakeout: 15 },
    introText:
      'Lounge passes and suites arrive — route them through VIP. Watch for tickets that look scary but are perfectly fine.',
  },
  {
    id: 4,
    name: 'Family Matinee Gate',
    venue: 'Sunnyvale Hall',
    venueEmoji: '🎪',
    // Identity: FAMILIES & ACCESSIBILITY. ADA-led, fakeouts in steady rotation.
    tagline: 'Families and accessibility. Everyone gets in, comfortably.',
    fansToProcess: 14,
    secondsPerFan: 6,
    pressurePerMiss: 17,
    passivePressurePerSecond: 1.0,
    enabledActions: ALL_ACTIONS,
    allowedIssues: ALL_ISSUES,
    laneWeights: { scan: 28, ada: 26, helpdesk: 18, vip: 14, fraud: 14 },
    complexityWeights: { obvious: 30, standard: 48, fakeout: 22 },
    introText:
      'Matinee crowd. Accessible seating, companions, and quiet entries route through ADA Access — give them the care they need.',
    quizAfter: true,
  },
  {
    id: 5,
    name: 'Civic Arena Tipoff',
    venue: 'Civic Arena',
    venueEmoji: '🏀',
    // Identity: FRAUD RISES + FIRST COMPLEX READS. Two facts must be combined
    // (official resale re-issues a barcode; this one never did).
    tagline: 'Fraud is on the rise. Spot the fakes, protect the real fans.',
    fansToProcess: 14,
    secondsPerFan: 5.75,
    pressurePerMiss: 18,
    passivePressurePerSecond: 1.1,
    enabledActions: ALL_ACTIONS,
    allowedIssues: ALL_ISSUES,
    laneWeights: { scan: 26, fraud: 26, helpdesk: 16, vip: 16, ada: 16 },
    // Complex reads enter here.
    complexityWeights: { obvious: 22, standard: 43, fakeout: 22, complex: 13 },
    introText:
      'Big game demand brings screenshots, duplicates, and fishy resale tickets. Suspicious ones get a Fraud Review.',
  },
  {
    id: 6,
    name: 'Festival South Gate',
    venue: 'Meadowburst Fields',
    venueEmoji: '🎡',
    // Identity: RUSH HOUR. Even five-lane split, two scheduled rush waves —
    // the "recover, then here comes another wave" flow starts here.
    tagline: 'Rush hour. Every ticket type, no time to breathe.',
    fansToProcess: 16,
    secondsPerFan: 5,
    pressurePerMiss: 19,
    passivePressurePerSecond: 1.3,
    enabledActions: ALL_ACTIONS,
    allowedIssues: ALL_ISSUES,
    laneWeights: { scan: 24, vip: 19, helpdesk: 19, ada: 19, fraud: 19 },
    complexityWeights: { obvious: 16, standard: 40, fakeout: 26, complex: 18 },
    introText:
      'Gates wide open, crowd surging. Every lane, back to back — keep your combo alive through the rush.',
    quizAfter: true,
  },
  {
    id: 7,
    name: 'Sold-Out Arena Night',
    venue: 'Skyline Arena',
    venueEmoji: '🎤',
    // Identity: SOLD OUT. Fakeouts and complex reads in heavy rotation.
    tagline: 'Sold out. Relentless line, fakeouts that look real.',
    fansToProcess: 18,
    secondsPerFan: 4.75,
    pressurePerMiss: 20,
    passivePressurePerSecond: 1.5,
    enabledActions: ALL_ACTIONS,
    allowedIssues: ALL_ISSUES,
    laneWeights: { scan: 22, fraud: 22, vip: 19, helpdesk: 19, ada: 18 },
    complexityWeights: { obvious: 10, standard: 34, fakeout: 32, complex: 24 },
    introText:
      'Sold-out night. The fakeouts look real and the line never stops — trust your reads and hold the combo.',
  },
  {
    id: 8,
    name: 'Stadium Final Entry',
    venue: 'Galaxy Stadium',
    venueEmoji: '🏟️',
    // Identity: CONTROLLED CHAOS. Perfectly even lanes, hardest reads, top
    // speed, three scheduled waves. The exam.
    tagline: 'Controlled chaos. Every lane, top speed. Prove your mastery.',
    fansToProcess: 22,
    secondsPerFan: 4.25,
    pressurePerMiss: 22,
    passivePressurePerSecond: 1.6,
    enabledActions: ALL_ACTIONS,
    allowedIssues: ALL_ISSUES,
    // Scan is the *least* common lane at the finale: no autopilot at the
    // stadium gate. Fraud leads — the biggest gate draws the most bad tickets.
    laneWeights: { scan: 18, fraud: 22, vip: 20, helpdesk: 20, ada: 20 },
    complexityWeights: { obvious: 6, standard: 28, fakeout: 34, complex: 32 },
    introText:
      'Final entry of the night. 22 fans, full speed, every lane in play. Get every single fan to the show.',
    quizAfter: true,
  },
];

export function getLevel(id: number): LevelDefinition {
  const level = LEVELS.find((l) => l.id === id);
  if (!level) {
    throw new Error(`Unknown level id: ${id}`);
  }
  return level;
}
