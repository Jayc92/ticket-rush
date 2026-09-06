import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Icon, type IconName } from './Icon';

export interface TourStep {
  /** Short label, 2-4 words. */
  title: string;
  /** ONE sentence. If it needs two, it is the wrong step. */
  body: string;
  icon: IconName;
  /**
   * CSS selector for the real UI element this step is about. The element is
   * lifted above the dimmer and ringed, so the player learns the actual screen
   * instead of a diagram of it. Omit to dim everything (used for intros).
   */
  focus?: string;
}

interface TourProps {
  steps: TourStep[];
  /** Accessible name, e.g. "Home screen tour". */
  label: string;
  /** Called when the player finishes the last step or skips. */
  onDone: () => void;
}

/** Class applied to the spotlit element. Styles live in index.css. */
const FOCUS_CLASS = 'tour-focus';

/**
 * A short, skippable, replayable coach tour that highlights real interface
 * elements. Deliberately plain: one sentence per step, no animation to wait
 * through, and "Skip tour" is always visible so nobody feels trapped.
 *
 * It does not block the underlying screen from rendering — the point is that
 * the player is looking at the actual HUD or menu while they read.
 */
export function Tour({ steps, label, onDone }: TourProps): React.JSX.Element | null {
  const [index, setIndex] = useState(0);
  /**
   * Which half of the screen the card sits in. It always goes opposite the
   * spotlit element, so the card never covers the thing it is describing —
   * which matters most for the lane buttons, at the very bottom of the board.
   */
  const [placement, setPlacement] = useState<'top' | 'bottom'>('bottom');
  const step = steps[index];
  const isLast = index === steps.length - 1;

  // Spotlight the current step's element: lift it above the dimmer and ring it.
  // Cleanup runs on every step change and on unmount, so a class is never left
  // behind on a real UI element after the tour ends.
  useLayoutEffect(() => {
    if (!step?.focus) return;
    const element = document.querySelector(step.focus);
    if (!element) return;
    element.classList.add(FOCUS_CLASS);
    element.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    const rect = element.getBoundingClientRect();
    const elementCentre = rect.top + rect.height / 2;
    setPlacement(elementCentre > window.innerHeight / 2 ? 'top' : 'bottom');
    return () => element.classList.remove(FOCUS_CLASS);
  }, [step]);

  const finish = useCallback(() => {
    // Belt and braces: clear any stray focus class before handing control back.
    document
      .querySelectorAll(`.${FOCUS_CLASS}`)
      .forEach((element) => element.classList.remove(FOCUS_CLASS));
    onDone();
  }, [onDone]);

  const next = useCallback(() => {
    if (isLast) finish();
    else setIndex((i) => i + 1);
  }, [finish, isLast]);

  // Escape skips, Enter/Space advances — expected of any tutorial overlay.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        finish();
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish, next]);

  if (!step) return null;

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={label}>
      <div className="tour-dimmer" aria-hidden="true" />

      <div className={`tour-card tour-card-${placement}`}>
        <div className="tour-card-head">
          <span className="tour-card-icon" aria-hidden="true">
            <Icon name={step.icon} size={16} />
          </span>
          <span className="tour-card-title">{step.title}</span>
          <span className="tour-card-count numeral" aria-hidden="true">
            {index + 1}/{steps.length}
          </span>
        </div>

        <p className="tour-card-body" aria-live="polite">
          {step.body}
        </p>

        <div className="tour-card-actions">
          <button type="button" className="btn-ghost tour-skip" onClick={finish}>
            {isLast ? 'Close' : 'Skip tour'}
          </button>
          <div className="tour-dots" aria-hidden="true">
            {steps.map((s, i) => (
              <span key={s.title} className={`tour-dot ${i === index ? 'tour-dot-on' : ''}`} />
            ))}
          </div>
          <button type="button" className="btn btn-primary tour-next" onClick={next} autoFocus>
            {isLast ? 'Got it' : 'Next'}
            <Icon name="arrow-right" size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
