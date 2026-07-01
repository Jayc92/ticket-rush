import type { SaveData, UpgradeState } from './types';

const STORAGE_KEY = 'ticket-rush-save-v1';

export const DEFAULT_UPGRADES: UpgradeState = {
  fasterScanners: 0,
  betterSignage: 0,
  mobileKiosk: 0,
  fraudFilters: 0,
  staffTraining: 0,
  adaConcierge: 0,
};

/** Default endless record — zeroed. */
const DEFAULT_ENDLESS = { bestScore: 0, bestFans: 0, bestCombo: 0 };

export function defaultSave(): SaveData {
  return {
    highScore: 0,
    totalCoins: 0,
    unlockedLevel: 1,
    starsByLevel: {},
    bestScoreByLevel: {},
    recordsByLevel: {},
    trainingComplete: false,
    campaignComplete: false,
    endless: { ...DEFAULT_ENDLESS },
    upgrades: { ...DEFAULT_UPGRADES },
    settings: { sound: true },
  };
}

/** Load save data; corrupt or missing data falls back to a fresh save. */
export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    // Merge over defaults so new fields added in updates never break old saves.
    const base = defaultSave();
    return {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      starsByLevel: { ...(parsed.starsByLevel ?? {}) },
      bestScoreByLevel: { ...(parsed.bestScoreByLevel ?? {}) },
      recordsByLevel: { ...(parsed.recordsByLevel ?? {}) },
      endless: { ...base.endless, ...(parsed.endless ?? {}) },
      trainingComplete: parsed.trainingComplete ?? false,
      // Infer campaign complete from legacy saves that cleared L8.
      campaignComplete:
        parsed.campaignComplete ??
        (parsed.starsByLevel?.[8] !== undefined && parsed.starsByLevel[8] > 0),
    };
  } catch {
    // Corrupt JSON or storage unavailable (private mode) — start fresh in-memory.
    return defaultSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage may be unavailable (private browsing / quota); game stays playable.
  }
}

export function resetSave(): SaveData {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore — caller gets a fresh save object either way.
  }
  return defaultSave();
}
