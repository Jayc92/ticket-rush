import type { SaveData } from '../game/types';
import { LEVELS } from '../data/levels';
import { LevelCard } from './LevelCard';
import { StatChip } from './StatChip';
import { Icon } from './Icon';

interface MainMenuProps {
  save: SaveData;
  onPlayLevel: (levelId: number) => void;
  onPlayTraining: () => void;
  onPlayEndless: () => void;
  onReset: () => void;
}

/** Title screen with venue (level) select. */
export function MainMenu({
  save,
  onPlayLevel,
  onPlayTraining,
  onPlayEndless,
  onReset,
}: MainMenuProps): React.JSX.Element {
  // Stars collected across all levels (max 3 per level, 8 levels = 24).
  const totalStars = Object.values(save.starsByLevel).reduce((a, b) => a + b, 0);

  // "Continue" target: highest level with stars=0 inside the unlocked range, or
  // the highest unlocked level if everything's been at least cleared.
  const continueTarget = pickContinueTarget(save);
  const endlessLocked = !save.campaignComplete;

  return (
    <div className="menu">
      <section className="marquee">
        <div className="marquee-eyebrow" aria-hidden="true">
          <span className="marquee-eyebrow-dot" />
          Live Events · Tonight
        </div>
        <h1 className="marquee-title">
          Ticket <em>Rush</em>
        </h1>
        <p className="marquee-sub">Get every fan to the show.</p>

        <div className="marquee-stats" aria-label="Your progress">
          <StatChip
            label="Best"
            value={save.highScore.toLocaleString()}
            icon="trophy"
            tone="trophy"
          />
          <StatChip label="Coins" value={save.totalCoins} icon="coin" tone="coins" />
          <StatChip label="Stars" value={`${totalStars}/24`} icon="star" tone="star" />
        </div>
      </section>

      {continueTarget && (
        <button
          type="button"
          className="continue-cta"
          onClick={() => onPlayLevel(continueTarget.id)}
        >
          <div className="continue-cta-info">
            <div className="continue-cta-label">Continue · Level {continueTarget.id}</div>
            <div className="continue-cta-title">{continueTarget.name}</div>
          </div>
          <div className="continue-cta-arrow" aria-hidden="true">
            <Icon name="play" size={18} />
          </div>
        </button>
      )}

      <div className="mode-strip" aria-label="Practice and endless modes">
        <button
          type="button"
          className="mode-chip mode-chip-training"
          onClick={onPlayTraining}
        >
          <div className="mode-chip-eyebrow">
            <Icon name="graduation" size={12} /> Training Shift
          </div>
          <div className="mode-chip-title">
            {save.trainingComplete ? 'Sharpen up' : 'Learn the lanes'}
          </div>
          <div className="mode-chip-sub">
            Forgiving practice. Replayable anytime.
          </div>
        </button>
        <button
          type="button"
          className="mode-chip mode-chip-endless"
          onClick={onPlayEndless}
          disabled={endlessLocked}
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

      <ul className="venue-list" aria-label="Choose a venue">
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
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            if (window.confirm('Reset all progress, upgrades, and high score?')) onReset();
          }}
        >
          Reset progress
        </button>
        <p className="menu-disclaimer">
          A fan-friendly game about live event entry. Independent project — not affiliated with
          any ticketing company.
        </p>
      </footer>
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
