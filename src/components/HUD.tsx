import type { GameState, LevelDefinition } from '../game/types';
import { comboMultiplier } from '../game/scoring';
import { getLevelMeta } from '../data/levelMeta';
import { tierIsAlarmed, TIER_METER_LABEL, type PressureTier } from '../game/pressure';
import { Icon, type IconName } from './Icon';
import { Meter } from './Meter';

interface HUDBadgeOverride {
  icon: IconName;
  /** Palette class suffix, e.g. 'endless' → `hud-venue-badge-endless`. */
  variant: string;
}

interface HUDProps {
  state: GameState;
  level: LevelDefinition;
  tier: PressureTier;
  onExit: () => void;
  /** Optional override for the small "Level X · N/M" label. */
  levelLabelOverride?: React.ReactNode;
  /** Optional override for the venue-badge tile (icon + palette). */
  badgeOverride?: HUDBadgeOverride;
  /**
   * Optional venue name override. Endless mode uses "Endless Shift"
   * instead of the campaign venue.
   */
  venueNameOverride?: string;
}

/** Top bar: venue, progress, score, combo, and the two meters. */
export function HUD({
  state,
  level,
  tier,
  onExit,
  levelLabelOverride,
  badgeOverride,
  venueNameOverride,
}: HUDProps): React.JSX.Element {
  const alarmed = tierIsAlarmed(tier);
  const multiplier = comboMultiplier(state.combo);
  const comboHot = state.combo >= 5;
  const meta = getLevelMeta(level.id);
  const badgeIcon = badgeOverride?.icon ?? meta.icon;
  const badgeClass = badgeOverride
    ? `hud-venue-badge hud-venue-badge-${badgeOverride.variant}`
    : `hud-venue-badge venue-card-art-${meta.artIdx}`;

  return (
    <header className="hud" role="banner">
      <div className="hud-row hud-row-top">
        <div className="hud-venue">
          <div className={badgeClass} aria-hidden="true">
            <Icon name={badgeIcon} size={18} />
          </div>
          <div className="hud-venue-text">
            <div className="hud-level-label">
              {levelLabelOverride ?? (
                <>
                  Level {level.id} ·{' '}
                  <span className="numeral">
                    {state.fansProcessed}/{level.fansToProcess}
                  </span>
                </>
              )}
            </div>
            <div className="hud-venue-name">{venueNameOverride ?? level.venue}</div>
          </div>
        </div>

        <div className="hud-score-block">
          <div className="hud-score-value numeral" aria-label={`Score ${state.score}`}>
            {state.score.toLocaleString()}
          </div>
          <div
            className={`hud-combo ${comboHot ? 'hud-combo-hot' : ''}`}
            aria-label={`Combo ${state.combo}`}
            data-tour="combo"
          >
            {comboHot && <Icon name="flame" size={11} />}
            <span className="numeral">{state.combo}</span> combo
            {multiplier > 1 && <span className="hud-combo-mult">×{multiplier}</span>}
          </div>
        </div>

        <button
          type="button"
          className="hud-quit"
          onClick={onExit}
          aria-label="Quit to menu"
        >
          <Icon name="close" size={14} />
        </button>
      </div>

      <div className="hud-meters">
        <Meter
          label="Confidence"
          value={state.happiness}
          tone="happiness"
          ariaLabel="Crowd confidence"
          tourId="confidence"
        />
        <Meter
          label={TIER_METER_LABEL[tier]}
          value={state.pressure}
          tone="pressure"
          warning={alarmed}
          ariaLabel="Line pressure"
          tourId="pressure"
        />
      </div>
    </header>
  );
}
