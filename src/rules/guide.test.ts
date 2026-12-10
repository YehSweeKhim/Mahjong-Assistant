// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TABLE_SETTINGS,
  evaluateHand,
  GUIDE_ENTRIES,
  guideEntry,
  tilesFromCode,
  WAYS_TO_WIN,
  type GuideEntry,
  type TileId,
} from '@/rules';

/** Score a Guide example the way the calculator would, with the default table */
function scoreExample({ example }: GuideEntry) {
  const groups = tilesFromCode(example?.tiles ?? '');
  const tiles = groups.flat();
  return evaluateHand(
    {
      tiles,
      winningTile: example?.winningTile ?? (tiles.at(-1) as TileId | undefined),
      winMethod: example?.winMethod ?? 'discard',
      seatWind: example?.seatWind ?? 'west',
      roundWind: example?.roundWind ?? 'east',
      bonus: { tiles: example?.bonus ?? [], robbedFlower: example?.robbedFlower },
      declared: example?.declared ?? [],
      robbedGang: example?.robbedGang,
    },
    // A table that plays Seven Pairs, so that its example has something to score
    { ...DEFAULT_TABLE_SETTINGS, houseRules: { ...DEFAULT_TABLE_SETTINGS.houseRules, sevenPairs: true } },
  );
}

describe('the Guide catalog', () => {
  it('has one entry per rule id, in the four categories', () => {
    const ids = GUIDE_ENTRIES.map((e) => e.ruleId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(GUIDE_ENTRIES.every((e) => ['winning', 'bonus', 'howToPlay', 'tips'].includes(e.category))).toBe(true);
    expect(guideEntry('ping-hu')?.name).toBe('Ping Hu');
    expect(guideEntry('no-such-rule')).toBeUndefined();
  });

  it('lists the ways to win easiest and most common first, rare limit hands last', () => {
    const ids = WAYS_TO_WIN.map((e) => e.ruleId);
    // every way to win, once
    expect([...ids].sort()).toEqual(
      GUIDE_ENTRIES.filter((e) => e.category === 'winning' || e.category === 'bonus')
        .map((e) => e.ruleId)
        .sort(),
    );
    expect(ids.slice(0, 4)).toEqual(['dragon-pong', 'seat-flower', 'animal', 'zi-mo']);
    const before = (a: string, b: string) => expect(ids.indexOf(a), `${a} before ${b}`).toBeLessThan(ids.indexOf(b));
    before('ping-hu', 'full-colour');
    before('half-colour', 'seven-pairs');
    before('pongpong-hu', 'three-great-scholars');
    before('seven-pairs', 'thirteen-wonders');
    expect(ids.slice(-3)).toEqual(['eighteen-arhats', 'eight-flowers', 'robbed-flower']);
  });

  it('gives every entry a badge, a summary and a Watch out tip', () => {
    for (const e of GUIDE_ENTRIES) {
      expect(e.badge, e.ruleId).toMatch(/\S/);
      expect(e.summary, e.ruleId).toMatch(/\S/);
      expect(e.watchOut, e.ruleId).toMatch(/\S/);
    }
  });

  it('has an entry for every tai line the scoring code can produce', () => {
    // Every `ruleId: '...'` in the code that scores a hand must be explained in the Guide
    const sources = import.meta.glob(['./bonus.ts', './hand/*.ts', '!./hand/*.test.ts'], { query: '?raw', import: 'default', eager: true });
    const emitted = new Set(
      Object.values(sources).flatMap((source) => [...String(source).matchAll(/ruleId: '([a-z-]+)'/g)].map((m) => m[1] as string)),
    );

    expect(emitted.size).toBeGreaterThan(20);
    expect([...emitted].filter((id) => !guideEntry(id))).toEqual([]);
  });

  // What a hand can't be built without: these come with the rule, so its example scores them too
  const COMES_WITH: Record<string, string[]> = {
    'half-terminals': ['pongpong-hu'],
    terminals: ['pongpong-hu'],
    'four-lesser-blessings': ['half-colour'],
    'four-great-blessings': ['half-colour'],
    'men-qing': ['zi-mo'],
    'all-animals': ['animal'],
  };

  it.each(GUIDE_ENTRIES.filter((e) => e.example).map((e) => [e.ruleId, e] as const))(
    '%s: the example loads that hand and nothing else on top',
    (_, entry) => {
      const result = scoreExample(entry);
      if (result.status !== 'win') throw new Error('not a win');
      const allowed = [entry.ruleId, ...(COMES_WITH[entry.ruleId] ?? [])];

      expect(result.taiLines.map((l) => l.ruleId).filter((id) => !allowed.includes(id))).toEqual([]);
    },
  );

  describe('every example is a hand that scores as its entry says', () => {
    const winning = GUIDE_ENTRIES.filter((e) => e.example);

    it('has examples for the hands', () => {
      expect(winning.length).toBeGreaterThan(18);
      expect(GUIDE_ENTRIES.filter((e) => e.category === 'winning').every((e) => e.example)).toBe(true);
    });

    it.each(winning.map((e) => [e.ruleId, e] as const))('%s', (_, entry) => {
      const result = scoreExample(entry);

      expect(result.status, `${entry.name}: ${result.status === 'notAWin' ? result.message : ''}`).toBe('win');
      if (result.status !== 'win') return;
      const line = result.taiLines.find((l) => l.ruleId === entry.ruleId);
      expect(line, `${entry.name} is among ${result.taiLines.map((l) => l.ruleId).join(', ')}`).toBeDefined();
      // A fixed value must match what the scoring pays; the rest is worth the table limit or depends on the table
      if (entry.tai !== undefined) expect(line?.tai).toBe(entry.tai);
      // The Guide calls it what the tai line calls it (a line may add which tile: "Dragon Pong (中)"). An animal line is named after the animal
      if (entry.ruleId !== 'animal') expect(line?.name.startsWith(entry.name), `${line?.name} should start with ${entry.name}`).toBe(true);
    });
  });

  it('tags as house rules only the two that published Singapore rules call optional, each with a switch in Table settings', () => {
    const houseRules = GUIDE_ENTRIES.filter((e) => e.houseRule).map((e) => e.ruleId);
    expect(houseRules.sort()).toEqual(['men-qing', 'seven-pairs']);
  });

  it("makes Ping Hu's two-sided wait on a discard something to know up front, as the standard rule it is", () => {
    const entry = guideEntry('ping-hu');
    expect(entry?.mustKnow).toMatch(/two sides/i);
    expect(entry?.houseRule).toBeFalsy();
  });
});
