import type { CorrectAction, FanScenario } from '../game/types';
import { FAN_SCENARIOS } from './fanTypes';

/**
 * Training queue — hand-picked, one primer per lane, ordered easy → hard.
 * We look up scenarios by id from the main pool so training uses the same
 * data as campaign play.
 */
const TRAINING_IDS = [
  'valid-1', // scan intro
  'valid-2', // scan reinforcement
  'valid-3', // scan reinforcement
  'help-1',  // helpdesk intro
  'help-2',  // helpdesk reinforcement
  'vip-1',   // vip intro
  'ada-1',   // ada intro
  'fraud-1', // fraud intro
];

export interface TrainingStep {
  fan: FanScenario;
  /** Coach callout shown *before* this fan appears, if any. */
  coach?: {
    heading: string;
    body: string;
    /** Which lane the coach is teaching, drives icon/color. */
    action: CorrectAction;
  };
}

const COACH: Record<CorrectAction, { heading: string; body: string }> = {
  scan: {
    heading: 'Scan',
    body: "Valid tickets get the green lane. Tap SCAN or press 1.",
  },
  helpdesk: {
    heading: 'Help Desk',
    body: "Wrong entrance, app not loading, account trouble — send them to HELP DESK. Tap it or press 3.",
  },
  vip: {
    heading: 'VIP',
    body: "Premium packages route through the VIP lane. Tap VIP or press 2.",
  },
  ada: {
    heading: 'ADA Access',
    body: "Accessible seating, companions, service animals — ADA ACCESS. Tap it or press 4.",
  },
  fraud: {
    heading: 'Fraud Review',
    body: "Screenshots, duplicates, mismatches — FRAUD REVIEW. Tap it or press 5.",
  },
};

/**
 * Build the training queue. If any scenario id is missing from the pool
 * (e.g. a rename), we skip it silently so training never crashes.
 */
export function buildTrainingSteps(): TrainingStep[] {
  const shownFor: Partial<Record<CorrectAction, boolean>> = {};
  const steps: TrainingStep[] = [];
  for (const id of TRAINING_IDS) {
    const fan = FAN_SCENARIOS.find((f) => f.id === id);
    if (!fan) continue;
    const coach = shownFor[fan.correctAction]
      ? undefined
      : { ...COACH[fan.correctAction], action: fan.correctAction };
    shownFor[fan.correctAction] = true;
    steps.push({ fan, coach });
  }
  return steps;
}

/** Total number of fans in the training queue. */
export const TRAINING_LENGTH = TRAINING_IDS.length;
