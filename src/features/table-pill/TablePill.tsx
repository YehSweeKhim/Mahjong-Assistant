import { MOTION, target } from '@/lib/motionTargets';
import { WIND_LABELS, type Wind, type WinMethod } from '@/rules';
import { winMethodUrl } from '@/lib/art';
import { goToControl } from './goToControl';

interface PillPayout {
  /** What the winner collects, once there is something to pay */
  amount?: string;
  /** Tiles in the rack, and how many it takes */
  tiles: number;
  capacity: number;
}

interface Props {
  /** The Compass is only in Build hand, so the coins are too */
  showWinds: boolean;
  seatWind: Wind;
  roundWind: Wind;
  /** How the hand was won, once the payout card asks; nothing before that */
  winMethod?: WinMethod;
  payout: PillPayout;
  /** The payout card has scrolled out of view, so the pill carries its amount */
  payoutOffscreen: boolean;
  /** Unfold the Compass, before jumping to it */
  onShowCompass: () => void;
}

/** Every part is laid out alike: a round picture, with what it is under it on a phone or beside it on a wide screen */
const LABELLED = 'flex-col justify-center gap-[3px] min-w-11 py-0 max-[380px]:min-w-9 desktop:flex-row desktop:gap-1.5';
const CAPTION = 'whitespace-nowrap text-[9px] leading-none font-bold text-muted-foreground desktop:text-[10px]';
/**
 * A part fills the pill's height, 3px in from its edge all round (as the pill's own padding is), so the wash under
 * the pointer follows the pill's curve instead of floating inside it
 */
const PART =
  'inline-flex h-10 desktop:h-9 items-center rounded-full border-0 bg-transparent px-2 max-[420px]:px-1 max-[380px]:px-0 hover:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring';
const COIN =
  'inline-flex size-[22px] shrink-0 desktop:size-[26px] items-center justify-center rounded-full font-zh text-[13px] leading-none font-bold';
const NAME = 'hidden text-[13px] leading-none font-bold desktop:block';

/**
 * The hand's constants in the top bar, so they stay in sight while you scroll through tiles: your seat and the
 * round (coins; names too on a wide screen), how you won, and the payout once its card is off screen. Each
 * part jumps to the control that sets it. A part pops when its value changes (the key remounts it).
 */
export function TablePill({ showWinds, seatWind, roundWind, winMethod, payout, payoutOffscreen, onShowCompass }: Props) {
  const goToCompass = () => {
    onShowCompass();
    goToControl('compass');
  };
  const winLabel = winMethod === 'selfDraw' ? 'Self-draw' : 'Discard';
  const { amount, tiles, capacity } = payout;
  return (
    <div
      className="inline-flex h-[48px] items-center gap-0.5 rounded-full border border-input bg-card px-[3px] max-[380px]:gap-0 desktop:h-[44px]"
      role="group"
      aria-label="Table"
    >
      {showWinds && (
        <>
          <button
            type="button"
            className={`${PART} ${LABELLED}`}
            aria-label={`Your seat: ${WIND_LABELS[seatWind].name}. Go to the compass`}
            title={`${WIND_LABELS[seatWind].name} seat`}
            onClick={goToCompass}
          >
            <span className={`seat-coin pill-pop ${COIN}`} data-seat={seatWind} key={seatWind} aria-hidden="true">
              {WIND_LABELS[seatWind].zh}
            </span>
            <span className="flex flex-col items-start gap-0.5 pr-0.5">
              <span className={CAPTION}>
                <span className="desktop:hidden">You</span>
                <span className="hidden desktop:inline">Your seat</span>
              </span>
              <span className={NAME}>{WIND_LABELS[seatWind].name}</span>
            </span>
          </button>
          <button
            type="button"
            className={`${PART} ${LABELLED}`}
            aria-label={`Round: ${WIND_LABELS[roundWind].name}. Go to the compass`}
            title={`${WIND_LABELS[roundWind].name} round`}
            onClick={goToCompass}
          >
            <span className={`round-pill-coin pill-pop ${COIN}`} key={roundWind} aria-hidden="true">
              {WIND_LABELS[roundWind].zh}
            </span>
            <span className="flex flex-col items-start gap-0.5 pr-0.5">
              <span className={CAPTION}>Round</span>
              <span className={NAME}>{WIND_LABELS[roundWind].name}</span>
            </span>
          </button>
        </>
      )}
      {winMethod && (
        <button
          type="button"
          className={`${PART} ${LABELLED}`}
          aria-label={`Won by ${winLabel}. Go to how you won`}
          title={winLabel}
          onClick={() => goToControl('win')}
        >
          {/* On the same disc as a coin, so the picture doesn't float */}
          <span className={`pill-pop bg-muted shadow-[inset_0_0_0_1px_var(--line)] ${COIN}`} key={winMethod} aria-hidden="true">
            <img className="size-[18px] object-contain desktop:size-[22px]" src={winMethodUrl(winMethod)} alt="" />
          </span>
          <span className="flex flex-col items-start gap-0.5 pr-0.5">
            <span className={`${CAPTION} desktop:hidden`}>{winLabel}</span>
            <span className={`${CAPTION} hidden desktop:inline`}>Won by</span>
            <span className={NAME}>{winLabel}</span>
          </span>
        </button>
      )}
      {payoutOffscreen && (
        <button
          type="button"
          className="pill-slide inline-flex h-10 items-center rounded-full border-0 bg-lacquer px-3 font-display text-[14px] font-extrabold whitespace-nowrap text-white tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid max-[420px]:px-2 max-[420px]:text-[13px] desktop:h-9"
          {...target(MOTION.pillPayout)}
          aria-label={amount ? `You collect ${amount}. Go to the payout` : `${tiles} of ${capacity} tiles. Go to the payout`}
          title={amount ? 'You collect' : 'Tiles in your hand'}
          onClick={() => goToControl('payout')}
        >
          <span className="pill-pop" key={amount ?? tiles}>
            {amount ?? `${tiles}/${capacity}`}
          </span>
        </button>
      )}
    </div>
  );
}
