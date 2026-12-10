// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { DEFAULT_TABLE_SETTINGS, evaluateHand, type DeclaredSet, type TileId } from '@/rules';
import { tiles, win } from '@/test/hands';

describe('evaluateHand', () => {
  it('scores +1 tai for each dragon Pong, settled with the active stakes', () => {
    const result = win('123m 456p EE CCC FFF');

    expect(result.status).toBe('win');
    if (result.status !== 'win') return;
    expect(result.tai).toBe(2);
    expect(result.taiLines).toEqual([
      { name: 'Dragon Pong (中)', tai: 1, ruleId: 'dragon-pong' },
      { name: 'Dragon Pong (發)', tai: 1, ruleId: 'dragon-pong' },
    ]);
    // 2 tai at 50¢ / $1, Shooter pay: 2 × $1 + $2
    expect(result.payout.winnerCollectsCents).toBe(400);
  });

  it('settles with the win method: a dragon Pong self-drawn is 3 tai with Zi Mo and Men Qing', () => {
    const result = win('123m 456p 789s EE PPP', 'selfDraw');

    // 3 tai self-draw at 50¢ / $1: $4 from each of 3
    expect(result.status === 'win' && result.payout.winnerCollectsCents).toBe(1200);
  });

  it('a hand scoring 0 tai is not a win (chicken hand)', () => {
    const result = win('123m 456p 789s EEE SS');

    expect(result).toEqual({
      status: 'notAWin',
      reason: 'noTai',
      message: 'This hand scores 0 tai (a chicken hand, 鸡胡). Your table needs at least 1 tai to win.',
    });
  });

  it('17 tiles (five sets and a pair) are not a win, even when the sets would score', () => {
    const t = tiles('123m 456p 789s EEE SSS CC');
    const result = evaluateHand(
      { tiles: t, winningTile: t.at(-1) as TileId, winMethod: 'discard', seatWind: 'south', roundWind: 'south' },
      DEFAULT_TABLE_SETTINGS,
    );

    expect(result.status === 'notAWin' && result.reason).toBe('noSets');
  });

  it('tiles that are not four sets and a pair say to check for a wrong tile tile', () => {
    const result = win('124m 456p 789s EEE CC');

    expect(result).toEqual({
      status: 'notAWin',
      reason: 'noSets',
      message: "These 14 tiles don't make four sets and a pair. Did you tap a wrong tile?",
    });
  });
});

describe('evaluateHand with bonus tiles', () => {
  const RED = ['flower-red-1', 'flower-red-2', 'flower-red-3', 'flower-red-4'] as const;
  const BLUE = ['flower-blue-1', 'flower-blue-2', 'flower-blue-3', 'flower-blue-4'] as const;
  // 123m 456p 789s EEE SS scores 0 tai on its own (a chicken hand)
  const CHICKEN = '123m 456p 789s EEE SS';
  const evaluate = (
    code: string,
    bonus: Parameters<typeof evaluateHand>[0]['bonus'],
    overrides: Partial<Parameters<typeof evaluateHand>[0]> = {},
    settings = DEFAULT_TABLE_SETTINGS,
  ) => {
    const t = tiles(code);
    return evaluateHand(
      { tiles: t, winningTile: t.at(-1) as TileId, winMethod: 'discard', seatWind: 'south', roundWind: 'west', bonus, ...overrides },
      settings,
    );
  };

  it("adds the bonus tiles' tai lines to the hand's, so a chicken hand with your flower is a 1-tai win", () => {
    const result = evaluate(CHICKEN, { tiles: ['flower-red-2'] });

    expect(result.status).toBe('win');
    if (result.status !== 'win') return;
    expect(result.tai).toBe(1);
    expect(result.taiLines).toEqual([{ name: 'Your Flower (Red 2)', tai: 1, ruleId: 'seat-flower' }]);
  });

  it('a chicken hand with only off-seat flowers is still not a win', () => {
    expect(evaluate(CHICKEN, { tiles: ['flower-red-1', 'flower-blue-3'] }).status).toBe('notAWin');
  });

  it("adds up with the hand's own tai and is capped at the table's Max tai, keeping the uncapped total", () => {
    // two dragon pongs (2) + four animals (5) = 7, capped at 5
    const result = evaluate('123m 456p EE CCC FFF', { tiles: ['animal-cat', 'animal-rat', 'animal-rooster', 'animal-centipede'] });

    expect(result.status === 'win' && [result.uncappedTai, result.tai]).toEqual([7, 5]);
  });

  it('settles Bonus Tile Instant Payouts beside the hand, uncapped, and adds them to the payout', () => {
    const result = evaluate('123m 456p EE CCC FFF', { tiles: ['animal-cat', 'animal-rat'] });

    expect(result.status).toBe('win');
    if (result.status !== 'win') return;
    // Cat + Rat: 2x ($1.00) from each of three
    expect(result.payout.instantPayouts.map((p) => [p.kind, p.totalCents])).toEqual([['catRat', 300]]);
    expect(result.payout.instantTotalCents).toBe(300);
    // the hand itself: 4 tai (2 dragons + 2 animals) at 50¢ / $1, Shooter pay: 2 × $4 + $8 = $16
    expect(result.payout.winnerCollectsCents).toBe(1600);
  });

  it('doubles those payouts with An Yao 2× when held in the starting tiles', () => {
    const result = evaluate('123m 456p EE CCC FFF', { tiles: ['animal-cat', 'animal-rat'], heldAtStart: true });

    expect(result.status === 'win' && result.payout.instantTotalCents).toBe(600);
  });

  describe('the instant flower win', () => {
    it('all 8 flowers win at the Max tai with no other tiles at all', () => {
      const result = evaluate('', { tiles: [...RED, ...BLUE] }, { winningTile: undefined });

      expect(result.status).toBe('win');
      if (result.status !== 'win') return;
      expect(result.reading).toBeNull();
      expect([result.tai, result.uncappedTai]).toEqual([5, 5]);
      expect(result.taiLines).toEqual([{ name: 'Eight Flowers (八花)', tai: 5, ruleId: 'eight-flowers' }]);
      // 5 tai at 50¢ / $1, Shooter pay: 2 × $8 + $16 = $32
      expect(result.payout.winnerCollectsCents).toBe(3200);
    });

    it("wins at the table's own Max tai", () => {
      const result = evaluate('', { tiles: [...RED, ...BLUE] }, {}, { ...DEFAULT_TABLE_SETTINGS, maxTai: 8 });

      expect(result.status === 'win' && result.tai).toBe(8);
    });

    it("still pays the flowers' Instant Payouts: all four pairs and both sets", () => {
      const result = evaluate('', { tiles: [...RED, ...BLUE] }, { seatWind: 'south' });

      expect(result.status === 'win' && result.payout.instantPayouts.map((p) => p.kind)).toEqual([
        'flowerPair',
        'flowerPair',
        'flowerPair',
        'flowerPair',
        'flowerSet',
        'flowerSet',
      ]);
    });

    it('7 flowers with a robbed 8th also win at the Max tai, and 7 without it need a hand', () => {
      const seven = [...RED, 'flower-blue-1', 'flower-blue-2', 'flower-blue-3'] as const;
      const robbed = evaluate('', { tiles: [...seven], robbedFlower: true });
      expect(robbed.status === 'win' && robbed.taiLines[0]?.name).toBe('Seven Flowers and a Robbed Flower (抢花)');

      expect(evaluate('', { tiles: [...seven] }).status).toBe('incomplete');
    });

    it('an unfinished hand with fewer flowers does not win', () => {
      expect(evaluate('123m 456p', { tiles: [...RED] }).status).toBe('incomplete');
    });
  });
});

describe('evaluateHand with declared sets', () => {
  const RED_PONG: DeclaredSet = { kind: 'pong', tile: 'dragon-red' };
  // 11 concealed tiles: three chis (1-2-3 char, 4-5-6 circle, 7-8-9 bamboo) and a pair of green dragons
  const ELEVEN = '123m 456p 789s FF';
  const evaluate = (
    code: string,
    declared: DeclaredSet[],
    overrides: Partial<Parameters<typeof evaluateHand>[0]> = {},
    settings = DEFAULT_TABLE_SETTINGS,
  ) => {
    const t = tiles(code);
    return evaluateHand(
      { tiles: t, winningTile: t.at(-1) as TileId, winMethod: 'discard', seatWind: 'west', roundWind: 'west', declared, ...overrides },
      settings,
    );
  };

  it('locks a declared Pong in as a set: 11 concealed tiles and a dragon Pong score 1 tai', () => {
    const result = evaluate(ELEVEN, [RED_PONG]);

    expect(result.status).toBe('win');
    if (result.status !== 'win') return;
    expect(result.taiLines).toEqual([{ name: 'Dragon Pong (中)', tai: 1, ruleId: 'dragon-pong' }]);
    expect(result.reading?.sets).toHaveLength(4);
  });

  it('locks a declared Chi in as a Chi, so the hand it completes is not all Pongs', () => {
    // a chi 3-4-5 circles declared, plus pongs of the other three sets and a pair
    const result = evaluate('111m 999s EEE CC', [{ kind: 'chi', tile: 'circle-3' }]);

    expect(result.status === 'win' && result.taiLines.map((l) => l.name)).not.toContain('Pongpong Hu (对对胡)');
  });

  it('scores a pong-only hand with a declared Pong and a Gang as Pongpong Hu', () => {
    const result = evaluate('111m 999s CC', [RED_PONG, { kind: 'gang', tile: 'wind-north' }]);

    expect(result.status === 'win' && result.taiLines.map((l) => l.name)).toContain('Pongpong Hu (对对胡)');
  });

  it('a Gang scores as its Pong and adds 0 tai of its own', () => {
    const asPong = evaluate(ELEVEN, [RED_PONG]);
    const asGang = evaluate(ELEVEN, [{ kind: 'gang', tile: 'dragon-red' }]);
    const asConcealedGang = evaluate(ELEVEN, [{ kind: 'concealedGang', tile: 'dragon-red' }]);

    expect([asGang, asConcealedGang].map((r) => r.status === 'win' && r.tai)).toEqual([1, 1]);
    expect(asGang.status === 'win' && asGang.taiLines).toEqual(asPong.status === 'win' ? asPong.taiLines : []);
  });

  it('needs 14 concealed tiles less 3 for each declared set', () => {
    expect(evaluate(ELEVEN, []).status).toBe('incomplete'); // 11 tiles and nothing declared
    expect(evaluate('123m 456p 789s EEE FF', [RED_PONG]).status).toBe('notAWin'); // 14 tiles with a set declared
  });

  it('says how many tiles to expect when the count is wrong', () => {
    const result = evaluate('123m 456p 789s EEE FF', [RED_PONG]);

    expect(result.status === 'notAWin' && result.message).toMatch(/These 14 tiles don't make three sets and a pair/);
  });

  it('suggests the Gang buttons when a hand holds four of one tile and is not a win', () => {
    // 1111m is a gang tapped in as four tiles
    const result = evaluate('1111m 456p 789s EE FF', []);

    expect(result.status === 'notAWin' && result.message).toMatch(/Gang or Concealed Gang/);
  });

  describe('Gang Instant Payouts', () => {
    it('a concealed Gang pays 2x from each of the three opponents', () => {
      const result = evaluate(ELEVEN, [{ kind: 'concealedGang', tile: 'dragon-red' }]);

      // 2x is $1.00 at 50¢ / $1
      expect(result.status === 'win' && result.payout.instantPayouts).toEqual([
        { kind: 'concealedGang', count: 1, totalCents: 300, payers: [{ role: 'eachOpponent', players: 3, centsEach: 100 }] },
      ]);
    });

    it('an exposed Gang pays x from each opponent', () => {
      const result = evaluate(ELEVEN, [{ kind: 'gang', tile: 'dragon-red' }]);

      expect(result.status === 'win' && result.payout.instantPayouts).toEqual([
        { kind: 'exposedGang', count: 1, totalCents: 150, payers: [{ role: 'eachOpponent', players: 3, centsEach: 50 }] },
      ]);
    });

    it('an exposed Gang is 3x from the discarder alone under the gang-discarder house rule', () => {
      const settings = { ...DEFAULT_TABLE_SETTINGS, houseRules: { ...DEFAULT_TABLE_SETTINGS.houseRules, gangDiscarderPays: true } };
      const result = evaluate(ELEVEN, [{ kind: 'gang', tile: 'dragon-red' }], {}, settings);

      expect(result.status === 'win' && result.payout.instantPayouts[0]?.payers).toEqual([
        { role: 'gangDiscarder', players: 1, centsEach: 150 },
      ]);
    });

    it('a Pong and a Chi pay nothing', () => {
      const result = evaluate(ELEVEN, [RED_PONG]);

      expect(result.status === 'win' && result.payout.instantPayouts).toEqual([]);
    });

    it('counts each kind of Gang, itemised in the usual order, so two Gangs of different kinds pay both', () => {
      // 8 concealed tiles: two chis and a pair of norths, with a concealed gang of reds and an exposed gang of greens declared
      const result = evaluate('456p 789s NN', [
        { kind: 'concealedGang', tile: 'dragon-red' },
        { kind: 'gang', tile: 'dragon-green' },
      ]);

      expect(result.status === 'win' && result.payout.instantPayouts.map((p) => [p.kind, p.totalCents])).toEqual([
        ['exposedGang', 150],
        ['concealedGang', 300],
      ]);
      expect(result.status === 'win' && result.payout.instantTotalCents).toBe(450);
    });

    it('are uncapped and add to what the winner collects beside the hand', () => {
      const result = evaluate(ELEVEN, [{ kind: 'concealedGang', tile: 'dragon-red' }]);

      expect(result.status === 'win' && result.payout.instantTotalCents).toBe(300);
    });
  });
});

describe('All four winds declared, and the pair makes it bigger still', () => {
  const winds = (kind: 'pong' | 'gang'): DeclaredSet[] =>
    (['wind-east', 'wind-south', 'wind-west', 'wind-north'] as const).map((tile) => ({ kind, tile }));
  const score = (declared: DeclaredSet[], pair: string, maxTai: 5 | 6 | 8 | 10 | 13) => {
    const held = pair ? tiles(pair) : [];
    const result = evaluateHand(
      { tiles: held, winningTile: held.at(-1), winMethod: 'selfDraw', seatWind: 'east', roundWind: 'east', declared },
      { ...DEFAULT_TABLE_SETTINGS, maxTai },
    );
    return result.status === 'win' ? [result.taiLines.map((line) => line.name).join(), result.tai] : result.status;
  };

  it.each([5, 6, 8, 10, 13] as const)('a dragon pair makes it All Honours, paying the table limit of %i tai', (maxTai) => {
    expect(score(winds('pong'), 'CC', maxTai)).toEqual(['All Honours', maxTai]);
  });

  it.each([5, 13] as const)('four Gangs and any pair make it Eighteen Arhats, paying the table limit of %i tai', (maxTai) => {
    expect(score(winds('gang'), '11m', maxTai)).toEqual(['Eighteen Arhats', maxTai]);
  });

  it('still wins on the fourth wind alone, or with an ordinary pair, at 5 tai', () => {
    expect(score(winds('pong'), '', 13)).toEqual(['Four Great Blessings', 5]);
    expect(score(winds('pong'), '11m', 13)).toEqual(['Four Great Blessings', 5]);
  });
});

describe('A hand that is not finished', () => {
  const score = (code: string, extra: Partial<Parameters<typeof evaluateHand>[0]> = {}) => {
    const held = code ? tiles(code) : [];
    return evaluateHand({ tiles: held, winningTile: held.at(-1), winMethod: 'discard', seatWind: 'west', roundWind: 'west', ...extra });
  };

  it.each([
    ['no tiles at all', ''],
    ['13 of the 14 tiles', '123m 456p 789s EEE C'],
  ])('is incomplete with %s', (_, code) => {
    expect(score(code)).toEqual({ status: 'incomplete' });
  });

  it('is incomplete with every tile in but no winning tile picked', () => {
    expect(score('123m 456p 789s EEE CC', { winningTile: undefined })).toEqual({ status: 'incomplete' });
  });

  it('counts the declared sets towards a finished hand', () => {
    const declared: DeclaredSet[] = [{ kind: 'pong', tile: 'dragon-red' }];

    expect(score('123m 456p 789s E', { declared }).status).toBe('incomplete');
    expect(score('123m 456p 789s EE', { declared }).status).toBe('win');
  });
});
