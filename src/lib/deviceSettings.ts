// Device Settings Persistence — remembers the table's Table Stakes, Max tai, House Rules and Round Wind
// on this device. Storage is injected: localStorage in the app, in-memory in tests.
// The Round Wind belongs to a game rather than a table, so it is only kept for as long as a game could last.

import {
  DEFAULT_HOUSE_RULES,
  DEFAULT_TABLE_SETTINGS,
  isStakesId,
  isTableStakesPresetId,
  isValidCustomStakes,
  isMaxTai,
  WINDS,
  type HouseRules,
  type StakesId,
  type TableSettings,
  type Wind,
} from '@/rules';

export interface SettingsStorage {
  read(): string | null;
  write(value: string): void;
}

export interface DeviceSettings extends TableSettings {
  roundWind: Wind;
}

const DEFAULT_DEVICE_SETTINGS: DeviceSettings = { ...DEFAULT_TABLE_SETTINGS, roundWind: 'east' };

/** Away this long, and the next visit is a new game, which starts in the East round */
export const NEW_GAME_AFTER_MS = 6 * 60 * 60 * 1000;

/** Versioned key: bump the suffix if the stored shape ever changes incompatibly. */
const SETTINGS_STORAGE_KEY = 'mj_sg_settings_v1';

export function createLocalStorageAdapter(): SettingsStorage {
  const key = SETTINGS_STORAGE_KEY;
  return {
    read: () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    write: (value) => {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Storage full or blocked (e.g. private mode): settings just won't persist.
      }
    },
  };
}

/** Read saved settings, keeping every valid field and falling back to defaults for anything missing or unreadable. */
export function loadDeviceSettings(storage: SettingsStorage, now = Date.now()): DeviceSettings {
  let saved: unknown;
  try {
    saved = JSON.parse(storage.read() ?? 'null');
  } catch {
    return DEFAULT_DEVICE_SETTINGS;
  }
  if (!saved || typeof saved !== 'object') return DEFAULT_DEVICE_SETTINGS;
  const s = saved as Record<string, unknown>;

  const savedCustom = s.customStakes;
  const customStakesReadable = isValidCustomStakes(savedCustom);
  const customStakes = customStakesReadable ? { u: savedCustom.u, s: savedCustom.s } : DEFAULT_DEVICE_SETTINGS.customStakes;
  // A Custom table whose amounts can't be read is unusable rather than given made-up amounts
  const usable = (id: unknown): id is StakesId => isStakesId(id) && (id !== 'custom' || customStakesReadable);
  // Earlier versions saved the preset as `stakesPresetId`: use it when `stakesId` is missing or unusable
  const stakesId = usable(s.stakesId) ? s.stakesId : usable(s.stakesPresetId) ? s.stakesPresetId : DEFAULT_DEVICE_SETTINGS.stakesId;

  const houseRules: HouseRules = { ...DEFAULT_HOUSE_RULES };
  if (s.houseRules && typeof s.houseRules === 'object') {
    const rules = s.houseRules as Record<string, unknown>;
    for (const key of Object.keys(DEFAULT_HOUSE_RULES) as (keyof HouseRules)[]) {
      if (typeof rules[key] === 'boolean') houseRules[key] = rules[key] as boolean;
    }
  }

  const sameGame = typeof s.lastUsedAt === 'number' && now - s.lastUsedAt < NEW_GAME_AFTER_MS;
  const roundWind = sameGame && WINDS.includes(s.roundWind as Wind) ? (s.roundWind as Wind) : DEFAULT_DEVICE_SETTINGS.roundWind;

  const maxTai = isMaxTai(s.maxTai) ? s.maxTai : DEFAULT_DEVICE_SETTINGS.maxTai;

  return { stakesId, customStakes, maxTai, houseRules, roundWind };
}

/** Save the settings, noting when */
export function saveDeviceSettings(storage: SettingsStorage, settings: DeviceSettings, now = Date.now()): void {
  // Also write the preset under its old field name, so an older cached copy of the app still reads the stakes
  const legacy = isTableStakesPresetId(settings.stakesId) ? { stakesPresetId: settings.stakesId } : {};
  storage.write(JSON.stringify({ ...settings, ...legacy, lastUsedAt: now }));
}

/**
 * Note that the game is still going, on the way out of the app. Only the time is touched: another open copy may have
 * saved newer settings since this one loaded, and writing this one's back would undo them. `settings` is written
 * only where nothing readable is saved yet.
 */
export function markStillPlaying(storage: SettingsStorage, settings: DeviceSettings, now = Date.now()): void {
  let saved: unknown;
  try {
    saved = JSON.parse(storage.read() ?? 'null');
  } catch {
    saved = null;
  }
  if (!saved || typeof saved !== 'object') return saveDeviceSettings(storage, settings, now);
  storage.write(JSON.stringify({ ...saved, lastUsedAt: now }));
}
