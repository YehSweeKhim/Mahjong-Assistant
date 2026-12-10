// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  calculateQuickPayout,
  clampToMaxTai,
  DEFAULT_HOUSE_RULES,
  DEFAULT_TABLE_SETTINGS,
  isValidCustomStakes,
  stakesAt,
  TABLE_STAKES_PRESETS,
  type TableSettings,
  type TableStakesPresetId,
} from '@/rules';

describe('Table Stakes presets', () => {
  it('30¢ / 60¢ (San Liu Ban): a 3-tai hand pays $3.30 on a discard and $4.50 on a self-draw', () => {
    const settings = { ...DEFAULT_TABLE_SETTINGS, stakesId: 'sanLiuBan' } as const;

    expect(calculateQuickPayout({ tai: 3, winMethod: 'discard' }, settings).winnerCollectsCents).toBe(330);
    expect(calculateQuickPayout({ tai: 3, winMethod: 'selfDraw' }, settings).winnerCollectsCents).toBe(450);
  });

  // Winner's total (discard under Shooter pay, self-draw) — worked by hand from each preset's (u, s).
  it.each<[TableStakesPresetId, number, number, number]>([
    ['p0.10', 1, 40, 60],
    ['p0.10', 5, 640, 960],
    ['p0.20', 1, 80, 120],
    ['p0.20', 5, 1280, 1920],
    ['p0.50', 1, 200, 300],
    ['p0.50', 5, 3200, 4800],
    ['p1.00', 1, 400, 600],
    ['p1.00', 5, 6400, 9600],
    ['p2.00', 1, 800, 1200],
    ['p2.00', 5, 12800, 19200],
    // 30¢/60¢ San Liu Ban — "Shooter covers all" ($1.20, $2.10, $3.30, $6, $12) and three times each self-draw share,
    // from the rounded 3/6 table at singaporemahjongclub.com/mahjong-points-table
    ['sanLiuBan', 1, 120, 180],
    ['sanLiuBan', 2, 210, 270],
    ['sanLiuBan', 3, 330, 450],
    ['sanLiuBan', 4, 600, 900],
    ['sanLiuBan', 5, 1200, 1800],
  ])('%s at %i tai: %i¢ on a discard, %i¢ on a self-draw', (stakesId, tai, discardCents, selfDrawCents) => {
    const settings = { ...DEFAULT_TABLE_SETTINGS, stakesId };
    expect(calculateQuickPayout({ tai, winMethod: 'discard' }, settings).winnerCollectsCents).toBe(discardCents);
    expect(calculateQuickPayout({ tai, winMethod: 'selfDraw' }, settings).winnerCollectsCents).toBe(selfDrawCents);
  });

  it('lists the 6 built-in presets smallest first, named as players say them', () => {
    expect(TABLE_STAKES_PRESETS.map((p) => p.label)).toEqual(['10¢ / 20¢', '20¢ / 40¢', '30¢ / 60¢', '50¢ / $1', '$1 / $2', '$2 / $4']);
  });

  it('reads the small / large amounts at any tai, as on the rounded 30¢/60¢ table', () => {
    const table = { ...DEFAULT_TABLE_SETTINGS, stakesId: 'sanLiuBan' as const };
    expect(stakesAt(2, table)).toEqual({ u: 60, s: 90 });
    expect(stakesAt(4, table)).toEqual({ u: 150, s: 300 });
    // capped at the table's Max tai (5 by default)
    expect(stakesAt(9, table)).toEqual({ u: 300, s: 600 });
  });
});

const custom = (u: number, s: number, overrides: Partial<TableSettings> = {}): TableSettings => ({
  ...DEFAULT_TABLE_SETTINGS,
  stakesId: 'custom',
  customStakes: { u, s },
  ...overrides,
});

describe('Custom Table Stakes: the host keys in the 1-tai amounts and the ladder doubles', () => {
  it('only accepts stakes whose self-draw share is at least the per-player amount', () => {
    expect(isValidCustomStakes({ u: 500, s: 500 })).toBe(true);
    expect(isValidCustomStakes({ u: 1000, s: 500 })).toBe(false);
  });

  // Winner's total in cents, worked by hand: discard = 2u + s, self-draw = 3s, u and s doubling per tai.
  it.each([
    [1, 2000, 3000],
    [3, 8000, 12000],
    [5, 32000, 48000],
  ])('$5 / $10 at %i tai: %i¢ on a discard, %i¢ on a self-draw', (tai, discardCents, selfDrawCents) => {
    expect(calculateQuickPayout({ tai, winMethod: 'discard' }, custom(500, 1000)).winnerCollectsCents).toBe(discardCents);
    expect(calculateQuickPayout({ tai, winMethod: 'selfDraw' }, custom(500, 1000)).winnerCollectsCents).toBe(selfDrawCents);
  });

  it('a self-draw share that is not double ($3 / $5) doubles on its own: 3 tai pays $44 on a discard, $60 on a self-draw', () => {
    expect(calculateQuickPayout({ tai: 3, winMethod: 'discard' }, custom(300, 500)).winnerCollectsCents).toBe(4400);
    expect(calculateQuickPayout({ tai: 3, winMethod: 'selfDraw' }, custom(300, 500)).winnerCollectsCents).toBe(6000);
  });

  it('everyone pays at $3 / $5, 3 tai: the shooter pays $20 and the other two $12 each', () => {
    const payout = calculateQuickPayout(
      { tai: 3, winMethod: 'discard' },
      custom(300, 500, { houseRules: { ...DEFAULT_HOUSE_RULES, shooterPay: false } }),
    );

    expect(payout.payers).toEqual([
      { role: 'shooter', players: 1, centsEach: 2000 },
      { role: 'otherPlayers', players: 2, centsEach: 1200 },
    ]);
  });

  it('custom stakes double up to the Max tai: $5 / $10 at 8 tai on an 8-tai table pays $5,120 on a discard', () => {
    expect(calculateQuickPayout({ tai: 8, winMethod: 'discard' }, custom(500, 1000, { maxTai: 8 })).winnerCollectsCents).toBe(256000);
  });

  it('a preset table ignores the remembered custom amounts', () => {
    const settings: TableSettings = { ...DEFAULT_TABLE_SETTINGS, stakesId: 'p0.50', customStakes: { u: 500, s: 1000 } };
    expect(calculateQuickPayout({ tai: 3, winMethod: 'discard' }, settings).winnerCollectsCents).toBe(800);
  });
});

const table = (stakesId: TableStakesPresetId, maxTai: TableSettings['maxTai']): TableSettings => ({
  ...DEFAULT_TABLE_SETTINGS,
  stakesId,
  maxTai,
});

describe('Max tai: payouts above 5 tai', () => {
  // Winner's total in cents (discard under Shooter pay = 2u + s, self-draw = 3s), worked by hand.
  // Doubling presets keep doubling; 30¢/60¢ (San Liu Ban) keeps doubling from $3/$6 at 5 tai.
  it.each<[TableStakesPresetId, number, number, number]>([
    ['p0.10', 6, 1280, 1920],
    ['p0.10', 8, 5120, 7680],
    ['p0.10', 10, 20480, 30720],
    ['p0.10', 13, 163840, 245760],
    ['p0.20', 6, 2560, 3840],
    ['p0.20', 8, 10240, 15360],
    ['p0.20', 10, 40960, 61440],
    ['p0.20', 13, 327680, 491520],
    ['p0.50', 6, 6400, 9600],
    ['p0.50', 8, 25600, 38400],
    ['p0.50', 10, 102400, 153600],
    ['p0.50', 13, 819200, 1228800],
    ['sanLiuBan', 6, 2400, 3600],
    ['sanLiuBan', 8, 9600, 14400],
    ['sanLiuBan', 10, 38400, 57600],
    ['sanLiuBan', 13, 307200, 460800],
    ['p1.00', 6, 12800, 19200],
    ['p1.00', 8, 51200, 76800],
    ['p1.00', 10, 204800, 307200],
    ['p1.00', 13, 1638400, 2457600],
    ['p2.00', 6, 25600, 38400],
    ['p2.00', 8, 102400, 153600],
    ['p2.00', 10, 409600, 614400],
    ['p2.00', 13, 3276800, 4915200],
  ])('%s at %i tai on a 13-tai table: %i¢ on a discard, %i¢ on a self-draw', (stakesId, tai, discardCents, selfDrawCents) => {
    expect(calculateQuickPayout({ tai, winMethod: 'discard' }, table(stakesId, 13)).winnerCollectsCents).toBe(discardCents);
    expect(calculateQuickPayout({ tai, winMethod: 'selfDraw' }, table(stakesId, 13)).winnerCollectsCents).toBe(selfDrawCents);
  });
});

describe('Max tai: hands above the Max tai are capped', () => {
  it('a 13-tai hand at a 5-tai $0.50/$1.00 table pays as 5 tai ($32 from the shooter)', () => {
    const payout = calculateQuickPayout({ tai: 13, winMethod: 'discard' }, table('p0.50', 5));

    expect(payout.tai).toBe(5);
    expect(payout.winnerCollectsCents).toBe(3200);
  });

  it('a 10-tai hand at an 8-tai table pays as 8 tai', () => {
    const payout = calculateQuickPayout({ tai: 10, winMethod: 'selfDraw' }, table('p0.50', 8));

    expect(payout.tai).toBe(8);
    expect(payout.winnerCollectsCents).toBe(38400);
  });
});

describe('clampToMaxTai', () => {
  it('treats a tai count that is not a number as the 1-tai minimum', () => {
    expect(clampToMaxTai(Number.NaN, DEFAULT_TABLE_SETTINGS)).toBe(1);
  });

  it('caps an endless tai count at the limit and counts only whole tai', () => {
    expect(clampToMaxTai(Number.POSITIVE_INFINITY, DEFAULT_TABLE_SETTINGS)).toBe(5);
    expect(clampToMaxTai(2.5, DEFAULT_TABLE_SETTINGS)).toBe(2);
    expect(() => calculateQuickPayout({ tai: 2.5, winMethod: 'discard' }, DEFAULT_TABLE_SETTINGS)).not.toThrow();
  });
});

describe('the upper limit on custom stakes', () => {
  // Saved stakes are checked again when the app opens, so a damaged value can't become an enormous payout
  it.each([
    [500_000, 1_000_000, true],
    [500_000, 1_000_001, false],
    [1_000_001, 2_000_000, false],
    [99_999_999_999, 99_999_999_999, false],
  ])('%s¢ / %s¢ is usable: %s', (u, s, usable) => {
    expect(isValidCustomStakes({ u, s })).toBe(usable);
  });
});
