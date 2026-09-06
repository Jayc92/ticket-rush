import { useCallback, useState } from 'react';
import type { SaveData } from '../game/types';
import { LEVELS } from '../data/levels';
import { operatorRank } from '../game/rank';
import { MEDALS_PER_LEVEL } from '../game/medals';
import { LevelCard } from './LevelCard';
import { StatChip } from './StatChip';
import { Icon } from './Icon';
import { Tour, type TourStep } from './Tour';

interface MainMenuProps {
  save: SaveData;
  onSaveChange: (save: SaveData) => void;
  onPlayLevel: (levelId: number) => void;
  onPlayTraining: () => void;
  onPlayEndless: () => void;
  onReset: () => void;
}

/**
 * The home-screen tour. Five steps, one sentence each, each pointing at a real
 * element on this screen. It teaches only what a first-timer needs to choose
 * where to tap — how to *play* is taught by the HUD tour, on the board itself.
 */
const HOME_TOUR: TourStep[] = [
  {
    title: 'Operator Rank',
    body: 'Your rank climbs as you collect stars and medals across the campaign.',
    icon: 'crown',
    focus: '[data-tour="rank"]',
  },
  {
    title: 'Your records',
    body: 'Best score, coins earned, and stars collected all live up here.',
    icon: 'trophy',
    focus: '[data-tour="stats"]',
  },
  {
    title: 'Training Shift',
    body: 'Start here — it walks you through one lane at a time with no pressure.',
    icon: 'graduation',
    focus: '[data-tour="training"]',
  },
  {
    title: 'Campaign',
    body: 'Work the venues in order; each one is faster and trickier than the last.',
    icon: 'stadium',
    focus: '[data-tour="venues"]',
  },
  {
    title: 'Endless Shift',
    body: 'Clear all eight venues to unlock an endless run that never stops speeding up.',
    icon: 'infinity',
    focus: '[data-tour="endless"]',
  },
];

/** Title screen with venue (level) select. */
export function MainMenu({
  save,
  onSaveChange,
  onPlayLevel,
  onPlayTraining,
  onPlayEndless,
  onReset,
}: MainMenuProps): React.JSX.Element {
  // Stars collected across all levels (max 3 per level, 8 levels = 24).
  const totalStars = Object.values(save.starsByLevel).reduce((a, b) => a + b, 0);
  const rank = operatorRank(save);
  const maxMedals = LEVELS.length * MEDALS_PER_LEVEL;

  // The tour auto-runs once for a genuinely new save, and can be replayed from
  // the footer at any time. `replayTour` is separate from the save flag so a
  // replay never has to un-set and re-set persisted state.
  const [replayTour, setReplayTour] = useState(false);
  const showTour = replayTour || !save.onboarding.homeTourDone;

  const finishTour = useCallback(() => {
    setReplayTour(false);
    if (!save.onboarding.homeTourDone) {
      onSaveChange({
        ...save,
        onboarding: { ...save.onboarding, homeTourDone: true },
      });
    }
  }, [onSaveChange, save]);

  // "Continue" target: highest level with stars=0 inside the unlocked range, or
  // the highest unlocked level if everything's been at least cleared.
  const continueTarget = pickContinueTarget(save);
  const endlessLocked = !save.campaignComplete;

  // First-time player: never trained AND never earned a star. The hero CTA
  // funnels them into Training Shift instead of dropping them cold into a
  // campaign level, and it never says "Continue" to someone who hasn't started.
  const isNewPlayer = !save.trainingComplete && totalStars === 0;
  // "Continue" only makes sense once the player has actually cleared something;
  // before that the campaign CTA reads "Start".
  const campaignVerb = totalStars > 0 ? 'Continue' : 'Start';

  return (
    <div className="menu">
      <section className="marquee">
        <div className="marquee-eyebrow" data-tour="rank">
          <span className="marquee-eyebrow-dot" aria-hidden="true" />
          Operator Rank · {rank.title}
        </div>
        <h1 className="marquee-title">
          Ticket <em>Rush</em>
        </h1>
        <p className="marquee-sub">Get every fan to the show.</p>

        <div className="marquee-stats" aria-label="Your progress" data-tour="stats">
          <StatChip
            label="Best"
            value={save.highScore.toLocaleString()}
            icon="trophy"
            tone="trophy"
          />
          <StatChip label="Coins" value={save.totalCoins} icon="coin" tone="coins" />
          <StatChip label="Stars" value={`${totalStars}/24`} icon="star" tone="star" />
          <StatChip
            label="Medals"
            value={`${rank.medals}/${maxMedals}`}
            icon="shield"
            tone="medal"
          />
        </div>

        {/* Rank is stars + medals, so both chips above have a visible purpose. */}
        <p className="marquee-rank">
          <span className="numeral">{rank.points}</span> rank {rank.points === 1 ? 'point' : 'points'}
          {rank.nextAt !== null && (
            <>
              {' · '}
              <span className="numeral">{rank.nextAt - rank.points}</span> to next rank
            </>
          )}
        </p>
      </section>

      {isNewPlayer ? (
        // New player → the hero CTA is Training, so nobody skips the tutorial.
        <button
          type="button"
          className="continue-cta"
          onClick={onPlayTraining}
        >
          <div className="continue-cta-info">
            <div className="continue-cta-label">Start here · Training Shift</div>
            <div className="continue-cta-title">Learn the lanes</div>
          </div>
          <div className="continue-cta-arrow" aria-hidden="true">
            <Icon name="play" size={18} />
          </div>
        </button>
      ) : (
        continueTarget && (
          <button
            type="button"
            className="continue-cta"
            onClick={() => onPlayLevel(continueTarget.id)}
          >
            <div className="continue-cta-info">
              <div className="continue-cta-label">
                {campaignVerb} · Level {continueTarget.id}
              </div>
              <div className="continue-cta-title">{continueTarget.name}</div>
            </div>
            <div className="continue-cta-arrow" aria-hidden="true">
              <Icon name="play" size={18} />
            </div>
          </button>
        )
      )}

      <div className="mode-strip" aria-label="Practice and endless modes">
        <button
          type="button"
          className="mode-chip mode-chip-training"
          onClick={onPlayTraining}
          data-tour="training"
        >
          <div className="mode-chip-eyebrow">
            <Icon name="graduation" size={12} /> Training Shift
          </div>
          <div className="mode-chip-title">
            {save.trainingComplete ? 'Sharpen up' : 'Practice lanes'}
          </div>
          <div className="mode-chip-sub">
            {isNewPlayer
              ? 'Or jump straight to Level 1 below.'
              : 'Forgiving practice. Replayable anytime.'}
          </div>
        </button>
        <button
          type="button"
          className="mode-chip mode-chip-endless"
          onClick={onPlayEndless}
          disabled={endlessLocked}
          data-tour="endless"
        >
          <div className="mode-chip-eyebrow">
            {endlessLocked ? (
              <>
                <Icon name="lock" size={12} /> Endless
              </>
            ) : (
              <>
                <Icon name="stadium" size={12} /> Endless Shift
              </>
            )}
          </div>
          <div className="mode-chip-title">
            {endlessLocked ? 'Locked' : 'Chase your best'}
          </div>
          <div className="mode-chip-sub">
            {endlessLocked
              ? 'Clear the campaign to unlock.'
              : save.endless.bestScore > 0
                ? `Best · ${save.endless.bestScore.toLocaleString()} · ${save.endless.bestFans} fans`
                : 'Run until the gate breaks.'}
          </div>
        </button>
      </div>

      <div className="menu-section-title">Tonight's lineup</div>

      <ul className="venue-list" aria-label="Choose a venue" data-tour="venues">
        {LEVELS.map((level) => {
          const locked = level.id > save.unlockedLevel;
          const stars = save.starsByLevel[level.id] ?? 0;
          const bestScore = save.bestScoreByLevel[level.id];
          const medals = save.recordsByLevel[level.id]?.medals ?? [];
          return (
            <li key={level.id}>
              <LevelCard
                level={level}
                stars={stars}
                bestScore={bestScore}
                medals={medals}
                locked={locked}
                onPlay={() => onPlayLevel(level.id)}
              />
            </li>
          );
        })}
      </ul>

      <footer className="menu-footer">
        <div className="menu-footer-actions">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setReplayTour(true)}
          >
            <Icon name="help" size={13} /> How to play
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              if (window.confirm('Reset all progress, upgrades, and high score?')) onReset();
            }}
          >
            Reset progress
          </button>
        </div>
        <p className="menu-disclaimer">
          A fan-friendly game about live event entry. Independent project — not affiliated with
          any ticketing company.
        </p>
      </footer>

      {showTour && <Tour steps={HOME_TOUR} label="Home screen tour" onDone={finishTour} />}
    </div>
  );
}

/** Pick the level to feature in the Continue CTA. */
function pickContinueTarget(save: SaveData) {
  // Prefer the first unlocked level the player hasn't 3-starred yet.
  for (const level of LEVELS) {
    if (level.id > save.unlockedLevel) break;
    const stars = save.starsByLevel[level.id] ?? 0;
    if (stars < 3) return level;
  }
  // All current unlocks 3-starred → fall back to the highest unlocked.
  const fallbackId = Math.min(save.unlockedLevel, LEVELS.length);
  return LEVELS.find((l) => l.id === fallbackId);
}
