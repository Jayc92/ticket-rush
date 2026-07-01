/**
 * Core domain types for Ticket Rush.
 * Scenario/level data lives in /src/data; pure game logic lives in /src/game.
 */

/** The five lanes the player can route a fan to. */
export type CorrectAction = 'scan' | 'vip' | 'helpdesk' | 'ada' | 'fraud';

/** Broad category of the fan's ticket situation (used for theming and stats). */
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

/** A single fan approaching the gate. */
export interface FanScenario {
  id: string;
  /** Emoji avatar — keeps the art cute and dependency-free. */
  avatar: string;
  fanName: string;
  ticketType: string;
  issueType: TicketIssueType;
  /** Short scenario text shown on the fan card. */
  scenario: string;
  seatInfo: string;
  urgency: Urgency;
  note?: string;
  correctAction: CorrectAction;
  /** Friendly one-liner explaining the right call (shown after a mistake). */
  explanation: string;
  /** Minimum level this scenario can appear in (gates mechanics). */
  minLevel: number;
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
  /** Action newly introduced this level (drives the tutorial overlay). */
  introducesAction?: CorrectAction;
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
  upgrades: UpgradeState;
  settings: {
    sound: boolean;
  };
}
