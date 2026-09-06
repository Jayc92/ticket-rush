import type { GameState, LevelDefinition, MedalId, StarResult } from '../game/types';
import { accuracyOf } from '../game/scoring';
import { TIER_THRESHOLDS } from '../game/pressure';
import { MEDAL_META, MEDAL_ORDER, MEDALS_PER_LEVEL } from '../game/medals';
import { Icon, type IconName } from './Icon';
import { Meter } from './Meter';

interface ResultModalProps {
  state: GameState;
  level: LevelDefinition;
  starResult: StarResult | null;
  coinsEarned: number;
  /** Medals earned on this run (all — new plus already-owned). */
  medals?: MedalId[];
  /** Subset of `medals` that were earned for the first time this run. */
  newMedals?: MedalId[];
  /**
   * Every medal ever earned at this venue, including previous runs. Drives the
   * "Mastery n/4" line so the player can see what is still uncollected here.
   */
  masteryMedals?: MedalId[];
  failed: boolean;
  isLastLevel: boolean;
  /** "Replay this level" */
  onRetry: () => void;
  /** Primary continue: takes the player to quiz/upgrades/next-level. */
  onContinue: () => void;
  /** Quit back to the menu. */
  onMenu: () => void;
}

const MEDAL_ICON: Record<MedalId, IconName> = {
  'perfect-entry': 'sparkles',
  'calm-gate': 'shield',
  'hot-streak': 'flame',
  'fast-hands': 'bolt',
};

/** End-of-level "Entry Report" modal — success and failure share layout. */
export function ResultModal({
  state,
  level,
  starResult,
  coinsEarned,
  medals = [],
  newMedals = [],
  masteryMedals = [],
  failed,
  isLastLevel,
  onRetry,
  onContinue,
  onMenu,
}: ResultModalProps): React.JSX.Element {
  const accuracy = Math.round(accuracyOf(state.stats) * 100);
  const stars = starResult?.stars ?? 0;
  // Failed runs commonly end with a negative score from accumulated penalties.
  // Display the "entry score" as floored-at-zero so it doesn't look like a bug;
  // the underlying scoring math is preserved on the engine side.
  const entryScore = Math.max(0, state.score);
  const penalties = Math.max(0, entryScore - state.score);
  const failVariant = failed ? failVariantFor(state) : null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div className="modal-card result-modal">
        <header
          className={`result-header ${failed ? 'result-header-fail' : 'result-header-success'}`}
        >
          {!failed && stars === 3 && <Confetti />}
          <div className="result-eyebrow">
            {failed ? 'Entry Report' : `Level ${level.id} · Cleared`}
          </div>
          <h2 id="result-title" className="result-title">
            {failed ? failVariant!.title : `${level.name}!`}
          </h2>

          {!failed && (
            <div className="result-stars" aria-label={`${stars} of 3 stars`}>
              {[1, 2, 3].map((n) => (
                <Icon
                  key={n}
                  name="star"
                  size={36}
                  className={`star-icon ${n <= stars ? 'star-icon-earned' : ''}`}
                />
              ))}
            </div>
          )}

          {failed && <p className="result-fail-sub">{failVariant!.body}</p>}

          {!failed && starResult?.perfect && (
            <div className="result-perfect-badge">
              <Icon name="sparkles" size={12} />
              Perfect Level
            </div>
          )}
        </header>

        <div className="result-body">
          <dl className="result-stat-grid">
            <div className="result-stat">
              <dt>{failed ? 'Entry score' : 'Score'}</dt>
              <dd className="numeral">{entryScore.toLocaleString()}</dd>
            </div>
            <div className="result-stat">
              <dt>{failed ? 'Penalties' : 'Accuracy'}</dt>
              <dd className="numeral">
                {failed
                  ? penalties > 0
                    ? `-${penalties.toLocaleString()}`
                    : '0'
                  : `${accuracy}%`}
              </dd>
            </div>
            <div className="result-stat">
              <dt>Best combo</dt>
              <dd className="numeral">
                {state.combo > 0 || state.stats.bestCombo > 0 ? (
                  <Icon name="flame" size={16} style={{ color: 'var(--coral)' }} />
                ) : null}
                {state.stats.bestCombo}
              </dd>
            </div>
            <div className="result-stat">
              <dt>Coins earned</dt>
              <dd className="numeral">
                <Icon name="coin" size={16} className="result-stat-icon-coin" />
                {coinsEarned}
              </dd>
            </div>
          </dl>

          <div className="result-meters">
            <Meter
              light
              label="Crowd confidence"
              value={state.happiness}
              tone="happiness"
              ariaLabel="Final crowd confidence"
            />
            <Meter
              light
              label="Line pressure"
              value={state.pressure}
              tone="pressure"
              warning={state.pressure >= TIER_THRESHOLDS.rush}
              ariaLabel="Final line pressure"
            />
          </div>

          {/*
            Venue Mastery. All four medal slots are always shown on a cleared
            run — earned ones lit, the rest dimmed with their hint in the
            tooltip. That is what makes the medals a goal rather than a
            decoration: the player leaves knowing exactly what is left here, and
            each one is worth a rank point.
          */}
          {!failed && (
            <div className="result-medals" aria-label="Venue mastery">
              <div className="result-medals-eyebrow">
                <span className="result-mastery-venue">{level.venue}</span>
                <span className="result-mastery-count">
                  Mastery <span className="numeral">{masteryMedals.length}</span>/
                  <span className="numeral">{MEDALS_PER_LEVEL}</span>
                </span>
              </div>
              <div className="result-medals-row">
                {MEDAL_ORDER.map((id) => {
                  const meta = MEDAL_META[id];
                  const isNew = newMedals.includes(id);
                  const held = medals.includes(id) || masteryMedals.includes(id);
                  return (
                    <div
                      key={id}
                      className={[
                        'result-medal',
                        held ? '' : 'result-medal-locked',
                        isNew ? 'result-medal-new' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      title={meta.hint}
                    >
                      <Icon name={MEDAL_ICON[id]} size={18} />
                      <span>{meta.label}</span>
                      {isNew && <em className="result-medal-badge">New</em>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {failed ? (
            // Failure flow: Retry is the addictive primary; Menu is secondary.
            <div className="result-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={onRetry}
                autoFocus
              >
                Retry Level {level.id}
              </button>
              <button type="button" className="btn btn-secondary" onClick={onContinue}>
                Back to venues
              </button>
            </div>
          ) : (
            <div className="result-actions result-actions-three">
              <button type="button" className="btn btn-primary" onClick={onContinue} autoFocus>
                {isLastLevel ? 'Finish' : 'Continue'}
                <Icon name="arrow-right" size={14} />
              </button>
              <button type="button" className="btn btn-secondary" onClick={onRetry}>
                Replay
              </button>
              <button type="button" className="btn btn-secondary" onClick={onMenu}>
                Menu
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Pick a title + supportive-but-stakes body that connects the failure
 * to the felt world state instead of generic "you lost" copy.
 */
function failVariantFor(state: GameState): { title: string; body: string } {
  if (state.stats.timeouts > state.stats.wrong) {
    return {
      title: 'Gate Backed Up',
      body:
        'The gate fell behind and the line overwhelmed entry before it could stabilize. Take a breath, tighten your timing, and run it back.',
    };
  }
  if (state.happiness <= 25) {
    return {
      title: 'Crowd Confidence Dropped',
      body:
        'Too many fans walked away unhappy and the line lost its rhythm. Reset the lane, trust your reads, and try again.',
    };
  }
  if (state.stats.wrong >= 3) {
    return {
      title: 'Entry Disrupted',
      body:
        'Misrouted fans piled up at the wrong lane. Sharpen your calls — Scan, VIP, Help, ADA, Fraud — and run it back.',
    };
  }
  return {
    title: 'Line Overwhelmed',
    body:
      'The line outpaced the gate before entry stabilized. Adjust your routing and try again — this run is yours.',
  };
}

/** Lightweight CSS confetti — 16 squares falling at random angles. */
function Confetti(): React.JSX.Element {
  const colors = ['#ff5a5f', '#f7b733', '#3ac9a7', '#4b8df8', '#8a5cf6'];
  return (
    <div className="result-confetti" aria-hidden="true">
      {Array.from({ length: 18 }).map((_, i) => {
        const left = (i * 5.7) % 100;
        const delay = (i % 6) * 0.18;
        const dur = 1.2 + ((i * 53) % 80) / 100;
        const color = colors[i % colors.length];
        return (
          <span
            key={i}
            style={{
              left: `${left}%`,
              animationDelay: `${delay}s`,
              animationDuration: `${dur}s`,
              background: color,
            }}
          />
        );
      })}
    </div>
  );
}
