import type { CorrectAction } from '../game/types';
import { ACTION_META } from '../data/actionMeta';
import { Icon } from './Icon';

interface LaneButtonProps {
  action: CorrectAction;
  enabled: boolean;
  onChoose: (action: CorrectAction) => void;
}

/** One of the five big routing buttons at the bottom of the screen. */
export function LaneButton({ action, enabled, onChoose }: LaneButtonProps): React.JSX.Element {
  const meta = ACTION_META[action];
  return (
    <button
      type="button"
      className={`lane-button ${meta.className}`}
      disabled={!enabled}
      onClick={() => onChoose(action)}
      aria-keyshortcuts={meta.hotkey}
      aria-label={meta.label}
    >
      <kbd className="lane-hotkey" aria-hidden="true">
        {meta.hotkey}
      </kbd>
      <span className="lane-icon">
        <Icon name={meta.icon} size={26} />
      </span>
      <span className="lane-label">{meta.label}</span>
    </button>
  );
}
