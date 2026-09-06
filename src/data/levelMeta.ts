import type { IconName } from '../components/Icon';

/**
 * UI metadata for each level — icon, art palette index, difficulty tag,
 * mechanic chips, unlock hint. Kept separate from levels.ts so the engine
 * data stays pure and small.
 */
export interface LevelMeta {
  icon: IconName;
  /** Palette index 1-8 maps to .venue-card-art-N gradients. */
  artIdx: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'finale';
  difficultyLabel: string;
  /** 1-3 short chips shown on the level card. */
  chips: string[];
  /** Sentence shown on the locked card. */
  unlockHint: string;
}

export const LEVEL_META: Record<number, LevelMeta> = {
  1: {
    icon: 'music-note',
    artIdx: 1,
    difficulty: 'easy',
    difficultyLabel: 'Warm-up',
    chips: ['Mostly Scan', '9 fans'],
    unlockHint: '',
  },
  2: {
    icon: 'mask',
    artIdx: 2,
    difficulty: 'easy',
    difficultyLabel: 'Faster',
    chips: ['Queue speeds up', '11 fans'],
    unlockHint: 'Clear Level 1 to unlock',
  },
  3: {
    icon: 'disco',
    artIdx: 3,
    difficulty: 'medium',
    difficultyLabel: 'Medium',
    chips: ['VIP night', '12 fans'],
    unlockHint: 'Clear Level 2 to unlock',
  },
  4: {
    icon: 'tent',
    artIdx: 4,
    difficulty: 'medium',
    difficultyLabel: 'Medium',
    chips: ['ADA night', '14 fans'],
    unlockHint: 'Clear Level 3 to unlock',
  },
  5: {
    icon: 'basketball',
    artIdx: 5,
    difficulty: 'medium',
    difficultyLabel: 'Tense',
    chips: ['Fraud night', '14 fans'],
    unlockHint: 'Clear Level 4 to unlock',
  },
  6: {
    icon: 'ferris',
    artIdx: 6,
    difficulty: 'hard',
    difficultyLabel: 'Rush Hour',
    chips: ['Rush hour', '16 fans'],
    unlockHint: 'Clear Level 5 to unlock',
  },
  7: {
    icon: 'mic',
    artIdx: 7,
    difficulty: 'hard',
    difficultyLabel: 'Hard',
    chips: ['Sold out', '18 fans'],
    unlockHint: 'Clear Level 6 to unlock',
  },
  8: {
    icon: 'stadium',
    artIdx: 8,
    difficulty: 'finale',
    difficultyLabel: 'Finale',
    chips: ['Maximum', '22 fans'],
    unlockHint: 'Clear Level 7 to unlock',
  },
};

export function getLevelMeta(id: number): LevelMeta {
  return LEVEL_META[id] ?? LEVEL_META[1];
}
