/**
 * Core domain types for Ticket Rush.
 * Scenario/level data lives in /src/data; pure game logic lives in /src/game.
 */

/** The five lanes the player can route a fan to. */
export type CorrectAction = 'scan' | 'vip' | 'helpdesk' | 'ada' | 'fraud';

/**
 * Broad category of the fan's ticket situation.
 *
 * A scenario carries up to TWO of these:
 *   - `issueType`          — what the ticket ACTUALLY is. The engine resolves
 *                            eligibility from this, and it always agrees with
 *                            `correctAction`.
 *   - `apparentIssueType`  — what the ticket LOOKS like at a glance. Optional,
 *                            presentation-only, and never read by the engine.
 */
export type TicketIssueType =
  | 'valid'
  | 'transfer'
  | 'vip'
  | 'wrong-entrance'
  | 'app-issue'
  | 'account-issue'
  | 'ada'
  | 'companion'
  | 'screenshot'
  | 'duplicate'
  | 'fake'
  | 'suspicious-resale'
  | 'bot-pattern';

export type Urgency = 'chill' | 'normal' | 'stressed';

/**
 * How hard a scenario is to *read* — the primary campaign difficulty knob.
 *
 * Every tier still has exactly one defensible correct action; complexity is
 * about how much attention the read costs, never about hidden information.
 *
 *  - `obvious`  — the ticket type states the answer ("Duplicate Scan —
 *                 already scanned 4 minutes ago"). Safe for a first-timer.
 *  - `standard` — one step of inference from clear facts ("locked out of her
 *                 account; tickets are inside it" → Help Desk).
 *  - `fakeout`  — the *presentation* points one way and the facts point
 *                 another. Either the tone misleads (a panicking fan holding a
 *                 perfectly valid barcode → Scan) or the ticket pill itself
 *                 misleads via `apparentIssueType`. Tests attention; the
 *                 decisive tell is always spelled out on the card.
 *  - `complex`  — two facts must be combined, or it mirrors another scenario
 *                 with one decisive difference (official resale re-issues a
 *                 barcode → Scan; resale that never re-issued → Fraud).
 *
 * Only `fakeout` and `complex` may carry an `apparentIssueType`, so `obvious`
 * and `standard` keep a truthful pill and early levels stay learnable.
 */
export type ScenarioComplexity = 'obvious' | 'standard' | 'fakeout' | 'complex';

/** Difficulty order, easiest first. Used for gating and fallback. */
export const COMPLEXITY_ORDER: ScenarioComplexity[] = [
  'obvious',
  'standard',
  'fakeout',
  'complex',
];

/** A single fan approaching the gate. */
export interface FanScenario {
  id: string;
  /** Emoji avatar — keeps the art cute and dependency-free. */
  avatar: string;
  fanName: string;
  /** Words printed on the fan card's pill. Describes the APPARENT situation. */
  ticketType: string;
  /**
   * What the ticket actually is. The engine reads this for level eligibility,
   * and it always agrees with `correctAction`. Never rendered directly.
   */
  issueType: TicketIssueType;
  /**
   * What the ticket APPEARS to be at a glance — presentation only. When set,
   * the fan card's pill takes its colour treatment from this instead of
   * `issueType`, so a rushing player who routes on pill colour alone is wrong.
   *
   * Setting this is a promise: `scenario` must still contain one decisive,
   * objective clue that proves `correctAction`. Only ever set on `fakeout` and
   * `complex` scenarios, and never in the direction that would make an
   * accessibility need look like something else.
   */
  apparentIssueType?: TicketIssueType;
  /** Short scenario text shown on the fan card. */
  scenario: string;
  seatInfo: string;
  urgency: Urgency;
  note?: string;
  correctAction: CorrectAction;
  /** Friendly one-liner explaining the right call (shown after a mistake). */
  explanation: string;
  /**
   * How hard this fan is to read. Levels gate which tiers can appear, so this
   * — not a per-scenario level number — is what shapes campaign difficulty.
   */
  complexity: ScenarioComplexity;
}

export interface LevelDefinition {
  id: number;
  name: string;
  venue: string;
  venueEmoji: string;
  tagline: string;
  /** Fans the player must process to finish the level. */
  fansToProcess: number;
  /** Seconds the player has to act on each fan. */
  secondsPerFan: number;
  /** How much line pressure a timeout/mistake adds (0-100 scale). */
  pressurePerMiss: number;
  /** Passive pressure added each second a fan waits. */
  passivePressurePerSecond: number;
  /** Which actions are available/taught at this level. */
  enabledActions: CorrectAction[];
  /** Issue types allowed in this level's scenario pool. */
  allowedIssues: TicketIssueType[];
  /**
   * Relative frequency of each lane in the fan queue. Difficulty is shaped
   * here — e.g. a scan-heavy Level 1 vs. an even mix later — rather than by
   * disabling lane buttons. A lane with weight 0 (or omitted) is simply
   * rarer, not blocked. When absent, all eligible lanes are equally likely.
   */
  laneWeights?: Partial<Record<CorrectAction, number>>;
  /**
   * Relative frequency of each scenario COMPLEXITY tier at this level. A tier
   * that is absent or 0 never appears, so Level 1 is all-`obvious` while the
   * finale draws across every tier. This is the second difficulty knob after
   * `laneWeights`, and it replaces the old per-scenario `minLevel` gate.
   */
  complexityWeights: Partial<Record<ScenarioComplexity, number>>;
  introText: string;
  /** Show a quiz after completing this level. */
  quizAfter?: boolean;
}

export interface QuizFact {
  id: string;
  question: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  /** Friendly neutral explanation shown after answering. */
  explanation: string;
  /** Coins awarded for a correct answer. */
  rewardCoins: number;
}

export type UpgradeId =
  | 'fasterScanners'
  | 'betterSignage'
  | 'mobileKiosk'
  | 'fraudFilters'
  | 'staffTraining'
  | 'adaConcierge';

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  emoji: string;
  description: string;
  maxLevel: number;
  /** Coin cost for each level (index 0 = cost of level 1). */
  costs: number[];
}

/** Player-owned upgrade levels, persisted to localStorage. */
export type UpgradeState = Record<UpgradeId, number>;

export type GamePhase =
  | 'menu'
  | 'levelIntro'
  | 'playing'
  | 'levelComplete'
  | 'levelFailed'
  | 'quiz'
  | 'upgrades';

export interface LevelStats {
  correct: number;
  wrong: number;
  timeouts: number;
  bestCombo: number;
  fastBonusCount: number;
}

/** Live state for one level run. Pure data — mutated only by gameEngine reducers. */
export interface GameState {
  phase: GamePhase;
  levelId: number;
  score: number;
  combo: number;
  coins: number;
  /** 0-100. Hits 0 → fans are miserable (still survivable, hurts stars). */
  happiness: number;
  /** 0-100. Hits 100 → level failed. */
  pressure: number;
  fansProcessed: number;
  currentFan: FanScenario | null;
  /** Seconds remaining for the current fan. */
  fanTimer: number;
  stats: LevelStats;
  /** One free mistake per level when Staff Training is owned. */
  mistakeShieldAvailable: boolean;
}

export type ActionOutcome = 'correct' | 'wrong' | 'timeout' | 'shielded';

/** Result of resolving a player action, used to drive feedback UI. */
export interface ResolveResult {
  state: GameState;
  outcome: ActionOutcome;
  pointsDelta: number;
  fastBonus: boolean;
  comboMilestone: boolean;
  explanation?: string;
}

export interface StarResult {
  stars: 0 | 1 | 2 | 3;
  accuracy: number;
  perfect: boolean;
}

/**
 * Local achievements — earned per-level or per-run. All local, no
 * "leaderboard" implied. Keep the id set small.
 */
export type MedalId =
  | 'perfect-entry'
  | 'calm-gate'
  | 'hot-streak'
  | 'fast-hands';

/** Per-level personal record. Stored in `SaveData.recordsByLevel`. */
export interface LevelRecord {
  bestScore: number;
  bestStars: 0 | 1 | 2 | 3;
  bestCombo: number;
  /** Best (lowest) average response time in ms, when measured. */
  fastestAvgMs?: number;
  /** Ever finished with no wrong routings and no timeouts. */
  perfectClear: boolean;
  /** Ever finished with final pressure < 25. */
  calmClear: boolean;
  /** Medal ids earned at least once at this level. */
  medals: MedalId[];
}

/** Endless Shift personal record. */
export interface EndlessRecord {
  bestScore: number;
  bestFans: number;
  bestCombo: number;
}

/**
 * One-time onboarding tours. Stored so a tour auto-runs at most once, and so
 * old saves (which have no `onboarding` key) can be migrated without replaying
 * tours at an experienced player.
 */
export interface OnboardingState {
  /** Home-screen tour has been seen (or skipped) at least once. */
  homeTourDone: boolean;
  /** In-game HUD tour has been seen (or skipped) at least once. */
  hudTourDone: boolean;
}

/** Persistent progress, saved to localStorage. */
export interface SaveData {
  highScore: number;
  totalCoins: number;
  /** Highest level unlocked (1-based). */
  unlockedLevel: number;
  /** Stars earned per level id. */
  starsByLevel: Record<number, number>;
  /** Best score earned per level id. Legacy — kept for menu display. */
  bestScoreByLevel: Record<number, number>;
  /** Rich per-level records (medals, calm/perfect flags, best combo). */
  recordsByLevel: Record<number, LevelRecord>;
  /** Training Shift status. */
  trainingComplete: boolean;
  /** Whether the campaign (level 8) has ever been cleared. Unlocks Endless. */
  campaignComplete: boolean;
  /** Endless Shift personal record. */
  endless: EndlessRecord;
  /** One-time tour flags. */
  onboarding: OnboardingState;
  upgrades: UpgradeState;
  settings: {
    sound: boolean;
  };
}
