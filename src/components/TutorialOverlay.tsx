import type { LevelDefinition } from '../game/types';
import { ACTION_META } from '../data/actionMeta';
import { getLevelMeta } from '../data/levelMeta';
import { Icon } from './Icon';

interface TutorialOverlayProps {
  level: LevelDefinition;
  onStart: () => void;
}

/** Pre-level intro: venue card plus the newly unlocked lane, if any. */
export function TutorialOverlay({ level, onStart }: TutorialOverlayProps): React.JSX.Element {
  const intro = level.introducesAction ? ACTION_META[level.introducesAction] : null;
  const meta = getLevelMeta(level.id);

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

        {intro && (
          <div className="tutorial-new-lane">
            <div
              className={`tutorial-new-lane-icon tutorial-new-lane-icon-${level.introducesAction}`}
              aria-hidden="true"
            >
              <Icon name={intro.icon} size={22} />
            </div>
            <div className="tutorial-new-lane-body">
              <div className="tutorial-new-lane-eyebrow">New lane unlocked</div>
              <div className="tutorial-new-lane-name">{intro.label}</div>
            </div>
          </div>
        )}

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
