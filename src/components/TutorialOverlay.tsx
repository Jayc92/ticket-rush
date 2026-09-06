import type { LevelDefinition } from '../game/types';
import { getLevelMeta } from '../data/levelMeta';
import { Icon } from './Icon';

interface TutorialOverlayProps {
  level: LevelDefinition;
  onStart: () => void;
}

/**
 * Pre-level intro. Lanes are never disabled in the campaign, so this no longer
 * announces an "unlocked" lane — it reminds the player that all five lanes are
 * live and previews tonight's featured routing focus.
 */
export function TutorialOverlay({ level, onStart }: TutorialOverlayProps): React.JSX.Element {
  const meta = getLevelMeta(level.id);
  // The first meta chip names tonight's focus (e.g. "Help Desk night").
  const focusChip = meta.chips[0];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
      <div className="modal-card tutorial-card">
        <div className="tutorial-level-tag">Level {level.id} · {level.venue}</div>

        <div
          className={`tutorial-venue-art venue-card-art-${meta.artIdx}`}
          aria-hidden="true"
        >
          <Icon name={meta.icon} size={40} />
        </div>

        <h2 id="tutorial-title">{level.name}</h2>
        <p className="tutorial-tagline">{level.tagline}</p>

        <div className="tutorial-new-lane">
          <div className="tutorial-new-lane-icon tutorial-new-lane-icon-scan" aria-hidden="true">
            <Icon name="ticket" size={22} />
          </div>
          <div className="tutorial-new-lane-body">
            <div className="tutorial-new-lane-eyebrow">All five lanes live</div>
            <div className="tutorial-new-lane-name">Tonight&apos;s focus · {focusChip}</div>
          </div>
        </div>

        <p className="tutorial-intro-text">{level.introText}</p>

        <div className="tutorial-hint">
          <kbd>1</kbd> Scan · <kbd>2</kbd> VIP · <kbd>3</kbd> Help · <kbd>4</kbd> ADA ·{' '}
          <kbd>5</kbd> Fraud
        </div>

        <button
          type="button"
          className="btn btn-primary btn-big btn-block"
          onClick={onStart}
          autoFocus
        >
          Open the gate
          <Icon name="arrow-right" size={14} />
        </button>
      </div>
    </div>
  );
}
