// The table's rules: Table Stakes, the Max tai and the House Rules, and what one tai costs under them.
// Pure, side-effect free. All money is in integer cents.

export type TableStakesPresetId = 'p0.10' | 'p0.20' | 'p0.50' | 'sanLiuBan' | 'p1.00' | 'p2.00';

/** What each player pays at one tai step, in cents: u = unit each non-shooter owes on a discard, s = the self-draw (and shooter) share. */
export interface StakesStep {
  u: number;
  s: number;
}

/** The table's stakes: one of the presets, or the host's own Custom 1-tai amounts. */
export type StakesId = TableStakesPresetId | 'custom';

export interface TableStakesPreset {
  id: TableStakesPresetId;
  label: string;
  /** Published steps for 1–5 tai; above 5 tai every preset keeps doubling from its 5-tai step. */
  ladder: readonly StakesStep[];
}

export const MIN_TAI = 1;
/** How many tai each preset publishes; above this the ladder keeps doubling. */
const PUBLISHED_TAI = 5;

/** The table's Max tai choices: every hand is capped at the chosen one. */
export const MAX_TAI_OPTIONS = [5, 6, 8, 10, 13] as const;
export type MaxTai = (typeof MAX_TAI_OPTIONS)[number];

export function isMaxTai(value: unknown): value is MaxTai {
  return MAX_TAI_OPTIONS.includes(value as MaxTai);
}

function doublingPreset(id: TableStakesPresetId, label: string, baseCents: number): TableStakesPreset {
  return {
    id,
    label,
    ladder: Array.from({ length: PUBLISHED_TAI }, (_, i) => {
      const u = baseCents * 2 ** i;
      return { u, s: 2 * u };
    }),
  };
}

/** The 6 built-in Singapore Table Stakes presets, in display order. */
export const TABLE_STAKES_PRESETS: readonly TableStakesPreset[] = [
  doublingPreset('p0.10', '10¢ / 20¢', 10),
  doublingPreset('p0.20', '20¢ / 40¢', 20),
  {
    // 三六半 (San Liu Ban): 30¢ / 60¢, rising more gently than doubling above 1 tai. The rounded "3/6" table for
    // 30/60 at singaporemahjongclub.com/mahjong-points-table
    id: 'sanLiuBan',
    label: '30¢ / 60¢',
    ladder: [
      { u: 30, s: 60 },
      { u: 60, s: 90 },
      { u: 90, s: 150 },
      { u: 150, s: 300 },
      { u: 300, s: 600 },
    ],
  },
  doublingPreset('p0.50', '50¢ / $1', 50),
  doublingPreset('p1.00', '$1 / $2', 100),
  doublingPreset('p2.00', '$2 / $4', 200),
];

export function isTableStakesPresetId(value: unknown): value is TableStakesPresetId {
  return TABLE_STAKES_PRESETS.some((p) => p.id === value);
}

export function isStakesId(value: unknown): value is StakesId {
  return value === 'custom' || isTableStakesPresetId(value);
}

/** Custom 1-tai amounts are whole cents above zero, up to $10,000. */
export const MAX_CUSTOM_STAKE_CENTS = 1_000_000;

export function isValidCustomStakes(value: unknown): value is StakesStep {
  if (!value || typeof value !== 'object') return false;
  const { u, s } = value as Record<string, unknown>;
  const ok = (c: unknown) => Number.isInteger(c) && (c as number) > 0 && (c as number) <= MAX_CUSTOM_STAKE_CENTS;
  // The self-draw share is the large amount, so it can't be below the per-player (small) amount
  return ok(u) && ok(s) && (s as number) >= (u as number);
}

export function getTableStakesPreset(id: TableStakesPresetId): TableStakesPreset {
  const preset = TABLE_STAKES_PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`Unknown Table Stakes preset: ${id}`);
  return preset;
}

export interface HouseRules {
  shooterPay: boolean;
  sevenPairs: boolean;
  menQing: boolean;
  windPairPingHu: boolean;
  gangDiscarderPays: boolean;
  anYaoDouble: boolean;
}

// What most Singapore tables play, going by the rule sites surveyed in December 2026 (singaporemahjong.com,
// singaporemahjongrules.com, singaporemahjongclub.com, wonghongwei.com, playleh.com, sgmahjong.com, TheSmartLocal):
// everyone pays and the shooter pays double (five describe it so, against two for shooter pays all); Seven Pairs is
// optional on every one that mentions it; Men Qing counts on most; a round wind pair spoils Ping Hu; all three pay
// for an exposed Gang; and a pair held from the start pays double.
export const DEFAULT_HOUSE_RULES: HouseRules = {
  shooterPay: false,
  sevenPairs: false,
  menQing: true,
  windPairPingHu: false,
  gangDiscarderPays: false,
  anYaoDouble: true,
};

export interface TableSettings {
  stakesId: StakesId;
  /** The host's Custom 1-tai amounts; remembered even while a preset is chosen */
  customStakes: StakesStep;
  maxTai: MaxTai;
  houseRules: HouseRules;
}

export const DEFAULT_TABLE_SETTINGS: TableSettings = {
  stakesId: 'p0.50',
  customStakes: { u: 500, s: 1000 },
  maxTai: 5,
  houseRules: DEFAULT_HOUSE_RULES,
};

/** Clamp a tai count to the table: at least 1, at most the table's Max tai. */
export function clampToMaxTai(tai: number, settings: TableSettings): number {
  if (Number.isNaN(tai)) return MIN_TAI;
  // Infinity caps at the limit; a fraction counts only its whole tai
  return Math.min(Math.max(Math.floor(tai), MIN_TAI), settings.maxTai);
}

/** The (u, s) step at a capped tai: the published steps (5 for a preset, 1 for Custom), then doubling. */
function unitAndShareAt(settings: TableSettings, capped: number): StakesStep {
  const ladder = settings.stakesId === 'custom' ? [settings.customStakes] : getTableStakesPreset(settings.stakesId).ladder;
  const published = Math.min(capped, ladder.length);
  const step = ladder[published - 1];
  if (!step) throw new Error(`No stakes for ${capped} tai`);
  const doublings = 2 ** (capped - published);
  return { u: step.u * doublings, s: step.s * doublings };
}

/** The table's small / large amounts (u, s) at a tai, capped at its Max tai. */
export function stakesAt(tai: number, settings: TableSettings): StakesStep {
  return unitAndShareAt(settings, clampToMaxTai(tai, settings));
}
