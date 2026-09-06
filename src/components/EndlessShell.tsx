import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActionOutcome,
  CorrectAction,
  EndlessRecord,
  FanScenario,
  SaveData,
} from '../game/types';
import { FAN_SCENARIOS } from '../data/fanTypes';
import { HOTKEY_TO_ACTION, ACTION_ORDER } from '../data/actionMeta';
import { tierFor, type PressureTier } from '../game/pressure';
import { comboMultiplier, POINTS_FAST_BONUS } from '../game/scoring';
import { waveFor, fansUntilNextWave } from '../game/endless';
import * as sound from '../game/sound';
import { Icon } from './Icon';
import { HUD } from './HUD';
import { FanCard } from './FanCard';
import { LaneButton } from './LaneButton';
import { VenueScene } from './VenueScene';
import { RushBanner } from './RushBanner';

interface EndlessShellProps {
  save: SaveData;
  onSaveChange: (next: SaveData) => void;
  onExit: () => void;
}

const TICK_MS = 100;
const FEEDBACK_MS = 550;
const FEEDBACK_WRONG_MS = 1200;

interface EndlessState {
  score: number;
  combo: number;
  bestCombo: number;
  fansProcessed: number;
  pressure: number;
  confidence: number;
  fan: FanScenario;
  fanTimer: number;
  queueIndex: number;
  phase: 'playing' | 'over';
}

/** Deterministic shuffle so each run is different but stable within a run. */
function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Endless Shift — unlocked after clearing Level 8. Scenario pool is the
 * full FAN_SCENARIOS set. Timer/pressure ramp every 10 fans. Fails when
 * pressure hits 100 or crowd confidence hits 0.
 */
export function EndlessShell({
  save,
  onSaveChange,
  onExit,
}: EndlessShellProps): React.JSX.Element {
  const queue = useMemo(() => shuffle(FAN_SCENARIOS), []);

  const initialWave = waveFor(0);
  const [state, setState] = useState<EndlessState>(() => ({
    score: 0,
    combo: 0,
    bestCombo: 0,
    fansProcessed: 0,
    pressure: 0,
    confidence: 80,
    fan: queue[0],
    fanTimer: initialWave.secondsPerFan,
    queueIndex: 0,
    phase: 'playing',
  }));
  const [feedback, setFeedback] = useState<{
    outcome: ActionOutcome;
    explanation?: string;
    pointsDelta?: number;
    fastBonus?: boolean;
  } | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const lockedRef = useRef(false);

  // Keep the audio layer in sync with the saved sound setting.
  useEffect(() => {
    sound.setSoundEnabled(save.settings.sound);
  }, [save.settings.sound]);

  /** Current wave — source of truth for HUD/goal display. */
  const wave = useMemo(() => waveFor(state.fansProcessed), [state.fansProcessed]);
  const untilNextWave = fansUntilNextWave(state.fansProcessed);

  const settleAndAdvance = useCallback(
    (
      base: EndlessState,
      partial: Partial<EndlessState>,
      outcome: ActionOutcome,
      opts: {
        pointsDelta?: number;
        fastBonus?: boolean;
        explanation?: string;
      },
    ) => {
      lockedRef.current = true;
      const merged: EndlessState = { ...base, ...partial };
      // Audio cues, gated internally by the mute flag.
      if (outcome === 'correct') {
        sound.playCorrect(merged.combo);
        if (opts.fastBonus) sound.playFast();
        if (merged.combo > 0 && merged.combo % 5 === 0) {
          sound.playComboMilestone(comboMultiplier(merged.combo));
        }
      } else if (outcome === 'wrong') {
        sound.playWrong();
      } else if (outcome === 'timeout') {
        sound.playTimeout();
      }
      setState(merged);
      setFeedback({
        outcome,
        pointsDelta: opts.pointsDelta,
        fastBonus: opts.fastBonus,
        explanation: opts.explanation,
      });
      const wait = outcome === 'correct' ? FEEDBACK_MS : FEEDBACK_WRONG_MS;
      window.setTimeout(() => {
        setFeedback(null);
        // Advance fan or end the run.
        setState((prev) => {
          if (prev.pressure >= 100 || prev.confidence <= 0) {
            return { ...prev, phase: 'over' };
          }
          const nextIndex = (prev.queueIndex + 1) % queue.length;
          const nextWave = waveFor(prev.fansProcessed);
          return {
            ...prev,
            queueIndex: nextIndex,
            fan: queue[nextIndex],
            fanTimer: nextWave.secondsPerFan,
          };
        });
        lockedRef.current = false;
      }, wait);
    },
    [queue],
  );

  const handleAction = useCallback(
    (action: CorrectAction) => {
      const cur = stateRef.current;
      if (cur.phase !== 'playing' || lockedRef.current) return;
      const correct = action === cur.fan.correctAction;
      const currentWave = waveFor(cur.fansProcessed);

      if (correct) {
        const fast = cur.fanTimer / currentWave.secondsPerFan >= 0.6;
        const basePoints = 100 + (fast ? POINTS_FAST_BONUS : 0);
        const points = Math.round(basePoints * comboMultiplier(cur.combo));
        const combo = cur.combo + 1;
        settleAndAdvance(
          cur,
          {
            score: cur.score + points,
            combo,
            bestCombo: Math.max(cur.bestCombo, combo),
            fansProcessed: cur.fansProcessed + 1,
            pressure: Math.max(0, cur.pressure - 2),
            confidence: Math.min(100, cur.confidence + 2),
          },
          'correct',
          { pointsDelta: points, fastBonus: fast },
        );
      } else {
        settleAndAdvance(
          cur,
          {
            score: cur.score - 50,
            combo: 0,
            fansProcessed: cur.fansProcessed + 1,
            pressure: Math.min(100, cur.pressure + currentWave.pressurePerMiss),
            confidence: Math.max(0, cur.confidence - 10),
          },
          'wrong',
          { pointsDelta: -50, explanation: cur.fan.explanation },
        );
      }
    },
    [settleAndAdvance],
  );

  // Game clock — timer countdown + passive pressure + timeout resolution.
  useEffect(() => {
    if (state.phase !== 'playing') return;
    const iv = window.setInterval(() => {
      if (lockedRef.current) return;
      setState((prev) => {
        if (prev.phase !== 'playing') return prev;
        const w = waveFor(prev.fansProcessed);
        const dt = TICK_MS / 1000;
        const newTimer = prev.fanTimer - dt;
        const newPressure = Math.min(100, prev.pressure + w.passivePressurePerSec * dt);
        if (newTimer <= 0) {
          // Trigger timeout via settleAndAdvance for consistency.
          window.setTimeout(() => {
            const before = stateRef.current;
            if (before.phase !== 'playing' || lockedRef.current) return;
            settleAndAdvance(
              before,
              {
                score: before.score - 75,
                combo: 0,
                fansProcessed: before.fansProcessed + 1,
                pressure: Math.min(100, before.pressure + w.pressurePerMiss * 1.25),
                confidence: Math.max(0, before.confidence - 14),
              },
              'timeout',
              { pointsDelta: -75, explanation: before.fan.explanation },
            );
          }, 0);
          return { ...prev, fanTimer: 0, pressure: newPressure };
        }
        return { ...prev, fanTimer: newTimer, pressure: newPressure };
      });
    }, TICK_MS);
    return () => window.clearInterval(iv);
  }, [settleAndAdvance, state.phase]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const action = HOTKEY_TO_ACTION[event.key];
      if (action) handleAction(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAction]);

  // Persist personal best when the run ends.
  useEffect(() => {
    if (state.phase !== 'over') return;
    const next: EndlessRecord = {
      bestScore: Math.max(save.endless.bestScore, Math.max(0, state.score)),
      bestFans: Math.max(save.endless.bestFans, state.fansProcessed),
      bestCombo: Math.max(save.endless.bestCombo, state.bestCombo),
    };
    onSaveChange({ ...save, endless: next });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase]);

  const restart = useCallback(() => {
    setState({
      score: 0,
      combo: 0,
      bestCombo: 0,
      fansProcessed: 0,
      pressure: 0,
      confidence: 80,
      fan: queue[0],
      fanTimer: waveFor(0).secondsPerFan,
      // fresh run
      queueIndex: 0,
      phase: 'playing',
    });
    setFeedback(null);
    lockedRef.current = false;
  }, [queue]);

  const displayTier: PressureTier = tierFor(state.pressure);
  const timeFraction = Math.max(0, Math.min(1, state.fanTimer / wave.secondsPerFan));

  // Adapt state to HUD's expected GameState shape (endless doesn't use the
  // engine, so we synthesize a HUD-compatible view).
  // HUD never shows a negative score — floor at 0 for display.
  const displayScore = Math.max(0, state.score);
  const hudState = {
    phase: 'playing' as const,
    levelId: 0,
    score: displayScore,
    combo: state.combo,
    coins: 0,
    happiness: state.confidence,
    pressure: state.pressure,
    fansProcessed: state.fansProcessed,
    currentFan: state.fan,
    fanTimer: state.fanTimer,
    stats: {
      correct: 0,
      wrong: 0,
      timeouts: 0,
      bestCombo: state.bestCombo,
      fastBonusCount: 0,
    },
    mistakeShieldAvailable: false,
  };
  const endlessLevel = {
    id: 0,
    name: 'Endless Shift',
    venue: 'Endless Shift',
    venueEmoji: '',
    tagline: '',
    fansToProcess: state.fansProcessed + 1, // never fills, HUD shows N/(N+1)
    secondsPerFan: wave.secondsPerFan,
    pressurePerMiss: wave.pressurePerMiss,
    passivePressurePerSecond: wave.passivePressurePerSec,
    enabledActions: ACTION_ORDER,
    allowedIssues: [],
    introText: '',
  } as unknown as import('../game/types').LevelDefinition;

  return (
    <div className="game-shell" data-pressure={displayTier}>
      <HUD
        state={hudState}
        level={endlessLevel}
        onExit={onExit}
        tier={displayTier}
        badgeOverride={{ icon: 'infinity', variant: 'endless' }}
        venueNameOverride="Endless Shift"
        levelLabelOverride={
          <>
            Endless · <span className="numeral">{state.fansProcessed}</span>{' '}
            {state.fansProcessed === 1 ? 'fan' : 'fans'} · Wave{' '}
            <span className="numeral">{wave.number}</span>
          </>
        }
      />

      {/* Compact chase-goal chip: personal-best or countdown to next wave. */}
      <div className="endless-goal" aria-live="polite">
        {save.endless.bestFans > 0 && (
          <span className="endless-goal-chunk">
            <Icon name="trophy" size={11} />
            Best <span className="numeral">{save.endless.bestFans}</span>
          </span>
        )}
        <span className="endless-goal-chunk endless-goal-chunk-primary">
          <Icon name="infinity" size={11} />
          Next wave in <span className="numeral">{untilNextWave}</span>
        </span>
      </div>

      <main className="game-stage">
        <VenueScene
          state={hudState}
          level={endlessLevel}
          tier={displayTier}
          feedback={feedback?.outcome ?? null}
        />
        <RushBanner tier={displayTier} />
        {state.phase === 'playing' && (
          <>
            <FanCard
              fan={state.fan}
              timeFraction={timeFraction}
              feedback={feedback?.outcome ?? null}
            />
            {feedback && (
              <div className="feedback-layer" aria-live="polite">
                {feedback.outcome === 'correct' && (
                  <div className="feedback-points feedback-good">
                    +{feedback.pointsDelta}
                    {feedback.fastBonus && (
                      <span className="feedback-fast">
                        <Icon name="bolt" size={11} /> Fast
                      </span>
                    )}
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
        )}
      </main>

      <nav className="lane-bar" aria-label="Routing lanes">
        {ACTION_ORDER.map((action) => (
          <LaneButton
            key={action}
            action={action}
            enabled={state.phase === 'playing' && !lockedRef.current}
            onChoose={handleAction}
          />
        ))}
      </nav>

      {state.phase === 'over' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="endless-result-title"
        >
          <div className="modal-card result-modal">
            <header className="result-header result-header-fail">
              <div className="result-eyebrow endless-badge">
                <Icon name="infinity" size={12} /> Endless Shift · Run over
              </div>
              <h2 id="endless-result-title" className="result-title">
                {state.confidence <= 0 ? 'Confidence collapsed' : 'Line overwhelmed'}
              </h2>
              <p className="result-fail-sub">
                {personalBestSummary(save, state)}
              </p>
            </header>

            <div className="result-body">
              <dl className="result-stat-grid">
                <div className="result-stat">
                  <dt>Fans cleared</dt>
                  <dd className="numeral">{state.fansProcessed}</dd>
                </div>
                <div className="result-stat">
                  <dt>Best fans</dt>
                  <dd className="numeral">
                    {Math.max(save.endless.bestFans, state.fansProcessed)}
                  </dd>
                </div>
                <div className="result-stat">
                  <dt>Score</dt>
                  <dd className="numeral">
                    {Math.max(0, state.score).toLocaleString()}
                  </dd>
                </div>
                <div className="result-stat">
                  <dt>Wave reached</dt>
                  <dd className="numeral">{wave.number}</dd>
                </div>
                <div className="result-stat">
                  <dt>Best combo</dt>
                  <dd className="numeral">
                    {state.bestCombo > 0 ? (
                      <Icon name="flame" size={16} style={{ color: 'var(--coral)' }} />
                    ) : null}
                    {state.bestCombo}
                  </dd>
                </div>
                <div className="result-stat">
                  <dt>Best score</dt>
                  <dd className="numeral">
                    {Math.max(
                      save.endless.bestScore,
                      Math.max(0, state.score),
                    ).toLocaleString()}
                  </dd>
                </div>
              </dl>

              <PersonalBest save={save} state={state} />

              <div className="result-actions">
                <button type="button" className="btn btn-primary" onClick={restart} autoFocus>
                  Run it back
                </button>
                <button type="button" className="btn btn-secondary" onClick={onExit}>
                  Back to venues
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Sympathetic-but-stakes copy for the endless run-over sub-header. If the
 * player just beat a personal best we celebrate; otherwise we nudge them
 * toward another attempt.
 */
function personalBestSummary(save: SaveData, state: EndlessState): string {
  const beatFans = state.fansProcessed > save.endless.bestFans;
  const beatScore = state.score > save.endless.bestScore;
  if (beatFans && beatScore) {
    return 'New personal best on fans and score. Take a breath — the gate is yours tonight.';
  }
  if (beatFans) {
    return `New personal best: ${state.fansProcessed} fans processed. See how far the next run takes you.`;
  }
  if (beatScore) {
    return `New personal-best score. Keep the routing tight and go longer next run.`;
  }
  return `Best on record: ${save.endless.bestFans} fans. One clean read at a time gets you there.`;
}

/** Small "new personal best" nudge. */
function PersonalBest({
  save,
  state,
}: {
  save: SaveData;
  state: EndlessState;
}): React.JSX.Element | null {
  const newBest =
    state.score > save.endless.bestScore ||
    state.fansProcessed > save.endless.bestFans ||
    state.bestCombo > save.endless.bestCombo;
  if (!newBest) return null;
  return (
    <div className="result-medals">
      <div className="result-medals-eyebrow">New personal best</div>
      <div className="result-medals-row">
        {state.score > save.endless.bestScore && (
          <span className="result-medal result-medal-new">
            <Icon name="trophy" size={14} /> Score
          </span>
        )}
        {state.fansProcessed > save.endless.bestFans && (
          <span className="result-medal result-medal-new">
            <Icon name="crowd" size={14} /> Fans
          </span>
        )}
        {state.bestCombo > save.endless.bestCombo && (
          <span className="result-medal result-medal-new">
            <Icon name="flame" size={14} /> Combo
          </span>
        )}
      </div>
    </div>
  );
}
