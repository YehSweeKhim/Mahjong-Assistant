import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GuideExample, TableSettings, Wind } from '@/rules';
import {
  loadDeviceSettings,
  NEW_GAME_AFTER_MS,
  saveDeviceSettings,
  type DeviceSettings,
  type SettingsStorage,
  markStillPlaying,
} from '@/lib/deviceSettings';
import { BrandTile, GearIcon } from '@/components/display/icons';
import { Button } from '@/components/ui/button';
import { RED_PACKET } from '@/components/controls/redPacket';
import { SlidingThumb } from '@/components/controls/SlidingThumb';
import { CalculatorPage } from '@/features/calculator/CalculatorPage';
import { useCalculator } from '@/features/calculator/useCalculator';
import { GuidePage } from '@/features/guide/GuidePage';
import { TablePill } from '@/features/table-pill/TablePill';
import { TableSettingsPage } from '@/features/table-settings/TableSettingsPage';
import { cn } from '@/lib/utils';
import { stakesLabel } from '@/lib/money';
import { useFirstLoad } from '@/lib/useFirstLoad';
import { useOffscreen } from '@/lib/useOffscreen';
import { useTilt } from '@/lib/useTilt';
import { useScrolled } from '@/lib/useScrolled';

/** The nav's stakes button: the amount, a divider, then a gear that turns on hover. Filled while Table settings is open. */
const PILL =
  'inline-flex h-[48px] items-center gap-2.5 rounded-full border py-0 desktop:h-[44px] pr-3 pl-[15px] font-display text-[15px] font-extrabold tracking-[-0.01em] whitespace-nowrap tabular-nums max-[420px]:gap-1.5 max-[420px]:pr-2 max-[420px]:pl-2.5 max-[420px]:text-[14px] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring [&>svg]:transition-transform [&>svg]:duration-350 [&>svg]:ease-(--ease) hover:[&>svg]:rotate-45';
const PILL_OFF = 'hover:border-foreground border-input bg-card text-foreground [&>svg]:text-muted-foreground';
const PILL_ON = `border-transparent hover:border-transparent hover:brightness-110 ${RED_PACKET} [&>svg]:text-gold-soft`;

/** On a phone the main nav floats at the bottom of the screen, within thumb's reach. */
const FLOATING_ON_PHONE =
  'max-tablet:fixed max-tablet:bottom-4 max-tablet:left-1/2 max-tablet:z-60 max-tablet:-translate-x-1/2 max-tablet:bg-[color-mix(in_srgb,var(--paper)_88%,transparent)] max-tablet:shadow-[0_10px_30px_-10px_rgba(34,29,26,0.35),inset_0_0_0_1px_var(--line)] max-tablet:backdrop-blur-[14px]';

const NAV_TABS = [
  { value: 'calculate', label: 'Calculate' },
  { value: 'guide', label: 'Guide' },
] as const;

type Tab = 'calculate' | 'guide' | 'settings';

interface AppProps {
  /** Where Table Stakes, House Rules and Round Wind are remembered (localStorage in the app, in-memory in tests) */
  storage: SettingsStorage;
}

export function App({ storage }: AppProps) {
  const [tab, setTab] = useState<Tab>('calculate');
  const [deviceSettings, setDeviceSettings] = useState<DeviceSettings>(() => loadDeviceSettings(storage));
  const calc = useCalculator(deviceSettings);
  const scrolled = useScrolled();
  const firstLoad = useFirstLoad();
  useTilt();
  // The payout card's element, which the pill watches to know when to show the amount itself
  const [payoutCard, setPayoutCard] = useState<HTMLElement | null>(null);
  const payoutOffscreen = useOffscreen(payoutCard);
  // The rule a Why? or See rule link asked for, so the Guide opens on it; a visit from the nav asks for none
  const [guideRule, setGuideRule] = useState<string>();
  // A page fades in when you change to it. Not the first one, which has its own entrance: adding the fade once
  // that finished played it then, and the page blinked
  const [changedTab, setChangedTab] = useState(false);
  const goTo = (next: Tab) => {
    if (next !== tab) setChangedTab(true);
    setTab(next);
  };
  const show = (next: Tab) => {
    setGuideRule(undefined);
    goTo(next);
  };
  const openRule = (ruleId: string) => {
    setGuideRule(ruleId);
    goTo('guide');
  };

  const updateTableSettings = (table: TableSettings) => {
    const next = { ...deviceSettings, ...table };
    setDeviceSettings(next);
    calc.applySettings(next);
    saveDeviceSettings(storage, next);
  };

  const updateRoundWind = (roundWind: Wind) => {
    const next = { ...deviceSettings, roundWind };
    setDeviceSettings(next);
    saveDeviceSettings(storage, next);
  };

  // Leaving notes the time. Coming back picks up whatever is saved by then, since another open copy may have changed
  // it; and coming back after long enough is a new game, even if the page stayed open all along: the East round
  // again, with an empty hand
  const leftAt = useRef<number>(undefined);
  // An Effect Event, so it sees the latest settings and hand while the listener is attached just once
  const onVisibility = useEffectEvent(() => {
    if (document.visibilityState === 'hidden') {
      leftAt.current = Date.now();
      return markStillPlaying(storage, deviceSettings);
    }
    // Go by the clock: the round alone can't tell, since a game that ended in the East round looks like a new one
    const newGame = leftAt.current !== undefined && Date.now() - leftAt.current >= NEW_GAME_AFTER_MS;
    // Where the phone won't let anything be saved, what is on screen is all there is
    if (storage.read() !== null) {
      const saved = loadDeviceSettings(storage);
      setDeviceSettings(saved);
      calc.applySettings(saved);
    } else if (newGame) setDeviceSettings({ ...deviceSettings, roundWind: 'east' });
    if (newGame) calc.clearHand();
  });
  useEffect(() => {
    const listener = () => onVisibility();
    document.addEventListener('visibilitychange', listener);
    return () => document.removeEventListener('visibilitychange', listener);
  }, []);

  const stakes = stakesLabel(deviceSettings);

  /** A Guide example, filled into Build hand and scored as the Guide says, with its own seat and round. The table's saved round is left alone. */
  const loadExample = (example: GuideExample) => {
    calc.loadExample(example);
    show('calculate');
  };

  return (
    <div className="page" data-first-load={firstLoad || undefined}>
      <header
        data-scrolled={scrolled || undefined}
        className="sticky top-0 z-45 bg-background transition-shadow duration-200 data-[scrolled=true]:shadow-[0_8px_18px_-14px_rgba(34,29,26,0.5)]"
      >
        <div className="mx-auto grid max-w-[1200px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-6 py-3 max-[420px]:gap-2 max-[420px]:px-2 max-tablet:grid-cols-[auto_1fr] max-tablet:px-3 max-tablet:py-2">
          <button
            type="button"
            className="inline-flex items-center gap-2.5 justify-self-start border-0 bg-transparent p-0 max-[339px]:invisible max-[339px]:w-0"
            onClick={() => show('calculate')}
            aria-label="Mahjong SG home"
          >
            <span className="w-8 -rotate-8 drop-shadow-[0_4px_4px_rgba(34,29,26,0.22)] max-tablet:w-[30px] [&>svg]:block [&>svg]:w-full">
              <BrandTile />
            </span>
            <span className="inline-flex items-center gap-[7px] font-display text-[22px] font-extrabold tracking-[-0.025em] whitespace-nowrap max-phone:hidden">
              Mahjong
              {/* A red stamp, like the 胡 seal on a winning tile */}
              <span className="-rotate-4 rounded-[7px] bg-primary px-1.5 pt-px pb-0.5 text-[13px] tracking-[0.04em] text-cream shadow-[inset_0_0_0_1.5px_rgba(255,244,230,0.55)]">
                SG
              </span>
            </span>
          </button>
          <nav aria-label="Main" className={`relative inline-flex gap-0.5 rounded-full bg-foreground/6 p-1 ${FLOATING_ON_PHONE}`}>
            <SlidingThumb selector='[aria-current="page"]' />
            {NAV_TABS.map(({ value, label }) => (
              <Button
                key={value}
                variant="segment"
                size="pill"
                className="max-tablet:px-[22px] max-tablet:py-2.5 max-tablet:text-[15px]"
                aria-current={tab === value ? 'page' : undefined}
                onClick={() => show(value)}
              >
                {label}
              </Button>
            ))}
          </nav>
          <div className="inline-flex items-center gap-2 justify-self-end max-[420px]:gap-1.5">
            {tab === 'calculate' && (
              <TablePill
                // The pill jumps to the Compass, so it has to be out
                onShowCompass={() => flushSync(() => calc.setCompassFolded(false))}
                showWinds={calc.mode === 'buildHand'}
                seatWind={calc.seatWind}
                roundWind={calc.roundWind}
                winMethod={calc.winMethodAsked ? calc.winMethod : undefined}
                payout={calc.pillPayout}
                payoutOffscreen={payoutOffscreen}
              />
            )}
            <button
              type="button"
              className={`${PILL} ${tab === 'settings' ? PILL_ON : PILL_OFF}`}
              aria-label={`Stakes ${stakes}. Table settings`}
              title="Stakes & house rules"
              aria-pressed={tab === 'settings'}
              onClick={() => show(tab === 'settings' ? 'calculate' : 'settings')}
            >
              <span>{stakes}</span>
              <span className={`h-5 w-px ${tab === 'settings' ? 'bg-gold-soft/40' : 'bg-input'}`} aria-hidden="true" />
              <GearIcon />
            </button>
          </div>
        </div>
      </header>

      <main className={cn('app-container', tab === 'calculate' && calc.mode === 'buildHand' && 'roomy')}>
        {/* The key replays the page's rise on each change of tab */}
        <div className={changedTab ? 'tab-rise' : undefined} key={tab}>
          {tab === 'settings' ? (
            <TableSettingsPage settings={deviceSettings} onChange={updateTableSettings} onOpenRule={openRule} />
          ) : tab === 'guide' ? (
            <GuidePage
              focusRuleId={guideRule}
              onLoad={loadExample}
              onOpenSettings={() => show('settings')}
              houseRules={deviceSettings.houseRules}
              onOpenQuickTai={() => {
                calc.setMode('quickTai');
                show('calculate');
              }}
            />
          ) : (
            <CalculatorPage
              calc={calc}
              settings={deviceSettings}
              onRoundWindChange={updateRoundWind}
              onOpenRule={openRule}
              payoutRef={setPayoutCard}
            />
          )}
        </div>
      </main>
    </div>
  );
}
