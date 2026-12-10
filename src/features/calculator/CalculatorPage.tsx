import { findTarget, MOTION, target, targetSelector, type MotionTarget } from '@/lib/motionTargets';
import type { Ref } from 'react';
import { bonusInstantPayouts, handInstantPayouts, MIN_TAI, type Wind, type DeclaredSet, totalCollected } from '@/rules';
import type { DeviceSettings } from '@/lib/deviceSettings';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BonusTiles } from './build-hand/BonusTiles';
import { Compass } from './build-hand/compass/Compass';
import { HandRack } from './build-hand/rack/HandRack';
import { PendingPayoutCard } from './payout/PendingPayoutCard';
import { handCapacity } from './build-hand/state/rack';
import { shownGroups } from './build-hand/state/arrangement';
import { TilePicker } from './build-hand/TilePicker';
import { PayoutCard } from './payout/PayoutCard';
import { InstantPayoutSteppers } from './quick-tai/InstantPayoutSteppers';
import { QuickTai } from './quick-tai/QuickTai';
import type { Calculator, CalculatorMode } from './useCalculator';
import { RobbedGang } from './payout/RobbedGang';
import { WinToggle } from './payout/WinToggle';
import { useHeldCard } from './payout/useHeldCard';
import { useSmoothPayout } from './payout/useSmoothPayout';
import { formatMoney } from '@/lib/money';
import { useCelebration } from './payout/useCelebration';
import { bringIn, coinsToPayout, flyToSlot, foldSection, haptic, slideAround, swapSmoothly } from '@/lib/motion';

interface Props {
  calc: Calculator;
  settings: DeviceSettings;
  onRoundWindChange: (wind: Wind) => void;
  /** Open the Guide at the rule behind a tai line or a note */
  onOpenRule: (ruleId: string) => void;
  /** The payout card's element, for the top bar */
  payoutRef: Ref<HTMLElement>;
}

/** Two Chis declared and nothing but Chis: the player looks to be going for Ping Hu */
const couldBePingHu = (sets: readonly DeclaredSet[]) => sets.length >= 2 && sets.every((set) => set.kind === 'chi');

/** A tile or set tapped into the hand: a tick, the tiles make room, and a copy glides to where it lands (once the rack shows it). */
function arrive(source: HTMLElement, slot: MotionTarget, add: () => void) {
  haptic('tick');
  slideAround(add);
  requestAnimationFrame(() => flyToSlot(source, findTarget(slot)));
}

/** The Calculate page: the mode switch, the hand (with its Compass) or Quick tai inputs, and the payout (which asks how you won). */
export function CalculatorPage({ calc, settings, onRoundWindChange, onOpenRule, payoutRef }: Props) {
  const { mode, hand, handResult } = calc;
  useCelebration(handResult?.status === 'win', handResult?.status === 'win' && handResult.tai >= settings.maxTai);
  const built = mode === 'buildHand' && handResult?.status === 'win' ? handResult : undefined;
  const card = useHeldCard();
  // Why a complete hand isn't a win, shown on the card in place of an amount
  const problem = handResult?.status === 'notAWin' ? handResult.message : undefined;
  // Not while the card is held still: easing its height would move it
  useSmoothPayout(mode === 'buildHand' && !card.held ? (built ? 'won' : problem ? 'notAWin' : 'pending') : undefined);

  // How you won is only asked once there is a whole hand to pay for (Quick tai always has one)
  const winToggle = calc.winMethodAsked && (
    <WinToggle
      value={calc.winMethod}
      onChange={(method) => {
        haptic('tick');
        card.release();
        calc.setWinMethod(method);
      }}
    />
  );
  const robbedGang = mode === 'buildHand' && handResult && calc.winMethod === 'discard' && (
    <RobbedGang checked={hand.robbedGang} onChange={(on) => calc.dispatchHand({ type: 'setRobbedGang', on })} />
  );
  // Read out by a screen reader when it changes. It stays on the page while the two payout cards swap
  const payout = built ? built.payout : mode === 'quickTai' ? calc.quickPayout : undefined;
  // The same total the card shows, with the instant payouts in it if they are being added
  const collects = payout ? totalCollected(payout, calc.addInstantToTotal) : 0;
  const announcement = payout ? `You collect ${formatMoney(collects)}, ${payout.tai} tai` : problem ? 'Not a win yet' : '';
  return (
    <div className="workspace" {...(mode === 'buildHand' ? card.heldProps : {})}>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <div className="work-col" {...target(MOTION.workColumn)}>
        <Tabs
          className="mode-seg"
          {...target(MOTION.modeSwitch)}
          value={mode}
          // The two modes differ in height, the payout card especially: ease between them
          onValueChange={(value) =>
            swapSmoothly(
              () => calc.setMode(value as CalculatorMode),
              targetSelector(MOTION.payout),
              `${targetSelector(MOTION.workColumn)} > :not(${targetSelector(MOTION.modeSwitch)})`,
            )
          }
        >
          <TabsList aria-label="Calculator mode">
            <TabsTrigger value="buildHand">Build hand</TabsTrigger>
            <TabsTrigger value="quickTai">Quick tai</TabsTrigger>
          </TabsList>
        </Tabs>
        {mode === 'quickTai' ? (
          <>
            <QuickTai tai={calc.quickTai} minTai={MIN_TAI} maxTai={settings.maxTai} onChange={calc.setQuickTai} />
            <InstantPayoutSteppers counts={calc.instantCounts} kinds={calc.instantKinds} onChange={calc.setInstantCounts} />
          </>
        ) : (
          <>
            <HandRack
              groups={shownGroups(hand)}
              compassFolded={calc.compassFolded}
              onFoldCompass={(folded) =>
                folded ? calc.setCompassFolded(true) : bringIn(() => calc.setCompassFolded(false), targetSelector(MOTION.compass))
              }
              seatWind={calc.seatWind}
              roundWind={calc.roundWind}
              compass={
                <Compass
                  seatWind={calc.seatWind}
                  roundWind={calc.roundWind}
                  onSeatChange={(wind) => {
                    haptic('tick');
                    calc.setSeatWind(wind);
                  }}
                  onRoundChange={(wind) => {
                    calc.dispatchHand({ type: 'useTableRound' });
                    onRoundWindChange(wind);
                  }}
                />
              }
              rack={hand.rack}
              canUndo={hand.past.length > 0}
              sets={hand.sets}
              winInSet={hand.winInSet}
              onRemoveFromSet={(index, tile) => {
                card.hold();
                calc.dispatchHand({ type: 'removeFromSet', index, tile });
              }}
              onWinInSet={(index, tile) => {
                card.hold();
                calc.dispatchHand({ type: 'setWinningInSet', index, tile });
              }}
              canClear={hand.rack.tiles.length > 0 || hand.sets.length > 0 || hand.bonus.tiles.length > 0}
              onSetWinning={(index) => {
                card.hold();
                calc.dispatchHand({ type: 'setWinning', index });
              }}
              onRemove={(index) => {
                card.hold();
                const remove = () => calc.dispatchHand({ type: 'remove', index });
                // In groups the tile just leaves its place empty. In a row, the tiles after it slide up
                if (shownGroups(hand)) remove();
                else slideAround(remove);
              }}
              onUndo={() => {
                card.release();
                calc.dispatchHand({ type: 'undo' });
              }}
              onClear={() => {
                card.release();
                calc.clearHand();
              }}
            />
            <TilePicker
              rack={hand.rack}
              sets={hand.sets}
              seatWind={calc.seatWind}
              roundWind={calc.roundWind}
              menQing={settings.houseRules.menQing}
              sevenPairs={settings.houseRules.sevenPairs}
              onAdd={(id, source) => {
                card.release();
                arrive(source, MOTION.newestTile, () => calc.dispatchHand({ type: 'add', id }));
              }}
              onDeclare={(set, source) => {
                card.release();
                arrive(source, MOTION.newestSet, () => calc.dispatchHand({ type: 'declare', set }));
              }}
            />
            <BonusTiles
              bonus={hand.bonus}
              seatWind={calc.seatWind}
              anYao={settings.houseRules.anYaoDouble}
              chasingPingHu={couldBePingHu(hand.sets)}
              onToggle={(id, source) => {
                haptic('tick');
                // Coins fly to the payout when this tile completes something that pays at once
                const held = hand.bonus.tiles;
                const pays = (tiles: typeof held) => bonusInstantPayouts(tiles, calc.seatWind, settings, hand.bonus.heldAtStart).length;
                if (!held.includes(id) && pays([...held, id]) > pays(held)) coinsToPayout(source);
                calc.dispatchHand({ type: 'toggleBonus', id });
              }}
              onHeldAtStartChange={(on) => calc.dispatchHand({ type: 'setHeldAtStart', on })}
              onRobbedFlowerChange={(on) => calc.dispatchHand({ type: 'setRobbedFlower', on })}
            />
          </>
        )}
      </div>
      {mode === 'buildHand' && !built ? (
        <PendingPayoutCard
          instant={handInstantPayouts({ declared: hand.sets, bonus: hand.bonus, seatWind: calc.seatWind }, settings).instantPayouts}
          tilesToGo={handCapacity(hand.sets) - hand.rack.tiles.length}
          empty={hand.rack.tiles.length === 0 && hand.sets.length === 0}
          winToggle={winToggle}
          robbedGang={robbedGang}
          problem={problem}
          notes={handResult?.status === 'notAWin' ? handResult.notes : undefined}
          onOpenRule={onOpenRule}
          cardRef={payoutRef}
        />
      ) : (
        <PayoutCard
          payout={built ? built.payout : calc.quickPayout}
          taiLines={built?.taiLines}
          notes={built?.notes}
          onOpenRule={onOpenRule}
          cardRef={payoutRef}
          uncappedTai={built?.uncappedTai}
          winToggle={winToggle}
          robbedGang={robbedGang}
          addInstantToTotal={calc.addInstantToTotal}
          onAddInstantToTotalChange={calc.setAddInstantToTotal}
          receiptOpen={calc.receiptOpen}
          // On a phone the receipt opens and shuts under the card
          onToggleReceipt={() => foldSection(calc.toggleReceipt, targetSelector(MOTION.receipt), !calc.receiptOpen)}
        />
      )}
    </div>
  );
}
