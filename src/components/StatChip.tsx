import { Icon, type IconName } from './Icon';

interface StatChipProps {
  label: string;
  value: string | number;
  icon: IconName;
  /** Tone color for the icon. */
  tone?: 'coins' | 'trophy' | 'star' | 'medal';
}

/** Compact stat card used in the menu marquee. */
export function StatChip({ label, value, icon, tone = 'trophy' }: StatChipProps): React.JSX.Element {
  return (
    <div className="stat-chip">
      <div className="stat-chip-label">
        <Icon name={icon} size={11} className={`stat-chip-icon stat-chip-icon-${tone}`} />
        {label}
      </div>
      <div className="stat-chip-value numeral">{value}</div>
    </div>
  );
}
