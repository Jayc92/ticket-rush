import { useEffect, useState } from 'react';
import { TIER_BANNER_LABEL, TIER_ORDER, type PressureTier } from '../game/pressure';
import { Icon, type IconName } from './Icon';

interface RushBannerProps {
  tier: PressureTier;
}

const BANNER_ICON: Record<PressureTier, IconName> = {
  calm: 'crowd',
  building: 'crowd',
  rush: 'flame',
  critical: 'warning',
  failed: 'warning',
};

const BANNER_CLASS: Record<PressureTier, string> = {
  calm: '',
  building: 'rush-banner-building',
  rush: 'rush-banner-rush',
  critical: 'rush-banner-critical',
  failed: '',
};

/**
 * Transient banner shown for ~1.6s when the player crosses *upward* into
 * a new pressure tier. Pure presentation: never inspects scoring or
 * scenarios.
 */
export function RushBanner({ tier }: RushBannerProps): React.JSX.Element | null {
  const [shown, setShown] = useState<{ tier: PressureTier; key: number } | null>(null);
  const [prevTier, setPrevTier] = useState<PressureTier>(tier);

  useEffect(() => {
    if (tier === prevTier) return;
    const climbed = TIER_ORDER.indexOf(tier) > TIER_ORDER.indexOf(prevTier);
    setPrevTier(tier);
    if (climbed && TIER_BANNER_LABEL[tier]) {
      setShown({ tier, key: Date.now() });
    }
  }, [tier, prevTier]);

  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), 1600);
    return () => clearTimeout(t);
  }, [shown]);

  if (!shown) return null;
  const label = TIER_BANNER_LABEL[shown.tier];
  if (!label) return null;

  return (
    <div
      key={shown.key}
      className={`rush-banner ${BANNER_CLASS[shown.tier]}`}
      role="status"
      aria-live="polite"
    >
      <Icon name={BANNER_ICON[shown.tier]} size={14} />
      <span>{label}</span>
    </div>
  );
}
