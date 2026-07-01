import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActionOutcome,
  CorrectAction,
  FanScenario,
  GameState,
  SaveData,
  StarResult,
} from '../game/types';
import {
  advanceFan,
  buildFanQueue,
  createLevelState,
  resolveAction,
  resolveTimeout,
  tick,
} from '../game/gameEngine';
import { coinsForLevel, QUIZ_REWARD_POINTS, starsForLevel } from '../game/scoring';
import { tierFor, type PressureTier } from '../game/pressure';
import { computeMedals, updateLevelRecord } from '../game/medals';
import type { MedalId } from '../game/types';
import {
  isWaveTier,
  tickWave,
  RUSH_WAVE_BONUS_COINS,
  RUSH_WAVE_BONUS_POINTS,
  RUSH_WAVE_LENGTH,
  type RushWave,
} from '../game/rushWave';
import { getLevel, LEVELS } from '../data/levels';
import { FAN_SCENARIOS } from '../data/fanTypes';
import { QUIZ_FACTS } from '../data/quizFacts';
import { UPGRADES } from '../data/quizFacts';
import { HOTKEY_TO_ACTION, ACTION_ORDER } from '../data/actionMeta';
import { HUD } from './HUD';
import { FanCard } from './FanCard';
import { LaneButton } from './LaneButton';
import { ResultModal } from './ResultModal';
import { TutorialOverlay } from './TutorialOverlay';
import { QuizCard } from './QuizCard';
import { VenueScene } from './VenueScene';
import { RushBanner } from './RushBanner';
import { UpgradePanel } from './UpgradePanel';
import { Icon } from './Icon';
import { effectiveSecondsPerFan } from '../game/difficulty';

interface GameShellProps {
  levelId: number;
  save: SaveData;
  onSaveChange: (next: SaveData) => void;
  onExit: () => void;
  onNextLevel: (nextLevelId: number) => void;
}

const TICK_MS = 100;
/** Pause between fans so feedback animation can land. */
const FEEDBACK_MS = 650;
const FEEDBACK_WRONG_MS = 1400;

type FlowStep = 'intro' | 'playing' | 'result' | 'quiz' | 'upgrades';

interface FeedbackInfo {
  outcome: ActionOutcome;
  pointsDelta: number;
  fastBonus: boolean;
  comboMilestone: boolean;
  explanation?: string;
}

/** Orchestrates one level run: intro → play loop → result → quiz → upgrades. */
export function GameShell({
  levelId,
  save,
  onSaveChange,
  onExit,
  onNextLevel,
}: GameShellProps): React.JSX.Element {
  const level = useMemo(() => getLevel(levelId), [levelId]);
  const [queue, setQueue] = useState<FanScenario[]>(() => buildFanQueue(level, FAN_SCENARIOS));
  const [state, setState] = useState<GameState>(() =>
    createLevelState(level, save.upgrades, queue[0], 0),
  );
  const [flow, setFlow] = useState<FlowStep>('intro');
  const [feedback, setFeedback] = useState<FeedbackInfo | null>(null);
  const [starResult, setStarResult] = useState<StarResult | null>(null);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [wave, setWave] = useState<RushWave | null>(null);
  /** Transient banner: 'cleared' or 'broken' when a wave resolves. */
  const [waveOutcome, setWaveOutcome] = useState<'cleared' | 'broken' | null>(null);
  /** Medals earned this run (populated in finishLevel). */
  const [medalsEarned, setMedalsEarned] = useState<MedalId[]>([]);
  const [newlyEarned, setNewlyEarned] = useState<MedalId[]>([]);
  const [waveBonus, setWaveBonus] = useState<{ points: number; coins: number } | null>(null);

  // Refs so the interval/timeout callbacks always see current values.
  const stateRef = useRef(state);
  stateRef.current = state;
  const lockedRef = useRef(false);

  const quiz = useMemo(() => {
    if (!level.quizAfter) return null;
    // Stable pick per level: levels 2,4,6,8 → quiz 0,1,2,3 (wraps if more added).
    const quizIndex = (Math.ceil(level.id / 2) - 1) % QUIZ_FACTS.length;
    return QUIZ_FACTS[quizIndex];
  }, [level]);

  // Note: level changes remount this component (key={levelId} in App),
  // so this is only needed for the explicit "Replay / Try again" button.
  const restartLevel = useCallback(() => {
    const freshQueue = buildFanQueue(level, FAN_SCENARIOS);
    setQueue(freshQueue);
    setState(createLevelState(level, save.upgrades, freshQueue[0], 0));
    setFeedback(null);
    setStarResult(null);
    setCoinsEarned(0);
    setQuizDone(false);
    setWave(null);
    setWaveOutcome(null);
    setMedalsEarned([]);
    setNewlyEarned([]);
    setWaveBonus(null);
    lockedRef.current = false;
    setFlow('intro');
  }, [level, save.upgrades]);

  const finishLevel = useCallback(
    (finalState: GameState) => {
      const failed = finalState.phase === 'levelFailed';
      let earned = 0;
      if (!failed) {
        const result = starsForLevel(finalState);
        earned = coinsForLevel(finalState.score, result.accuracy) + (result.perfect ? 5 : 0);
        setStarResult(result);
        setCoinsEarned(earned);

        // Compute medals + roll them into the per-level record.
        const medals = computeMedals(finalState, level);
        const { record, newlyEarned: freshMedals } = updateLevelRecord(
          save.recordsByLevel[level.id],
          {
            score: finalState.score,
            stars: result.stars,
            bestCombo: finalState.stats.bestCombo,
            pressure: finalState.pressure,
            perfect: result.perfect,
            medals,
          },
        );
        setMedalsEarned(medals);
        setNewlyEarned(freshMedals);

        const isFinale = level.id >= LEVELS.length;
        const nextSave: SaveData = {
          ...save,
          highScore: Math.max(save.highScore, finalState.score),
          totalCoins: save.totalCoins + earned,
          unlockedLevel: Math.max(save.unlockedLevel, Math.min(level.id + 1, LEVELS.length)),
          starsByLevel: {
            ...save.starsByLevel,
            [level.id]: Math.max(save.starsByLevel[level.id] ?? 0, result.stars),
          },
          bestScoreByLevel: {
            ...save.bestScoreByLevel,
            [level.id]: Math.max(save.bestScoreByLevel[level.id] ?? 0, finalState.score),
          },
          recordsByLevel: {
            ...save.recordsByLevel,
            [level.id]: record,
          },
          campaignComplete: save.campaignComplete || isFinale,
        };
        onSaveChange(nextSave);
      } else {
        setStarResult(null);
        setCoinsEarned(0);
        setMedalsEarned([]);
        setNewlyEarned([]);
        // Failed runs commonly end with a negative score; never let a
        // penalty overwrite the persisted high score.
        onSaveChange({
          ...save,
          highScore: Math.max(save.highScore, Math.max(0, finalState.score)),
        });
      }
      setFlow('result');
    },
    [level, onSaveChange, save],
  );

  /** Shared post-resolution flow: show feedback, then advance after a beat. */
  const applyResolution = useCallback(
    (resolved: { state: GameState; outcome: ActionOutcome } & Partial<FeedbackInfo>) => {
      lockedRef.current = true;

      // Tick the rush wave if one is active. Cleared → bonus points/coins.
      let resolvedState = resolved.state;
      if (wave) {
        const t = tickWave(wave, resolved.outcome);
        setWave(t.next);
        if (t.outcome === 'cleared') {
          resolvedState = { ...resolvedState, score: resolvedState.score + RUSH_WAVE_BONUS_POINTS };
          setWaveOutcome('cleared');
          setWaveBonus({ points: RUSH_WAVE_BONUS_POINTS, coins: RUSH_WAVE_BONUS_COINS });
        } else if (t.outcome === 'broken') {
          setWaveOutcome('broken');
        }
      }

      setState(resolvedState);
      setFeedback({
        outcome: resolved.outcome,
        pointsDelta: resolved.pointsDelta ?? 0,
        fastBonus: resolved.fastBonus ?? false,
        comboMilestone: resolved.comboMilestone ?? false,
        explanation: resolved.explanation,
      });
      const wait =
        resolved.outcome === 'correct' ? FEEDBACK_MS : FEEDBACK_WRONG_MS;
      window.setTimeout(() => {
        setFeedback(null);
        const advanced = advanceFan(resolvedState, level, save.upgrades, queue);
        setState(advanced);
        lockedRef.current = false;
        if (advanced.phase === 'levelComplete' || advanced.phase === 'levelFailed') {
          finishLevel(advanced);
        }
      }, wait);
    },
    [finishLevel, level, queue, save.upgrades, wave],
  );

  const handleAction = useCallback(
    (action: CorrectAction) => {
      if (flow !== 'playing' || lockedRef.current) return;
      if (!level.enabledActions.includes(action)) return;
      const resolved = resolveAction(stateRef.current, level, save.upgrades, action);
      applyResolution(resolved);
    },
    [applyResolution, flow, level, save.upgrades],
  );

  // Game clock: counts down the current fan's timer.
  useEffect(() => {
    if (flow !== 'playing') return;
    const interval = window.setInterval(() => {
      if (lockedRef.current) return;
      const { state: ticked, timedOut } = tick(
        stateRef.current,
        level,
        save.upgrades,
        TICK_MS / 1000,
      );
      if (timedOut) {
        applyResolution(resolveTimeout(ticked, level, save.upgrades));
      } else {
        setState(ticked);
      }
    }, TICK_MS);
    return () => window.clearInterval(interval);
  }, [applyResolution, flow, level, save.upgrades]);

  // Keyboard shortcuts 1-5.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const action = HOTKEY_TO_ACTION[event.key];
      if (action) handleAction(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAction]);

  const handleQuizDone = useCallback(
    (correct: boolean) => {
      setQuizDone(true);
      if (correct && quiz) {
        setState((prev) => ({ ...prev, score: prev.score + QUIZ_REWARD_POINTS }));
        onSaveChange({
          ...save,
          totalCoins: save.totalCoins + quiz.rewardCoins,
          highScore: Math.max(save.highScore, stateRef.current.score + QUIZ_REWARD_POINTS),
        });
      }
      setFlow('upgrades');
    },
    [onSaveChange, quiz, save],
  );

  const handleBuyUpgrade = useCallback(
    (upgradeId: keyof SaveData['upgrades']) => {
      const def = UPGRADES.find((u) => u.id === upgradeId);
      if (!def) return;
      const owned = save.upgrades[upgradeId];
      if (owned >= def.maxLevel) return;
      const cost = def.costs[owned];
      if (cost > save.totalCoins) return;
      onSaveChange({
        ...save,
        totalCoins: save.totalCoins - cost,
        upgrades: { ...save.upgrades, [upgradeId]: owned + 1 },
      });
    },
    [onSaveChange, save],
  );

  const handleResultContinue = useCallback(() => {
    if (state.phase === 'levelFailed') {
      onExit();
      return;
    }
    if (quiz && !quizDone) {
      setFlow('quiz');
    } else {
      setFlow('upgrades');
    }
  }, [onExit, quiz, quizDone, state.phase]);

  const handleUpgradesClose = useCallback(() => {
    if (level.id >= LEVELS.length) {
      onExit();
    } else {
      onNextLevel(level.id + 1);
    }
  }, [level.id, onExit, onNextLevel]);

  const totalTime = effectiveSecondsPerFan(level, save.upgrades);
  const timeFraction = Math.max(0, Math.min(1, state.fanTimer / totalTime));

  // Shared tier helper — every consumer (HUD, VenueScene, RushBanner, modal)
  // reads from the same source of truth.
  // While we're still on the playing flow we clamp the display tier to
  // 'critical' so the player always gets at least one beat of the critical
  // state before the failure modal takes over.
  const rawTier = tierFor(state.pressure);
  const displayTier: PressureTier =
    rawTier === 'failed' && flow === 'playing' ? 'critical' : rawTier;

  // Arm a Rush Wave when the player crosses upward into rush/critical.
  const prevTierRef = useRef<PressureTier>('calm');
  useEffect(() => {
    const prev = prevTierRef.current;
    prevTierRef.current = displayTier;
    if (flow !== 'playing') return;
    const climbed =
      isWaveTier(displayTier) && !isWaveTier(prev);
    if (climbed && !wave) {
      setWave({ fansLeft: RUSH_WAVE_LENGTH, mistakes: 0 });
    }
  }, [displayTier, flow, wave]);

  // Pay out the coin half of the wave-cleared bonus (score half was
  // applied inline). Clears the transient banner/bonus after ~1.6s.
  useEffect(() => {
    if (!waveBonus) return;
    onSaveChange({ ...save, totalCoins: save.totalCoins + waveBonus.coins });
    const t = window.setTimeout(() => {
      setWaveBonus(null);
      setWaveOutcome(null);
    }, 1600);
    return () => window.clearTimeout(t);
    // We deliberately only depend on waveBonus so this pays out once per
    // cleared wave.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waveBonus]);

  // Clear the 'broken' banner after a short window too.
  useEffect(() => {
    if (waveOutcome !== 'broken') return;
    const t = window.setTimeout(() => setWaveOutcome(null), 1400);
    return () => window.clearTimeout(t);
  }, [waveOutcome]);

  return (
    <div className="game-shell" data-pressure={displayTier}>
      <HUD state={state} level={level} onExit={onExit} tier={displayTier} />

      <main className="game-stage">
        <VenueScene state={state} level={level} tier={displayTier} feedback={feedback?.outcome ?? null} />
        <RushBanner tier={displayTier} />

        {wave && (
          <div className="rush-wave-chip" aria-live="polite">
            <Icon name="flame" size={12} />
            <span>
              Rush · <span className="numeral">{wave.fansLeft}</span> to clear
            </span>
          </div>
        )}
        {waveOutcome === 'cleared' && (
          <div className="rush-wave-toast rush-wave-toast-cleared" role="status">
            <Icon name="check" size={14} />
            Rush cleared! +{RUSH_WAVE_BONUS_POINTS} pts · +{RUSH_WAVE_BONUS_COINS}{' '}
            <Icon name="coin" size={12} />
          </div>
        )}
        {waveOutcome === 'broken' && (
          <div className="rush-wave-toast rush-wave-toast-broken" role="status">
            <Icon name="warning" size={14} />
            Wave broken
          </div>
        )}
        {state.currentFan ? (
          <>
            <FanCard
              fan={state.currentFan}
              timeFraction={timeFraction}
              feedback={feedback?.outcome ?? null}
            />
            {feedback && (
              <div className="feedback-layer" aria-live="polite">
                {feedback.outcome === 'correct' && (
                  <>
                    <div className="feedback-points feedback-good">
                      +{feedback.pointsDelta}
                      {feedback.fastBonus && (
                        <span className="feedback-fast">
                          <Icon name="bolt" size={11} /> Fast
                        </span>
                      )}
                    </div>
                    <div className="feedback-cleared">Cleared</div>
                  </>
                )}
                {feedback.comboMilestone && (
                  <div className="feedback-combo">
                    <Icon name="flame" size={14} />
                    Combo ×{Math.floor(state.combo / 5) + 1}
                  </div>
                )}
                {feedback.outcome === 'shielded' && (
                  <div className="feedback-explain">
                    <Icon name="shield" size={16} className="feedback-explain-icon" />
                    <span>
                      <strong>Staff training saved you.</strong> {feedback.explanation}
                    </span>
                  </div>
                )}
                {feedback.outcome === 'wrong' && (
                  <div className="feedback-explain">
                    <Icon name="arrow-right" size={16} className="feedback-explain-icon" />
                    <span>
                      <strong>Reroute needed.</strong> {feedback.explanation}
                    </span>
                  </div>
                )}
                {feedback.outcome === 'timeout' && (
                  <div className="feedback-explain">
                    <Icon name="clock" size={16} className="feedback-explain-icon" />
                    <span>
                      <strong>Gate backed up.</strong> {feedback.explanation}
                    </span>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="stage-empty" aria-hidden="true" />
        )}
      </main>

      <nav className="lane-bar" aria-label="Routing lanes">
        {ACTION_ORDER.map((action) => (
          <LaneButton
            key={action}
            action={action}
            enabled={flow === 'playing' && level.enabledActions.includes(action)}
            onChoose={handleAction}
          />
        ))}
      </nav>

      {flow === 'intro' && <TutorialOverlay level={level} onStart={() => setFlow('playing')} />}

      {flow === 'result' && (
        <ResultModal
          state={state}
          level={level}
          starResult={starResult}
          coinsEarned={coinsEarned}
          medals={medalsEarned}
          newMedals={newlyEarned}
          failed={state.phase === 'levelFailed'}
          isLastLevel={level.id >= LEVELS.length}
          onRetry={restartLevel}
          onContinue={handleResultContinue}
          onMenu={onExit}
        />
      )}

      {flow === 'quiz' && quiz && <QuizCard quiz={quiz} onDone={handleQuizDone} />}

      {flow === 'upgrades' && (
        <UpgradePanel
          coins={save.totalCoins}
          upgrades={save.upgrades}
          onBuy={handleBuyUpgrade}
          onClose={handleUpgradesClose}
        />
      )}
    </div>
  );
}
