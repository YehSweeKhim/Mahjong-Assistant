// The Guide's catalog: every hand and rule the calculator scores, in the words players use, keyed by the
// rule id on the tai lines. Pure data. A test scores every example, so a value here can't drift from the code.

import type { BonusTileId } from './bonus';
import type { DeclaredSet } from './hand/declaredSets';
import type { WinMethod } from './settlement';
import type { Wind } from './tiles';
import type { TileId } from './tiles';

/** `winning` and `bonus` are the ways to earn tai; `howToPlay` and `tips` are read before playing */
export type GuideCategory = 'winning' | 'bonus' | 'howToPlay' | 'tips';

/** A hand that shows the rule, laid out so the calculator can load it as it is. */
export interface GuideExample {
  /** The concealed tiles as a tile code ("123m 99p EEE"); each group is shown as a set */
  tiles?: string;
  declared?: DeclaredSet[];
  bonus?: BonusTileId[];
  /** The tile that won the hand: the last in `tiles` unless said */
  winningTile?: TileId;
  winMethod?: WinMethod;
  /** West unless said, which no example pongs, so winds only score where an example says so */
  seatWind?: Wind;
  /** East unless said */
  roundWind?: Wind;
  robbedFlower?: boolean;
  robbedGang?: boolean;
}

export interface GuideEntry {
  /** The rule id on the tai line this explains */
  ruleId: string;
  category: GuideCategory;
  /** The hand's name in Title Case */
  name: string;
  /** What players call it, in Chinese */
  localTerm?: string;
  /** What it is worth, as shown: "4 tai", "+1 tai", "table limit" */
  badge: string;
  /** The tai it adds, where that is a fixed number; tests hold it to what the scoring pays */
  tai?: number;
  /**
   * Optional: published rules say tables choose whether to play it, and Table settings has its switch. Only Seven
   * Pairs and Men Qing, checked against singaporemahjongclub.com/scoring-guide and singaporemahjong.com/rules
   */
  houseRule?: boolean;
  /** A condition that can stop you getting the hand: shown on the card without opening it */
  mustKnow?: string;
  summary: string;
  watchOut: string;
  example?: GuideExample;
}

const WEST_FLOWER: BonusTileId = 'flower-red-3';
const ALL_FLOWERS: BonusTileId[] = [
  'flower-red-1',
  'flower-red-2',
  'flower-red-3',
  'flower-red-4',
  'flower-blue-1',
  'flower-blue-2',
  'flower-blue-3',
  'flower-blue-4',
];
const ANIMALS: BonusTileId[] = ['animal-cat', 'animal-rat', 'animal-rooster', 'animal-centipede'];
// A hand that scores nothing by itself, to show a rule that adds to a hand: one dragon pong
const DRAGON_PONG_HAND = '123m 456p 789s EE CCC';
// Worth nothing by itself (the pong of 2s stops it being Ping Hu), so a bonus added to it is all that scores
const PLAIN_HAND = '123m 456p 789s 222s 55p';

/** The Guide, in reading order: the hands that win, then how tai are counted, then tips. */
export const GUIDE_ENTRIES: readonly GuideEntry[] = [
  // ---- Winning hands
  {
    ruleId: 'ping-hu',
    category: 'winning',
    name: 'Ping Hu',
    localTerm: '平胡',
    badge: '4 tai',
    tai: 4,
    mustKnow:
      'To win with someone’s discard, you must be waiting on two sides, like holding 4-5, where either a 3 or a 6 wins. If you draw the tile yourself, this doesn’t matter.',
    summary: 'Make four Chis (runs like 3-4-5) and a pair, with no flowers or animals. The pair can’t be a dragon or your seat’s wind.',
    watchOut: 'If you get any flower or animal, it becomes Smelly Ping Hu, worth only 1 tai.',
    example: { tiles: '234m 456p 678s 345s 55p', winningTile: 'char-4' },
  },
  {
    ruleId: 'smelly-ping-hu',
    category: 'winning',
    name: 'Smelly Ping Hu',
    localTerm: '臭平胡',
    badge: '1 tai',
    tai: 1,
    summary: 'A Ping Hu hand (four Chis and a pair), but you also drew a flower or an animal, so it’s worth much less.',
    watchOut: 'You still get tai for each animal, and for a flower with your seat’s number.',
    example: { tiles: '234m 456p 678s 345s 55p', winningTile: 'char-4', bonus: ['flower-red-1'] },
  },
  {
    ruleId: 'pongpong-hu',
    category: 'winning',
    name: 'Pongpong Hu',
    localTerm: '对对胡',
    badge: '2 tai',
    tai: 2,
    summary: 'Make four Pongs (or Gangs) and a pair, with no Chis at all.',
    watchOut: 'If you drew the tiles for all four Pongs yourself, it may be Hidden Treasure instead, which pays much more.',
    example: { tiles: '111m 555p 999s NNN SS', winningTile: 'wind-north' },
  },
  {
    ruleId: 'half-colour',
    category: 'winning',
    name: 'Half Colour',
    localTerm: '混一色',
    badge: '2 tai',
    tai: 2,
    summary: 'All your tiles are from one suit (Characters, Circles or Bamboos), mixed with some winds or dragons.',
    watchOut: 'A Pong of dragons or of your wind still earns its own tai on top, up to your table’s limit.',
    example: { tiles: '123m 456m 789m NNN SS' },
  },
  {
    ruleId: 'full-colour',
    category: 'winning',
    name: 'Full Colour',
    localTerm: '清一色',
    badge: '4 tai',
    tai: 4,
    summary: 'All 14 tiles are from one suit (Characters, Circles or Bamboos), with no winds or dragons.',
    watchOut: 'If your sets are all Chis, you get Ping Hu as well: 8 tai in total, up to your table’s limit.',
    example: { tiles: '123m 456m 789m 234m 55m' },
  },
  {
    ruleId: 'half-terminals',
    category: 'winning',
    name: "Half 1's & 9's",
    localTerm: '混幺九',
    badge: '2 tai',
    tai: 2,
    summary: 'Use only 1s, 9s, winds and dragons: no tiles from 2 to 8.',
    watchOut: 'You can’t make a Chi with these, so your sets are all Pongs and you get Pongpong Hu’s 2 tai as well.',
    example: { tiles: '111m 999p NNN SSS WW', winningTile: 'wind-south' },
  },
  {
    ruleId: 'terminals',
    category: 'winning',
    name: "1's & 9's",
    localTerm: '清幺九',
    badge: '4 tai',
    tai: 4,
    summary: 'Use only 1s and 9s: no tiles from 2 to 8, and no winds or dragons.',
    watchOut: 'Your sets are all Pongs, so you get Pongpong Hu’s 2 tai as well.',
    example: { tiles: '111m 999m 111p 999s 11s', winningTile: 'bamboo-9' },
  },
  {
    ruleId: 'dragon-pong',
    category: 'winning',
    name: 'Dragon Pong',
    localTerm: '箭刻',
    badge: '1 tai',
    tai: 1,
    summary: 'Collect three of the same dragon: red 中, green 發 or white 白.',
    watchOut: 'Each dragon Pong is 1 tai. If you have two of them and a pair of the third dragon, that’s Three Lesser Scholars instead.',
    example: { tiles: DRAGON_PONG_HAND, winningTile: 'dragon-red' },
  },
  {
    ruleId: 'three-lesser-scholars',
    category: 'winning',
    name: 'Three Lesser Scholars',
    localTerm: '小三元',
    badge: '2 tai',
    tai: 2,
    summary: 'Make Pongs of two dragons, and use the third dragon as your pair.',
    watchOut: 'It’s 2 tai in total: your two dragon Pongs don’t score again on top.',
    example: { tiles: '123m 456p CCC FFF PP', winningTile: 'dragon-green' },
  },
  {
    ruleId: 'three-great-scholars',
    category: 'winning',
    name: 'Three Great Scholars',
    localTerm: '大三元',
    badge: '5 tai',
    tai: 5,
    summary: 'Make a Pong of each of the three dragons: red 中, green 發 and white 白.',
    watchOut: 'It’s 5 tai for all three together, not 1 tai each. Bonuses like Pongpong Hu still add on top.',
    example: { tiles: '123m CCC FFF PPP 55p', winningTile: 'dragon-white' },
  },
  {
    ruleId: 'seat-wind',
    category: 'winning',
    name: 'Seat Wind',
    localTerm: '门风',
    badge: '1 tai',
    tai: 1,
    summary: 'Make a Pong of your own wind: the one for your seat (East 東, South 南, West 西 or North 北).',
    watchOut: 'Set your seat on the Compass first. If your wind is also the round’s wind, it counts twice: 2 tai.',
    example: { tiles: '123m 456p 789s WWW CC', winningTile: 'wind-west' },
  },
  {
    ruleId: 'round-wind',
    category: 'winning',
    name: 'Round Wind',
    localTerm: '圈风',
    badge: '1 tai',
    tai: 1,
    summary: 'Each round of the game has a wind, starting with East. Make a Pong of it: this works whatever your seat is.',
    watchOut: 'When a new round starts, tap the middle of the Compass to change the round’s wind.',
    example: { tiles: '123m 456p 789s EEE CC', winningTile: 'wind-east' },
  },
  {
    ruleId: 'seven-pairs',
    category: 'winning',
    name: 'Seven Pairs',
    localTerm: '七对子',
    badge: '2 tai',
    tai: 2,
    houseRule: true,
    mustKnow:
      'All seven pairs must be different (four of the same tile isn’t two pairs), and you can’t have claimed anyone’s discard for a Chi, Pong or Gang.',
    summary: 'Win with seven pairs, instead of the usual four sets and a pair.',
    watchOut: 'This is a house rule, so check your table plays it. You can switch it on or off in Table settings.',
    example: { tiles: '11m 33m 55p 77p 99s 22s EE' },
  },
  {
    ruleId: 'thirteen-wonders',
    category: 'winning',
    name: 'Thirteen Wonders',
    localTerm: '十三幺',
    badge: '13 tai',
    tai: 13,
    summary:
      'Collect all 13 of these: the 1 and 9 of each suit, the four winds and the three dragons. Then one more of any of them, as your pair.',
    watchOut: 'It’s worth 13 tai. If your table’s limit is lower, you get the limit, and the card shows “capped from 13”.',
    example: { tiles: '119m 19p 19s ESWNCFP' },
  },
  {
    ruleId: 'four-great-blessings',
    category: 'winning',
    name: 'Four Great Blessings',
    localTerm: '大四喜',
    badge: '5 tai',
    tai: 5,
    summary: 'Make a Pong (or Gang) of each of the four winds.',
    watchOut:
      'You win as soon as your fourth wind Pong is laid down. With a dragon pair, or four Gangs, it pays your table’s limit instead.',
    example: { tiles: 'EEE SSS WWW 55m NNN', winningTile: 'wind-north' },
  },
  {
    ruleId: 'four-lesser-blessings',
    category: 'winning',
    name: 'Four Lesser Blessings',
    localTerm: '小四喜',
    badge: '2 tai',
    tai: 2,
    summary: 'Make Pongs of three winds, and use the fourth wind as your pair.',
    watchOut: 'It’s 2 tai in total: your seat’s wind and the round’s wind don’t score again on top.',
    example: { tiles: 'EEE SSS WWW 123m NN' },
  },
  {
    ruleId: 'hidden-treasure',
    category: 'winning',
    name: 'Hidden Treasure',
    localTerm: '四暗刻',
    badge: 'table limit',
    mustKnow:
      'You can win with someone’s discard only if it completes your pair. If it would complete a Pong, you have to draw that tile yourself.',
    summary:
      'Make four Pongs and a pair, drawing the tiles for every Pong yourself instead of claiming discards. A concealed Gang counts too.',
    watchOut: 'It pays your table’s limit, so there’s nothing to add on top.',
    example: { tiles: '111m 222p 333s 444m 55p', winMethod: 'selfDraw' },
  },
  {
    ruleId: 'all-honours',
    category: 'winning',
    name: 'All Honours',
    localTerm: '字一色',
    badge: 'table limit',
    summary: 'Use only winds and dragons.',
    watchOut: 'It already pays your table’s limit, so flowers and animals add nothing.',
    example: { tiles: 'EEE SSS CCC FFF NN' },
  },
  {
    ruleId: 'eighteen-arhats',
    category: 'winning',
    name: 'Eighteen Arhats',
    localTerm: '十八罗汉',
    badge: 'table limit',
    summary: 'Make four Gangs (four of the same tile) and a pair.',
    watchOut: 'You also get paid instantly for each Gang.',
    example: {
      tiles: '99s',
      declared: [
        { kind: 'gang', tile: 'char-1' },
        { kind: 'gang', tile: 'circle-5' },
        { kind: 'concealedGang', tile: 'bamboo-3' },
        { kind: 'concealedGang', tile: 'wind-east' },
      ],
    },
  },
  {
    ruleId: 'eight-flowers',
    category: 'winning',
    name: 'Eight Flowers',
    localTerm: '八花',
    badge: 'table limit',
    summary: 'Collect all eight flowers and you win instantly.',
    watchOut: 'Your other tiles don’t matter, and you get your table’s limit.',
    example: { bonus: ALL_FLOWERS },
  },
  {
    ruleId: 'robbed-flower',
    category: 'winning',
    name: 'Seven Flowers and a Robbed Flower',
    localTerm: '抢花',
    badge: 'table limit',
    summary: 'You have seven flowers, and another player draws the eighth. Take it from them and you win.',
    watchOut: 'Once you have seven, switch on “I robbed the 8th flower”.',
    example: { bonus: ALL_FLOWERS.slice(0, 7), robbedFlower: true },
  },

  // ---- Bonus tai, then how to play
  {
    ruleId: 'zi-mo',
    category: 'bonus',
    name: 'Zi Mo',
    localTerm: '自摸',
    badge: '+1 tai',
    tai: 1,
    summary: 'Draw your winning tile yourself from the wall, instead of winning with someone’s discard.',
    watchOut: 'All three players pay you, not just the one who threw a tile.',
    example: { tiles: '123m 456p 789s 55p', declared: [{ kind: 'pong', tile: 'bamboo-2' }], winMethod: 'selfDraw' },
  },
  {
    ruleId: 'men-qing',
    category: 'bonus',
    name: 'Men Qing',
    localTerm: '门清',
    badge: '+1 tai',
    tai: 1,
    houseRule: true,
    summary:
      'Win with a concealed hand: never claim another player’s discard for a Chi, Pong or Gang, and draw your winning tile yourself.',
    watchOut:
      'Winning with someone’s discard doesn’t count. A concealed Gang is fine, since you drew all four tiles. This is a house rule you can switch on or off in Table settings.',
    example: { tiles: PLAIN_HAND, winMethod: 'selfDraw' },
  },
  {
    ruleId: 'robbing-the-gang',
    category: 'bonus',
    name: 'Robbing the Gang',
    localTerm: '抢杠',
    badge: '+1 tai',
    tai: 1,
    summary:
      'You’re waiting for one last tile to win. Another player has a Pong of it, draws the fourth and adds it to make a Gang. You can take that tile and win.',
    watchOut: 'It only works if that tile completes your hand. When it happens, switch on “Robbed a Gang” on the red card.',
    example: { tiles: PLAIN_HAND, winningTile: 'circle-5', robbedGang: true },
  },
  {
    ruleId: 'seat-flower',
    category: 'bonus',
    name: 'Your Flower',
    localTerm: '正花',
    badge: '+1 tai',
    tai: 1,
    summary: 'Get a flower with your seat’s number: 1 East 東, 2 South 南, 3 West 西, 4 North 北. So if you’re West, both 3s are yours.',
    watchOut: 'Other numbers don’t give you tai, but they still drop your Ping Hu from 4 tai to 1.',
    example: { tiles: PLAIN_HAND, bonus: [WEST_FLOWER] },
  },
  {
    ruleId: 'animal',
    category: 'bonus',
    name: 'Animals',
    localTerm: '动物',
    badge: '+1 tai',
    tai: 1,
    summary: 'Each animal you get (cat 猫, rat 鼠, rooster 鸡 or centipede 蜈蚣) is worth 1 tai, whichever seat you’re in.',
    watchOut: 'Get the cat with the rat, or the rooster with the centipede, and everyone pays you instantly too.',
    example: { tiles: PLAIN_HAND, bonus: ['animal-cat'] },
  },
  {
    ruleId: 'all-animals',
    category: 'bonus',
    name: 'All Four Animals',
    badge: '+1 tai',
    tai: 1,
    summary: 'Collect all four animals. They’re 1 tai each, plus 1 extra for having the full set: 5 tai.',
    watchOut: 'You also get paid instantly twice: once for cat and rat, once for rooster and centipede.',
    example: { tiles: PLAIN_HAND, bonus: ANIMALS },
  },
  {
    ruleId: 'flower-set',
    category: 'bonus',
    name: 'Four Flowers of One Colour',
    localTerm: '一台花',
    badge: '2 tai',
    tai: 2,
    summary: 'Collect all four flowers of one colour for 2 tai.',
    watchOut: 'Your own flower is already counted in those 2. Everyone pays you instantly too.',
    example: { tiles: PLAIN_HAND, bonus: ['flower-red-1', 'flower-red-2', 'flower-red-3', 'flower-red-4'] },
  },
  {
    ruleId: 'chicken-hand',
    category: 'howToPlay',
    name: 'The 1-tai minimum',
    localTerm: '鸡胡',
    badge: '1 tai',
    summary: 'You need at least 1 tai to win. A hand with none is called a chicken hand.',
    watchOut:
      'A flower with your number, drawing the winning tile yourself or a dragon Pong will get you there. The calculator tells you if your hand has no tai.',
  },
  {
    ruleId: 'max-tai',
    category: 'howToPlay',
    name: 'The table limit',
    badge: 'table limit',
    summary: 'Your table sets the most a hand can be worth, usually 5 tai (some play 6, 8, 10 or 13). Anything bigger just pays that.',
    watchOut:
      'You can change this in Table settings. If your hand was worth more, the card shows “capped from”. Instant payouts have no limit.',
  },
  {
    ruleId: 'instant-payouts',
    category: 'howToPlay',
    name: 'Instant payouts',
    localTerm: '吃',
    badge: 'paid instantly',
    summary:
      'Some things pay you instantly, even if you don’t win: a Gang, cat with rat, rooster with centipede, all four flowers of one colour, or both flowers with your seat’s number. Everyone pays you for these. If you get both flowers with another player’s number, only that player pays you.',
    watchOut: 'These are paid on top of your hand. Use the “Add to total” switch to include them in what you collect.',
  },
  {
    ruleId: 'gangs',
    category: 'howToPlay',
    name: 'Gangs',
    localTerm: '杠',
    badge: '0 tai',
    summary: 'A Gang is four of the same tile. It counts as one set, so you’ll hold one extra tile for each Gang.',
    watchOut: 'A Gang scores the same as a Pong, but you get paid instantly for it. Use the Gang button so it counts as one set.',
  },

  // ---- Tips
  {
    ruleId: 'tip-agree-house-rules',
    category: 'howToPlay',
    name: 'Agree the house rules first',
    badge: 'tip',
    summary: 'Agree on the stakes, tai limit and house rules before your first hand, because they change what everyone pays.',
    watchOut: 'Set them in Table settings before you start. Changing them halfway changes the totals.',
  },
  {
    ruleId: 'tip-count-flowers',
    category: 'tips',
    name: 'Count flowers before chasing Ping Hu',
    badge: 'tip',
    summary: 'Going for Ping Hu? It’s only worth 4 tai without flowers or animals. Even one drops it to 1 tai.',
    watchOut: 'You might still draw a flower later, so a Pong hand or a single colour could pay you more.',
  },
  {
    ruleId: 'tip-concealed-gang',
    category: 'tips',
    name: 'Keep a Gang concealed when you can',
    badge: 'tip',
    summary: 'A Gang you drew all four tiles for pays you double what you’d get by claiming someone’s discard for it.',
    watchOut: 'Claiming a discard for a Pong or Gang also loses you the Men Qing bonus.',
  },
];

const BY_ID = new Map(GUIDE_ENTRIES.map((entry) => [entry.ruleId, entry]));

/**
 * The order the Guide lists ways to win: what comes up most and is easiest to get first, the rare limit hands
 * last. Ping Hu and Half Colour as the common winning hands follow Seedly's Singapore mahjong guide
 * (blog.seedly.sg/mahjong-probability-guide-singapore); the rest is ordered by how hard a hand is to collect.
 */
const COMMON_FIRST = [
  // a single tile or a single set
  'dragon-pong',
  'seat-flower',
  'animal',
  'zi-mo',
  'seat-wind',
  'round-wind',
  // the everyday hands
  'ping-hu',
  'smelly-ping-hu',
  'half-colour',
  'pongpong-hu',
  'men-qing',
  // harder to collect
  'full-colour',
  'seven-pairs',
  'flower-set',
  'all-animals',
  'robbing-the-gang',
  'half-terminals',
  'three-lesser-scholars',
  // rare, mostly paying the limit
  'four-lesser-blessings',
  'terminals',
  'three-great-scholars',
  'hidden-treasure',
  'four-great-blessings',
  'all-honours',
  'thirteen-wonders',
  'eighteen-arhats',
  'eight-flowers',
  'robbed-flower',
];

/** Every way to win, in the order the Guide lists them */
export const WAYS_TO_WIN: readonly GuideEntry[] = COMMON_FIRST.map((id) => BY_ID.get(id) as GuideEntry);

/** The Guide entry for a rule id, as on a tai line. */
export function guideEntry(ruleId: string): GuideEntry | undefined {
  return BY_ID.get(ruleId);
}
