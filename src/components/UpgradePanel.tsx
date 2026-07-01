import type { UpgradeId, UpgradeState } from '../game/types';
import { UPGRADES } from '../data/quizFacts';
import { Icon, type IconName } from './Icon';

interface UpgradePanelProps {
  coins: number;
  upgrades: UpgradeState;
  onBuy: (upgradeId: keyof UpgradeState) => void;
  onClose: () => void;
}

/** Maps upgrade id to a styled icon class and SVG icon name. */
const UPGRADE_VISUAL: Record<UpgradeId, { icon: IconName; cls: string }> = {
  fasterScanners: { icon: 'bolt', cls: 'upgrade-icon-scanners' },
  betterSignage: { icon: 'sign', cls: 'upgrade-icon-signage' },
  mobileKiosk: { icon: 'mobile', cls: 'upgrade-icon-kiosk' },
  fraudFilters: { icon: 'shield', cls: 'upgrade-icon-fraud' },
  staffTraining: { icon: 'graduation', cls: 'upgrade-icon-training' },
  adaConcierge: { icon: 'heart', cls: 'upgrade-icon-ada' },
};

/** Between-level shop. Upgrades are simple numeric modifiers in localStorage. */
export function UpgradePanel({
  coins,
  upgrades,
  onBuy,
  onClose,
}: UpgradePanelProps): React.JSX.Element {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">
      <div className="modal-card upgrade-panel">
        <header className="upgrade-header">
          <div className="upgrade-header-icon" aria-hidden="true">
            <Icon name="tools" size={26} />
          </div>
          <div className="upgrade-header-text">
            <div className="upgrade-header-eyebrow">Between shows</div>
            <h2 id="upgrade-title" className="upgrade-header-title">
              Gate Gear
            </h2>
          </div>
          <div className="upgrade-wallet" aria-label={`${coins} coins available`}>
            <Icon name="coin" size={14} />
            <span className="numeral">{coins}</span>
          </div>
        </header>

        <ul className="upgrade-list">
          {UPGRADES.map((upgrade) => {
            const owned = upgrades[upgrade.id];
            const maxed = owned >= upgrade.maxLevel;
            const cost = maxed ? null : upgrade.costs[owned];
            const affordable = cost !== null && cost <= coins;
            const visual = UPGRADE_VISUAL[upgrade.id];
            return (
              <li
                key={upgrade.id}
                className={`upgrade-item ${maxed ? 'upgrade-item-maxed' : ''}`}
              >
                <div className={`upgrade-icon ${visual.cls}`} aria-hidden="true">
                  <Icon name={visual.icon} size={24} />
                </div>
                <div className="upgrade-info">
                  <div className="upgrade-name">
                    {upgrade.name}
                    <span
                      className="upgrade-pips"
                      aria-label={`Level ${owned} of ${upgrade.maxLevel}`}
                    >
                      {Array.from({ length: upgrade.maxLevel }, (_, i) => (
                        <span
                          key={i}
                          className={i < owned ? 'pip pip-on' : 'pip'}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                  </div>
                  <div className="upgrade-desc">{upgrade.description}</div>
                </div>
                <button
                  type="button"
                  className={`btn-buy ${maxed ? 'btn-buy-maxed' : ''}`}
                  disabled={maxed || !affordable}
                  onClick={() => onBuy(upgrade.id)}
                  aria-label={
                    maxed
                      ? `${upgrade.name} maxed out`
                      : `Buy ${upgrade.name} for ${cost} coins`
                  }
                >
                  {maxed ? (
                    <>
                      <Icon name="check" size={12} />
                      Max
                    </>
                  ) : (
                    <>
                      <Icon name="coin" size={12} className="btn-buy-icon-coin" />
                      <span className="numeral">{cost}</span>
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="upgrade-footer">
          <button
            type="button"
            className="btn btn-primary btn-big btn-block"
            onClick={onClose}
            autoFocus
          >
            Next venue
            <Icon name="arrow-right" size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
