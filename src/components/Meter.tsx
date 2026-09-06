import { Icon, type IconName } from './Icon';

interface MeterProps {
  label: string;
  value: number;
  max?: number;
  /** Visual variant. */
  tone?: 'happiness' | 'pressure';
  /** When true, applies the pulse + alert color. */
  warning?: boolean;
  /** Optional small icon next to the label. */
  icon?: IconName;
  /** Light theme = used on cream backgrounds (results modal). */
  light?: boolean;
  /** Show the numeric value beside the label. Default true. */
  showValue?: boolean;
  ariaLabel?: string;
  /** `data-tour` value so the onboarding tour can spotlight this meter. */
  tourId?: string;
}

/**
 * Accessible labeled meter. Renders a track with a fill and an aria-meter
 * role. Used in the HUD (dark) and the entry report (light) — same component.
 */
export function Meter({
  label,
  value,
  max = 100,
  tone = 'happiness',
  warning = false,
  icon,
  light = false,
  showValue = true,
  ariaLabel,
  tourId,
}: MeterProps): React.JSX.Element {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const rounded = Math.round(value);

  return (
    <div
      className={[
        'meter',
        light ? 'meter-light' : '',
        warning ? 'meter-warning' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-tour={tourId}
    >
      <div className="meter-head">
        <span className="meter-label">
          {icon && <Icon name={icon} size={12} />}
          {label}
        </span>
        {showValue && (
          <span className="meter-value numeral">{rounded}</span>
        )}
      </div>
      <div
        className="meter-track"
        role="meter"
        aria-label={ariaLabel ?? label}
        aria-valuenow={rounded}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div
          className={`meter-fill ${tone === 'pressure' ? 'meter-fill-pressure' : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
