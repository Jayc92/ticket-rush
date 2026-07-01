import type { CorrectAction } from '../game/types';
import type { IconName } from '../components/Icon';

/** Display metadata for the five lanes (label, icon, hotkey, theme class). */
export const ACTION_META: Record<
  CorrectAction,
  { label: string; icon: IconName; hotkey: string; className: string }
> = {
  scan: { label: 'Scan', icon: 'scanner', hotkey: '1', className: 'lane-scan' },
  vip: { label: 'VIP', icon: 'crown', hotkey: '2', className: 'lane-vip' },
  helpdesk: { label: 'Help Desk', icon: 'help', hotkey: '3', className: 'lane-help' },
  ada: { label: 'ADA Access', icon: 'wheelchair', hotkey: '4', className: 'lane-ada' },
  fraud: { label: 'Fraud Review', icon: 'magnifier', hotkey: '5', className: 'lane-fraud' },
};

export const ACTION_ORDER: CorrectAction[] = ['scan', 'vip', 'helpdesk', 'ada', 'fraud'];

export const HOTKEY_TO_ACTION: Record<string, CorrectAction> = {
  '1': 'scan',
  '2': 'vip',
  '3': 'helpdesk',
  '4': 'ada',
  '5': 'fraud',
};
