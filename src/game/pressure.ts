/**
 * Shared pressure-tier helpers.
 *
 * One source of truth for how every UI surface (HUD, VenueScene,
 * RushBanner, ResultModal) reads pressure. Keeping the boundaries and
 * labels here prevents the drift we had when each component used its
 * own threshold.
 */

export type PressureTier = 'calm' | 'building' | 'rush' | 'critical' | 'failed';

/** Lower bound of each tier, in 0–100 pressure units. */
export const TIER_THRESHOLDS = {
  building: 31,
  rush: 61,
  critical: 80,
  failed: 100,
} as const;

/** Pressure value (0–100) → tier name. */
export function tierFor(pressure: number): PressureTier {
  if (pressure >= TIER_THRESHOLDS.failed) return 'failed';
  if (pressure >= TIER_THRESHOLDS.critical) return 'critical';
  if (pressure >= TIER_THRESHOLDS.rush) return 'rush';
  if (pressure >= TIER_THRESHOLDS.building) return 'building';
  return 'calm';
}

/** Short label shown in the HUD meter at each tier. */
export const TIER_METER_LABEL: Record<PressureTier, string> = {
  calm: 'Pressure',
  building: 'Pressure',
  rush: 'Pressure!',
  critical: 'Critical',
  failed: 'Critical',
};

/** Banner copy shown when the player *crosses up* into a tier. */
export const TIER_BANNER_LABEL: Record<PressureTier, string | null> = {
  calm: null,
  building: 'Crowd building',
  rush: 'Rush wave',
  critical: 'Gate critical',
  failed: null,
};

/**
 * Order used to detect upward crossings. `failed` is intentionally
 * excluded — the result modal handles that state.
 */
export const TIER_ORDER: PressureTier[] = ['calm', 'building', 'rush', 'critical'];

/** Should the HUD show an alarm halo for this tier? */
export function tierIsAlarmed(tier: PressureTier): boolean {
  return tier === 'rush' || tier === 'critical' || tier === 'failed';
}
