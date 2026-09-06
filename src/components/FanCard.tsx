import type { ActionOutcome, FanScenario, TicketIssueType, Urgency } from '../game/types';
import { Avatar } from './Avatar';
import { Icon, type IconName } from './Icon';

interface FanCardProps {
  fan: FanScenario;
  /** 0..1 fraction of decision time remaining. */
  timeFraction: number;
  /** Feedback from the most recent resolution (drives pulse/shake). */
  feedback: ActionOutcome | null;
}

const URGENCY: Record<Urgency, { label: string; icon: IconName; cls: string }> = {
  chill: { label: 'Relaxed', icon: 'face-chill', cls: 'urgency-chill' },
  normal: { label: 'Ready', icon: 'face-normal', cls: 'urgency-normal' },
  stressed: { label: 'In a hurry', icon: 'face-stressed', cls: 'urgency-stressed' },
};

/**
 * Map a ticket-issue type to a themed pill class so the eye can group at a
 * glance. This is fed the APPARENT type (see `apparentIssueType`), not the
 * resolving one — the pill describes how the ticket looks, and on fakeout and
 * complex fans that is deliberately not the answer. No routing decision is made
 * here; the engine still judges `correctAction` alone.
 */
function pillVariant(issue: TicketIssueType): string {
  switch (issue) {
    case 'valid':
    case 'transfer':
      return 'pill-valid';
    case 'vip':
      return 'pill-vip';
    case 'app-issue':
    case 'account-issue':
    case 'wrong-entrance':
      return 'pill-helpdesk';
    case 'ada':
    case 'companion':
      return 'pill-ada';
    case 'screenshot':
    case 'duplicate':
    case 'fake':
    case 'suspicious-resale':
    case 'bot-pattern':
      return 'pill-fraud';
    default:
      return 'pill-neutral';
  }
}

/** The fan approaching the gate, with their ticket situation. */
export function FanCard({ fan, timeFraction, feedback }: FanCardProps): React.JSX.Element {
  const timerLow = timeFraction < 0.35;
  const feedbackClass =
    feedback === 'correct'
      ? 'fan-card-correct'
      : feedback === 'wrong' || feedback === 'timeout'
        ? 'fan-card-wrong'
        : feedback === 'shielded'
          ? 'fan-card-shielded'
          : '';

  const urgency = URGENCY[fan.urgency];

  return (
    <article className={`fan-card ${feedbackClass}`} key={fan.id + feedback}>
      <div className="fan-card-scanline" aria-hidden="true" />

      <div className="fan-card-ribbon">
        <span className="fan-card-eyebrow">Check-in</span>
        <span
          className={`fan-card-ticket-pill ${pillVariant(fan.apparentIssueType ?? fan.issueType)}`}
        >
          {fan.ticketType}
        </span>
      </div>

      <div
        className={`fan-timer ${timerLow ? 'fan-timer-low' : ''}`}
        role="progressbar"
        aria-label="Time remaining for this fan"
        aria-valuenow={Math.round(timeFraction * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        data-tour="timer"
      >
        <div className="fan-timer-fill" style={{ width: `${timeFraction * 100}%` }} />
      </div>

      <div className="fan-card-body">
        <div className="fan-identity">
          <Avatar seed={fan.id} label={fan.fanName} size="lg" />
          <div>
            <div className="fan-name">{fan.fanName}</div>
            <div className="fan-urgency">
              <span className={`urgency-dot ${urgency.cls}`} aria-hidden="true" />
              <Icon name={urgency.icon} size={12} />
              {urgency.label}
            </div>
          </div>
        </div>

        <p className="fan-scenario">{fan.scenario}</p>

        <div className="fan-meta">
          <span className="chip">
            <Icon name="pin" size={12} className="chip-icon" />
            {fan.seatInfo}
          </span>
          {fan.note && (
            <span className="chip">
              <Icon name="speech" size={12} className="chip-icon" />
              {fan.note}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
