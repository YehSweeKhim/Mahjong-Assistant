import { totalCollected } from '@/rules';
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  calculateQuickPayout,
  DEFAULT_HOUSE_RULES,
  discardShares,
  DEFAULT_TABLE_SETTINGS,
  type HandPayout,
  type TableSettings,
  type TableStakesPresetId,
} from '@/rules';

const SHOOTER_PAY: TableSettings = { ...DEFAULT_TABLE_SETTINGS, houseRules: { ...DEFAULT_HOUSE_RULES, shooterPay: true } };

describe('calculateQuickPayout at the default $0.50/$1.00 Table Stakes, with Shooter pay', () => {
  it('Shooter-Pay discard win: the shooter pays the whole 3-tai Hand Payout', () => {
    const payout = calculateQuickPayout({ tai: 3, winMethod: 'discard' }, SHOOTER_PAY);

    expect(payout.winnerCollectsCents).toBe(800);
    expect(payout.payers).toEqual([
      { role: 'shooter', players: 1, centsEach: 800 },
      { role: 'otherPlayers', players: 2, centsEach: 0 },
    ]);
  });

  it('Self-Draw win: each of the three opponents pays the self-draw share', () => {
    const payout = calculateQuickPayout({ tai: 3, winMethod: 'selfDraw' });

    expect(payout.winnerCollectsCents).toBe(1200);
    expect(payout.payers).toEqual([{ role: 'eachOpponent', players: 3, centsEach: 400 }]);
  });

  // The $0.50/$1.00 ladder as shown in Table settings.
  it.each([
    // tai, discard total, shooter pays, self-draw total, each opponent pays
    [1, 200, 200, 300, 100],
    [2, 400, 400, 600, 200],
    [3, 800, 800, 1200, 400],
    [4, 1600, 1600, 2400, 800],
    [5, 3200, 3200, 4800, 1600],
  ])(
    '%i tai: discard pays %i¢ (shooter %i¢); self-draw pays %i¢ (%i¢ from each opponent)',
    (tai, discardTotal, shooterPays, selfDrawTotal, eachOpponentPays) => {
      const discard = calculateQuickPayout({ tai, winMethod: 'discard' }, SHOOTER_PAY);
      expect(discard.winnerCollectsCents).toBe(discardTotal);
      expect(discard.payers).toEqual([
        { role: 'shooter', players: 1, centsEach: shooterPays },
        { role: 'otherPlayers', players: 2, centsEach: 0 },
      ]);

      const selfDraw = calculateQuickPayout({ tai, winMethod: 'selfDraw' });
      expect(selfDraw.winnerCollectsCents).toBe(selfDrawTotal);
      expect(selfDraw.payers).toEqual([{ role: 'eachOpponent', players: 3, centsEach: eachOpponentPays }]);
    },
  );
});

// Per-tai (u, s) in cents for every preset, written out by hand:
// pure doubling presets double from their base; 30¢/60¢ San Liu Ban rises more gently (the rounded 3/6 table).
const LADDERS: Record<TableStakesPresetId, ReadonlyArray<readonly [number, number]>> = {
  'p0.10': [
    [10, 20],
    [20, 40],
    [40, 80],
    [80, 160],
    [160, 320],
  ],
  'p0.20': [
    [20, 40],
    [40, 80],
    [80, 160],
    [160, 320],
    [320, 640],
  ],
  'p0.50': [
    [50, 100],
    [100, 200],
    [200, 400],
    [400, 800],
    [800, 1600],
  ],
  sanLiuBan: [
    [30, 60],
    [60, 90],
    [90, 150],
    [150, 300],
    [300, 600],
  ],
  'p1.00': [
    [100, 200],
    [200, 400],
    [400, 800],
    [800, 1600],
    [1600, 3200],
  ],
  'p2.00': [
    [200, 400],
    [400, 800],
    [800, 1600],
    [1600, 3200],
    [3200, 6400],
  ],
};

const CASES = Object.entries(LADDERS).flatMap(([id, ladder]) =>
  ladder.map(([u, s], i) => ({ id: id as TableStakesPresetId, tai: i + 1, u, s })),
);

const payersOf = (p: HandPayout) => p.payers.map(({ role, players, centsEach }) => [role, players, centsEach]);

describe.each(CASES)('$id at $tai tai (u = $u¢, s = $s¢)', ({ id, tai, u, s }) => {
  const settle = (winMethod: 'discard' | 'selfDraw', rules: Partial<typeof DEFAULT_HOUSE_RULES> = {}) =>
    calculateQuickPayout(
      { tai, winMethod },
      { ...DEFAULT_TABLE_SETTINGS, stakesId: id, houseRules: { ...DEFAULT_HOUSE_RULES, shooterPay: true, ...rules } },
    );

  it('Shooter pay discard: the shooter pays 2u + s', () => {
    expect(payersOf(settle('discard'))).toEqual([
      ['shooter', 1, 2 * u + s],
      ['otherPlayers', 2, 0],
    ]);
  });

  it('everyone pays discard: the shooter pays s, the other two pay u each', () => {
    expect(payersOf(settle('discard', { shooterPay: false }))).toEqual([
      ['shooter', 1, s],
      ['otherPlayers', 2, u],
    ]);
  });

  it('self-draw: each opponent pays s', () => {
    expect(payersOf(settle('selfDraw'))).toEqual([['eachOpponent', 3, s]]);
  });
});

const withRules = (rules: Partial<typeof DEFAULT_HOUSE_RULES>): TableSettings => ({
  ...DEFAULT_TABLE_SETTINGS,
  houseRules: { ...DEFAULT_HOUSE_RULES, ...rules },
});

describe('House Rules that change who pays', () => {
  it('Shooter pay off (everyone pays): the shooter pays a double share and the other two pay a single share', () => {
    const payout = calculateQuickPayout({ tai: 3, winMethod: 'discard' }, withRules({ shooterPay: false }));

    expect(payout.winnerCollectsCents).toBe(800);
    expect(payout.payers).toEqual([
      { role: 'shooter', players: 1, centsEach: 400 },
      { role: 'otherPlayers', players: 2, centsEach: 200 },
    ]);
  });
});

const table = (overrides: Partial<TableSettings> = {}, rules: Partial<TableSettings['houseRules']> = {}): TableSettings => ({
  ...DEFAULT_TABLE_SETTINGS,
  ...overrides,
  houseRules: { ...DEFAULT_HOUSE_RULES, ...rules },
});

// At the default 50¢ / $1 stakes, x = 50¢ (1 tai, small) and 2x = $1 (1 tai, large)
describe('Instant Payouts in Quick tai', () => {
  it('none by default: nothing is itemised and the total is zero', () => {
    const payout = calculateQuickPayout({ tai: 3, winMethod: 'discard' });

    expect(payout.instantPayouts).toEqual([]);
    expect(payout.instantTotalCents).toBe(0);
  });

  it('exposed Gang: x from each opponent', () => {
    const payout = calculateQuickPayout({ tai: 3, winMethod: 'discard', instant: { exposedGang: 1 } });

    expect(payout.instantPayouts).toEqual([
      { kind: 'exposedGang', count: 1, totalCents: 150, payers: [{ role: 'eachOpponent', players: 3, centsEach: 50 }] },
    ]);
    expect(payout.instantTotalCents).toBe(150);
  });

  it('exposed Gang with "Exposed Gang: discarder pays" on: 3x from the discarder alone', () => {
    const payout = calculateQuickPayout(
      { tai: 3, winMethod: 'discard', instant: { exposedGang: 2 } },
      table({}, { gangDiscarderPays: true }),
    );

    expect(payout.instantPayouts).toEqual([
      { kind: 'exposedGang', count: 2, totalCents: 300, payers: [{ role: 'gangDiscarder', players: 1, centsEach: 300 }] },
    ]);
  });

  it('concealed Gang: 2x from each opponent', () => {
    const payout = calculateQuickPayout({ tai: 3, winMethod: 'discard', instant: { concealedGang: 1 } });

    expect(payout.instantPayouts).toEqual([
      { kind: 'concealedGang', count: 1, totalCents: 300, payers: [{ role: 'eachOpponent', players: 3, centsEach: 100 }] },
    ]);
  });

  it('animal or flower payout: 2x from each opponent, whatever An Yao 2× says', () => {
    const on = calculateQuickPayout({ tai: 3, winMethod: 'discard', instant: { bonusPayout: 1 } }, table({}, { anYaoDouble: true }));
    const off = calculateQuickPayout({ tai: 3, winMethod: 'discard', instant: { bonusPayout: 1 } }, table({}, { anYaoDouble: false }));

    expect(on.instantPayouts).toEqual([
      { kind: 'bonusPayout', count: 1, totalCents: 300, payers: [{ role: 'eachOpponent', players: 3, centsEach: 100 }] },
    ]);
    expect(off.instantPayouts).toEqual(on.instantPayouts);
  });

  it('An Yao: a payout held in the starting tiles pays double (4x from each opponent) when An Yao 2× is on', () => {
    const payout = calculateQuickPayout(
      { tai: 3, winMethod: 'discard', instant: { bonusPayoutAtStart: 1 } },
      table({}, { anYaoDouble: true }),
    );

    expect(payout.instantPayouts).toEqual([
      { kind: 'bonusPayoutAtStart', count: 1, totalCents: 600, payers: [{ role: 'eachOpponent', players: 3, centsEach: 200 }] },
    ]);
  });

  it('An Yao off: a payout held in the starting tiles is paid like any other', () => {
    const payout = calculateQuickPayout(
      { tai: 3, winMethod: 'discard', instant: { bonusPayoutAtStart: 1 } },
      table({}, { anYaoDouble: false }),
    );

    expect(payout.instantPayouts[0]?.payers).toEqual([{ role: 'eachOpponent', players: 3, centsEach: 100 }]);
  });

  it('multiples add up, itemised in a fixed order, and leave the Hand Payout alone', () => {
    const payout = calculateQuickPayout({ tai: 3, winMethod: 'discard', instant: { bonusPayout: 2, exposedGang: 1, concealedGang: 3 } });

    expect(payout.instantPayouts.map((i) => [i.kind, i.count, i.totalCents])).toEqual([
      ['exposedGang', 1, 150],
      ['concealedGang', 3, 900],
      ['bonusPayout', 2, 600],
    ]);
    expect(payout.instantTotalCents).toBe(1650);
    expect(payout.winnerCollectsCents).toBe(800);
  });

  it('are never capped by the Max tai: a capped hand still pays every bite', () => {
    const payout = calculateQuickPayout({ tai: 13, winMethod: 'selfDraw', instant: { concealedGang: 4 } });

    expect(payout.tai).toBe(5);
    expect(payout.instantTotalCents).toBe(4 * 300);
  });

  it('use the 1-tai amounts of the table stakes: San Liu Ban and Custom', () => {
    const sanLiuBan = calculateQuickPayout(
      { tai: 5, winMethod: 'discard', instant: { exposedGang: 1, concealedGang: 1 } },
      table({ stakesId: 'sanLiuBan' }),
    );
    expect(sanLiuBan.instantPayouts.map((i) => i.payers[0]?.centsEach)).toEqual([30, 60]);

    const custom = calculateQuickPayout(
      { tai: 1, winMethod: 'discard', instant: { bonusPayout: 1 } },
      table({ stakesId: 'custom', customStakes: { u: 300, s: 500 } }),
    );
    expect(custom.instantTotalCents).toBe(3 * 500);
  });

  it('ignores counts that are not whole positive numbers', () => {
    const payout = calculateQuickPayout({
      tai: 3,
      winMethod: 'discard',
      instant: { exposedGang: -2, concealedGang: Number.NaN, bonusPayout: 1.7 },
    });

    expect(payout.instantPayouts.map((i) => [i.kind, i.count])).toEqual([['bonusPayout', 1]]);
  });
});

describe('discardShares: what each player pays on a discard win at one tai step', () => {
  // 3 tai at 30¢ / 60¢ is 90¢ small, $1.50 large
  const step = { u: 90, s: 150 };

  it('Shooter pay on: the shooter pays for the whole table (2u + s) and the other two pay nothing', () => {
    expect(discardShares(step, { ...DEFAULT_HOUSE_RULES, shooterPay: true })).toEqual({ shooter: 330, otherPlayers: 0 });
  });

  it('everyone pays: the shooter pays the large amount (s) and the other two the small amount (u)', () => {
    expect(discardShares(step, { ...DEFAULT_HOUSE_RULES, shooterPay: false })).toEqual({ shooter: 150, otherPlayers: 90 });
  });

  it('is what calculateQuickPayout charges, so a table and a payout can never disagree', () => {
    for (const shooterPay of [true, false]) {
      const rules = { ...DEFAULT_HOUSE_RULES, shooterPay };
      const settings = { ...DEFAULT_TABLE_SETTINGS, stakesId: 'sanLiuBan' as const, houseRules: rules };
      const payout = calculateQuickPayout({ tai: 3, winMethod: 'discard' }, settings);
      const shares = discardShares(step, rules);

      expect(payout.payers.map((p) => p.centsEach)).toEqual([shares.shooter, shares.otherPlayers]);
    }
  });
});

describe('What the winner collects in all', () => {
  const payout = { winnerCollectsCents: 800, instantTotalCents: 300 };

  it('is the hand payout, with the instant payouts when they are being added', () => {
    expect(totalCollected(payout, true)).toBe(1100);
    expect(totalCollected(payout, false)).toBe(800);
  });
});
