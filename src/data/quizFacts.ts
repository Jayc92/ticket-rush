import type { QuizFact, UpgradeDefinition } from '../game/types';

/**
 * Educational layer: short, neutral facts about how modern ticketing works.
 * Shown after levels 2, 4, 6, and 8. Tone: friendly, never preachy.
 */
export const QUIZ_FACTS: QuizFact[] = [
  {
    id: 'quiz-screenshots',
    question: 'Why are screenshots often rejected for mobile tickets?',
    choices: [
      'Venues dislike phones',
      'Dynamic barcodes help reduce stolen or duplicated tickets',
      'Screenshots are too bright',
      'It is random',
    ],
    correctIndex: 1,
    explanation:
      'Mobile barcodes refresh every few seconds. A screenshot freezes one moment in time, so it cannot prove the ticket is still yours — which protects fans from copied tickets.',
    rewardCoins: 15,
  },
  {
    id: 'quiz-onsale',
    question: 'Why can a high-demand onsale feel impossible even when the system is working?',
    choices: [
      'There may be far more fans than available seats',
      'All tickets are hidden',
      'The venue has no map',
      'Checkout is optional',
    ],
    correctIndex: 0,
    explanation:
      'When hundreds of thousands of fans want tens of thousands of seats, most fans miss out by pure math — even with everything running perfectly.',
    rewardCoins: 15,
  },
  {
    id: 'quiz-transfers',
    question: 'What makes an official ticket transfer safer than buying a barcode photo?',
    choices: [
      'Transfers come with snacks',
      'Photos load faster',
      'A transfer moves the real ticket into your account with a fresh barcode',
      'There is no difference',
    ],
    correctIndex: 2,
    explanation:
      'An official transfer re-issues the ticket to your account and deactivates the old barcode. A photo of a barcode can be sold to ten people at once.',
    rewardCoins: 15,
  },
  {
    id: 'quiz-bots',
    question: 'Why do venues and ticketing systems try to block bots during onsales?',
    choices: [
      'Bots take up parking spaces',
      'Bots buy tickets in bulk to resell at higher prices, beating real fans',
      'Bots give bad reviews',
      'Bots dance badly',
    ],
    correctIndex: 1,
    explanation:
      'Automated buyers can grab huge batches of tickets in seconds and resell them at a markup. Blocking them keeps more tickets at face value for real fans.',
    rewardCoins: 15,
  },
  {
    id: 'quiz-ada',
    question: 'What is companion seating?',
    choices: [
      'Seats reserved for pets',
      'Backstage seats',
      'A seat next to accessible seating so a friend or family member can sit together',
      'Standing room only',
    ],
    correctIndex: 2,
    explanation:
      'Accessible seating usually includes companion seats so fans never have to choose between access and sitting with the people they came with.',
    rewardCoins: 15,
  },
  {
    id: 'quiz-duplicates',
    question: 'A barcode scans as "already used." What most likely happened?',
    choices: [
      'The scanner is hungry',
      'The same ticket was copied or sold twice — only the first scan gets in',
      'The fan walked too fast',
      'The seat moved',
    ],
    correctIndex: 1,
    explanation:
      'Each barcode admits exactly one entry. A duplicate usually means the ticket was screenshotted or resold to multiple people — gate staff can check who truly owns it.',
    rewardCoins: 15,
  },
];

/** Upgrades purchasable between levels. Simple numeric modifiers, saved locally. */
export const UPGRADES: UpgradeDefinition[] = [
  {
    id: 'fasterScanners',
    name: 'Faster Scanners',
    emoji: '⚡',
    description: '+0.5s decision time per fan, per level.',
    maxLevel: 3,
    costs: [30, 60, 100],
  },
  {
    id: 'betterSignage',
    name: 'Better Signage',
    emoji: '🪧',
    description: 'Less line pressure from mistakes and waiting.',
    maxLevel: 3,
    costs: [25, 50, 90],
  },
  {
    id: 'mobileKiosk',
    name: 'Mobile Support Kiosk',
    emoji: '📱',
    description: '+10% Help Desk points per level.',
    maxLevel: 3,
    costs: [25, 50, 90],
  },
  {
    id: 'fraudFilters',
    name: 'Fraud Filters',
    emoji: '🔍',
    description: '+10% Fraud Review points per level.',
    maxLevel: 3,
    costs: [25, 50, 90],
  },
  {
    id: 'staffTraining',
    name: 'Staff Training',
    emoji: '🎓',
    description: 'First mistake each level is forgiven (no penalty).',
    maxLevel: 1,
    costs: [80],
  },
  {
    id: 'adaConcierge',
    name: 'ADA Concierge',
    emoji: '💜',
    description: '+10% ADA Access points per level.',
    maxLevel: 3,
    costs: [25, 50, 90],
  },
];
