import type { SaveData } from './types';

/**
 * Operator Rank — the one progression title the game shows, derived from data
 * it already stores.
 *
 * Rank counts STARS + MEDALS. That is deliberate: medals were previously
 * computed, stored, and displayed as 8px dots that changed nothing, which made
 * chasing "Perfect Entry" or "Calm Gate" pointless. Feeding them into rank is
 * the cheapest honest way to make them matter — it connects mastery play to an
 * existing, visible reward instead of inventing a new currency to justify them.
 *
 * Stars measure whether you cleared a venue well. Medals measure *how* you
 * cleared it (flawless, calm, hot streak, fast hands). Rank is the sum, so a
 * player who 3-stars everything and a player who chases medals both climb.
 *
 * Migration safety: rank points are always >= stars, and the first six
 * thresholds are unchanged from the stars-only version, so no existing save can
 * lose a title it already had. Two tiers were added above the old ceiling to
 * give medal collectors somewhere to go.
 */
export interface OperatorRank {
  title: string;
  /** 1-based tier index. */
  tier: number;
  /** Stars accumulated across the campaign (max 24). */
  stars: number;
  /** Medals accumulated across the campaign (max 32: 4 per level, 8 levels). */
  medals: number;
  /** Rank points = stars + medals. */
  points: number;
  /** Points needed to reach the next tier, or null at max. */
  nextAt: number | null;
}

/**
 * Point thresholds → titles. Available points: 24 stars + 32 medals = 56.
 * The first six thresholds match the original stars-only ladder exactly.
 */
const RANK_TIERS: { min: number; title: string }[] = [
  { min: 0, title: 'Trainee' },
  { min: 3, title: 'Gate Hand' },
  { min: 7, title: 'Scanner' },
  { min: 12, title: 'Lead Usher' },
  { min: 17, title: 'Gate Captain' },
  { min: 22, title: 'Venue Ops Chief' },
  { min: 34, title: 'Ops Director' },
  { min: 46, title: 'Venue Legend' },
];

/** Total medals earned across every level. */
export function totalMedals(save: SaveData): number {
  return Object.values(save.recordsByLevel).reduce(
    (sum, record) => sum + (record?.medals?.length ?? 0),
    0,
  );
}

export function operatorRank(save: SaveData): OperatorRank {
  const stars = Object.values(save.starsByLevel).reduce((a, b) => a + b, 0);
  const medals = totalMedals(save);
  const points = stars + medals;
  let tierIndex = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (points >= RANK_TIERS[i].min) tierIndex = i;
  }
  const next = RANK_TIERS[tierIndex + 1];
  return {
    title: RANK_TIERS[tierIndex].title,
    tier: tierIndex + 1,
    stars,
    medals,
    points,
    nextAt: next ? next.min : null,
  };
}
