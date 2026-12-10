// The rules of Singapore Mahjong and of the table: tiles, stakes, who pays, and how a hand scores.
// The public interface of src/rules. Pure TypeScript with no screens; all money is in integer cents.
// Everything outside src/rules imports from here.

export {
  clampToMaxTai,
  DEFAULT_HOUSE_RULES,
  DEFAULT_TABLE_SETTINGS,
  getTableStakesPreset,
  isMaxTai,
  isStakesId,
  isTableStakesPresetId,
  isValidCustomStakes,
  MAX_CUSTOM_STAKE_CENTS,
  MAX_TAI_OPTIONS,
  MIN_TAI,
  stakesAt,
  TABLE_STAKES_PRESETS,
  type HouseRules,
  type MaxTai,
  type StakesId,
  type StakesStep,
  type TableSettings,
  type TableStakesPreset,
  type TableStakesPresetId,
} from './tableSettings';

export {
  BONUS_TILES,
  bonusInstantPayouts,
  bonusTileInfo,
  isInstantFlowerWin,
  scoresForSeat,
  type BonusTileId,
  type BonusTileInfo,
} from './bonus';

export {
  calculateQuickPayout,
  discardShares,
  INSTANT_KINDS,
  maxInstantCount,
  NO_INSTANT_PAYOUTS,
  totalCollected,
  type BonusInstantKind,
  type HandPayout,
  type InstantCounts,
  type InstantKind,
  type InstantPayer,
  type InstantPayout,
  type Payer,
  type PayerRole,
  type QuickPayoutInput,
  type Settlement,
  type WinMethod,
} from './settlement';

export { evaluateHand, handInstantPayouts, type BonusHand, type BuiltHand, type HandResult } from './hand/evaluateHand';
export { chiStart, concealedTilesNeeded, declaredSetTiles, type DeclaredSet, type DeclaredSetKind } from './hand/declaredSets';
export { GUIDE_ENTRIES, guideEntry, WAYS_TO_WIN, type GuideCategory, type GuideEntry, type GuideExample } from './guide';
export { readHand, type Meld, type Reading } from './hand/readings';
export { type Note, type TaiLine } from './hand/scoring';

export {
  capitalise,
  STANDARD_TILES,
  SUIT_NAMES,
  TILE_ORDER,
  tileInfo,
  tilesFromCode,
  WIND_LABELS,
  WINDS,
  type Suit,
  type TileId,
  type TileInfo,
  type Wind,
} from './tiles';
