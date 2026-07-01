import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ActionOutcome, CorrectAction, SaveData } from '../game/types';
import { HOTKEY_TO_ACTION, ACTION_META, ACTION_ORDER } from '../data/actionMeta';
import { buildTrainingSteps, TRAINING_LENGTH } from '../data/training';
import { FanCard } from './FanCard';
import { LaneButton } from './LaneButton';
import { Icon } from './Icon';

interface TrainingShellProps {
  save: SaveData;
  onSaveChange: (next: SaveData) => void;
  onExit: () => void;
}

const TIME_PER_FAN = 12; // seconds — forgiving
const TICK_MS = 100;
const FEEDBACK_MS = 700;
const FEEDBACK_WRONG_MS = 1500;

/**
 * Training Shift — a forgiving replayable primer that introduces each
 * lane before campaign play. Runs on its own reducer so it can't
 * accidentally reuse campaign scoring/pressure math.
 */
export function TrainingShell({
  save,
  onSaveChange,
  onExit,
}: TrainingShellProps): React.JSX.Element {
  const steps = useMemo(() => buildTrainingSteps(), []);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [timer, setTimer] = useState(TIME_PER_FAN);
  const [feedback, setFeedback] = useState<{ outcome: ActionOutcome; explanation?: string } | null>(
    null,
  );
  const [showCoach, setShowCoach] = useState(true);
  const [flow, setFlow] = useState<'coach' | 'playing' | 'done'>('coach');
  const lockedRef = useRef(false);

  const currentStep = steps[index] ?? null;

  // Coach overlay: whenever we land on a step that introduces a new lane.
  useEffect(() => {
    if (!currentStep) return;
    if (currentStep.coach) {
      setShowCoach(true);
      setFlow('coach');
    } else {
      setFlow('playing');
    }
  }, [index, currentStep]);

  // Reset timer at the start of each fan.
  useEffect(() => {
    if (flow !== 'playing') return;
    setTimer(TIME_PER_FAN);
  }, [flow, index]);

  const advance = useCallback(() => {
    if (index + 1 >= steps.length) {
      setFlow('done');
      if (!save.trainingComplete) {
        onSaveChange({ ...save, trainingComplete: true });
      }
    } else {
      setIndex((i) => i + 1);
    }
  }, [index, onSaveChange, save, steps.length]);

  const handleAction = useCallback(
    (action: CorrectAction) => {
      if (flow !== 'playing' || lockedRef.current || !currentStep) return;
      lockedRef.current = true;
      const correct = action === currentStep.fan.correctAction;
      if (correct) setCorrectCount((c) => c + 1);
      else setWrongCount((w) => w + 1);
      setFeedback({
        outcome: correct ? 'correct' : 'wrong',
        explanation: currentStep.fan.explanation,
      });
      const wait = correct ? FEEDBACK_MS : FEEDBACK_WRONG_MS;
      window.setTimeout(() => {
        setFeedback(null);
        lockedRef.current = false;
        // Forgiving: whether they got it right or not, we advance.
        // On wrong answers the explanation card teaches, then we move on.
        advance();
      }, wait);
    },
    [advance, currentStep, flow],
  );

  // Game clock.
  useEffect(() => {
    if (flow !== 'playing') return;
    const iv = window.setInterval(() => {
      if (lockedRef.current) return;
      setTimer((t) => {
        if (t <= TICK_MS / 1000) {
          // Timeout: same as wrong but marked distinctly.
          if (!lockedRef.current && currentStep) {
            lockedRef.current = true;
            setWrongCount((w) => w + 1);
            setFeedback({
              outcome: 'timeout',
              explanation: currentStep.fan.explanation,
            });
            window.setTimeout(() => {
              setFeedback(null);
              lockedRef.current = false;
              advance();
            }, FEEDBACK_WRONG_MS);
          }
          return 0;
        }
        return t - TICK_MS / 1000;
      });
    }, TICK_MS);
    return () => window.clearInterval(iv);
  }, [advance, currentStep, flow]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const action = HOTKEY_TO_ACTION[event.key];
      if (action) handleAction(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAction]);

  const timeFraction = Math.max(0, Math.min(1, timer / TIME_PER_FAN));

  return (
    <div className="game-shell training-shell" data-pressure="calm">
      <header className="hud" role="banner">
        <div className="hud-row hud-row-top">
          <div className="hud-venue">
            <div className="hud-venue-badge hud-venue-badge-training" aria-hidden="true">
              <Icon name="graduation" size={18} />
            </div>
            <div className="hud-venue-text">
              <div className="hud-level-label">
                Training Shift ·{' '}
                <span className="numeral">
                  {Math.min(index + 1, steps.length)}/{steps.length}
                </span>
              </div>
              <div className="hud-venue-name">Practice gate</div>
            </div>
          </div>
          <div className="hud-score-block">
            <div className="hud-score-value numeral" aria-label="Correct routings so far">
              {correctCount}
            </div>
            <div className="hud-combo">
              correct · <span className="numeral">{wrongCount}</span> miss
            </div>
          </div>
          <button
            type="button"
            className="hud-quit"
            onClick={onExit}
            aria-label="Quit training"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      </header>

      <main className="game-stage">
        {currentStep && flow === 'playing' && (
          <>
            <FanCard
              fan={currentStep.fan}
              timeFraction={timeFraction}
              feedback={feedback?.outcome ?? null}
            />
            {feedback && (
              <div className="feedback-layer" aria-live="polite">
                {feedback.outcome === 'correct' && (
                  <div className="feedback-cleared">Nice call</div>
                )}
                {feedback.outcome === 'wrong' && (
                  <div className="feedback-explain">
                    <Icon name="arrow-right" size={16} className="feedback-explain-icon" />
                    <span>
                      <strong>Try that lane next time.</strong> {feedback.explanation}
                    </span>
                  </div>
                )}
                {feedback.outcome === 'timeout' && (
                  <div className="feedback-explain">
                    <Icon name="clock" size={16} className="feedback-explain-icon" />
                    <span>
                      <strong>Take your time.</strong> {feedback.explanation}
                    </span>
                  </div>
                )}
              </div>
            )}
          </>
        )}
        {flow === 'done' && (
          <div className="training-done">
            <Icon name="sparkles" size={30} className="training-done-icon" />
            <h2>Training complete</h2>
            <p>
              You cleared <span className="numeral">{correctCount}</span> of{' '}
              <span className="numeral">{steps.length}</span> practice fans. Head to the
              venues when you're ready.
            </p>
            <div className="training-done-actions">
              <button type="button" className="btn btn-primary btn-big" onClick={onExit}>
                Back to venues
                <Icon name="arrow-right" size={14} />
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setIndex(0);
                  setCorrectCount(0);
                  setWrongCount(0);
                }}
              >
                Run it again
              </button>
            </div>
          </div>
        )}
      </main>

      <nav className="lane-bar" aria-label="Routing lanes">
        {ACTION_ORDER.map((action) => (
          <LaneButton
            key={action}
            action={action}
            enabled={flow === 'playing'}
            onChoose={handleAction}
          />
        ))}
      </nav>

      {flow === 'coach' && showCoach && currentStep?.coach && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card tutorial-card">
            <div className="tutorial-level-tag">Training · Coach</div>
            <div
              className={`tutorial-new-lane-icon tutorial-new-lane-icon-${currentStep.coach.action}`}
              aria-hidden="true"
              style={{ margin: '18px auto' }}
            >
              <Icon name={ACTION_META[currentStep.coach.action].icon} size={22} />
            </div>
            <h2>{currentStep.coach.heading}</h2>
            <p className="tutorial-intro-text">{currentStep.coach.body}</p>
            <button
              type="button"
              className="btn btn-primary btn-big btn-block"
              onClick={() => {
                setShowCoach(false);
                setFlow('playing');
              }}
              autoFocus
            >
              Got it
              <Icon name="arrow-right" size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Keep unused-import cleanup happy — TRAINING_LENGTH is exported so tests
// can pin the expected training size.
void TRAINING_LENGTH;
