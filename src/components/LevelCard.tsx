import type { LevelDefinition, MedalId } from '../game/types';
import { getLevelMeta } from '../data/levelMeta';
import { MEDAL_META, MEDAL_ORDER, MEDALS_PER_LEVEL } from '../game/medals';
import { Icon, type IconName } from './Icon';

interface LevelCardProps {
  level: LevelDefinition;
  stars: number;
  bestScore?: number;
  /** Medal ids ever earned at this level — rendered as small dots. */
  medals?: MedalId[];
  locked: boolean;
  onPlay: () => void;
}

const MEDAL_ICON: Record<MedalId, IconName> = {
  'perfect-entry': 'sparkles',
  'calm-gate': 'shield',
  'hot-streak': 'flame',
  'fast-hands': 'bolt',
};

/**
 * Collectible event-pass style card for the level select screen.
 * Locked variant is still desirable: shows venue, mechanic chips,
 * and an unlock hint instead of going fully greyed out.
 */
export function LevelCard({
  level,
  stars,
  bestScore,
  medals = [],
  locked,
  onPlay,
}: LevelCardProps): React.JSX.Element {
  const meta = getLevelMeta(level.id);
  const cleared = stars > 0;
  const cue = cleared ? 'Replay' : 'Play';

  return (
    <button
      type="button"
      className={`venue-card ${locked ? 'venue-locked' : ''}`}
      disabled={locked}
      onClick={onPlay}
      aria-label={
        locked
          ? `Level ${level.id} ${level.name} — locked. ${meta.unlockHint}`
          : `Play Level ${level.id} ${level.name}, ${stars} of 3 stars`
      }
    >
      <div className={`venue-card-art venue-card-art-${meta.artIdx}`} aria-hidden="true">
        <Icon name={meta.icon} />
      </div>

      <div className="venue-card-body">
        <div className="venue-card-meta">
          <span className="venue-level-tag">Lv {level.id}</span>
          <span className={`venue-difficulty-tag venue-difficulty-tag-${meta.difficulty}`}>
            {meta.difficultyLabel}
          </span>
        </div>
        <div className="venue-card-name">{level.name}</div>
        <div className="venue-card-tags">
          {meta.chips.map((chip) => (
            <span key={chip} className="venue-card-tag">
              {chip}
            </span>
          ))}
        </div>
      </div>

      <div className="venue-card-right">
        {locked ? (
          <>
            <div className="venue-locked-badge">
              <Icon name="lock" size={11} />
              Locked
            </div>
            <div className="venue-locked-unlock">{meta.unlockHint}</div>
          </>
        ) : (
          <>
            <div className="venue-stars" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <Icon
                  key={n}
                  name="star"
                  size={13}
                  className={`star-icon ${n <= stars ? 'star-icon-earned' : ''}`}
                />
              ))}
            </div>
            {bestScore !== undefined && bestScore > 0 ? (
              <div className="venue-best-score numeral">{bestScore.toLocaleString()}</div>
            ) : (
              <div className="venue-play-cue">{cue}</div>
            )}
            {/*
              Venue Mastery. Medals used to be anonymous dots with a raw id in
              the tooltip, which read as decoration. Showing the count out of
              four — and the slots still empty — makes it clear there is
              something left to earn at a venue you have already 3-starred, and
              those medals now feed Operator Rank.
            */}
            {cleared && (
              <div
                className="venue-card-mastery"
                aria-label={`Mastery ${medals.length} of ${MEDALS_PER_LEVEL} medals`}
              >
                <span className="venue-card-mastery-label">
                  Mastery <span className="numeral">{medals.length}</span>/
                  <span className="numeral">{MEDALS_PER_LEVEL}</span>
                </span>
                <span className="venue-card-medals" aria-hidden="true">
                  {MEDAL_ORDER.map((m) => (
                    <span
                      key={m}
                      className={`venue-card-medal-dot ${
                        medals.includes(m) ? 'venue-card-medal-dot-earned' : ''
                      }`}
                      title={
                        medals.includes(m)
                          ? MEDAL_META[m].label
                          : `${MEDAL_META[m].label} — ${MEDAL_META[m].hint}`
                      }
                    >
                      <Icon name={MEDAL_ICON[m]} size={8} />
                    </span>
                  ))}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </button>
  );
}
