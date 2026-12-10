import { isMaxTai, isStakesId, MAX_TAI_OPTIONS, TABLE_STAKES_PRESETS, type HouseRules, type StakesId, type TableSettings } from '@/rules';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel, PanelHint } from '@/components/layout/Panel';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { CustomStakesFields } from './CustomStakesFields';
import { CoinsIcon, SlidersIcon } from '@/components/display/icons';
import { HouseRuleRow } from './HouseRuleRow';
import { PayoutTable } from './PayoutTable';

interface Props {
  settings: TableSettings;
  onChange: (settings: TableSettings) => void;
  /** Open the Guide at a rule */
  onOpenRule: (ruleId: string) => void;
}

/** `guide`: where the Guide shows more than the line here can, with examples. Rules it adds nothing to have none */
const HOUSE_RULE_ROWS: { key: keyof HouseRules; label: string; description: string; guide?: { ruleId: string; name: string } }[] = [
  {
    key: 'shooterPay',
    label: 'Shooter pay',
    description: 'When you throw the tile someone wins with. On: you pay for all three players. Off: all three pay, and you pay double.',
  },
  {
    key: 'sevenPairs',
    guide: { ruleId: 'seven-pairs', name: 'Seven pairs' },
    label: 'Seven pairs (七对子)',
    description: 'Allow winning with seven different pairs, worth 2 tai, if you never claimed anyone’s discard',
  },
  {
    key: 'menQing',
    guide: { ruleId: 'men-qing', name: 'Men Qing' },
    label: 'Men Qing (门清)',
    description: '1 extra tai if you never claim anyone’s discard, and you draw your winning tile yourself',
  },
  {
    key: 'windPairPingHu',
    guide: { ruleId: 'ping-hu', name: 'Ping Hu' },
    label: 'Wind pair in Ping Hu',
    description: 'Let a Ping Hu (平胡, four runs like 1-2-3 plus a pair) use the round’s wind as its pair. Your own wind never counts',
  },
  {
    key: 'gangDiscarderPays',
    label: 'Exposed Gang (明杠): discarder pays',
    description: 'When you claim someone’s discard to make a Gang. On: only they pay you. Off: all three pay you',
  },
  {
    key: 'anYaoDouble',
    label: 'An Yao (暗咬) 2×',
    description: 'If an animal or flower payout is already in your first tiles, it pays you double',
  },
];

/** The stakes choices: the 6 presets smallest first, then Custom. San Liu Ban is named in Chinese, as players call it; the pinyin as well would not fit on a phone. */
const STAKES_CHOICES: { id: StakesId; label: string }[] = [
  ...TABLE_STAKES_PRESETS.map(({ id, label }) => ({ id, label: id === 'sanLiuBan' ? `${label} (三六半)` : label })),
  { id: 'custom', label: 'Custom' },
];

export function TableSettingsPage({ settings, onChange, onOpenRule }: Props) {
  const setRule = (key: keyof HouseRules, value: boolean) =>
    onChange({ ...settings, houseRules: { ...settings.houseRules, [key]: value } });

  return (
    <>
      <PageHeader title="Table settings" lede="Set up your stakes and house rules before you start playing." />
      <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-start gap-5 max-desktop:grid-cols-[minmax(0,1fr)]">
        <Panel title="Payouts" icon={<CoinsIcon />}>
          <div className="mt-3 grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-2.5">
            <label className="flex min-w-0 flex-col gap-1.5">
              <span className="text-[15px] font-bold">Stakes</span>
              <NativeSelect
                value={settings.stakesId}
                onChange={(e) => {
                  const stakesId = e.target.value;
                  if (isStakesId(stakesId)) onChange({ ...settings, stakesId });
                }}
              >
                {STAKES_CHOICES.map(({ id, label }) => (
                  <NativeSelectOption key={id} value={id}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
            <label className="flex min-w-0 flex-col gap-1.5">
              <span className="text-[15px] font-bold">Tai limit</span>
              <NativeSelect
                value={settings.maxTai}
                onChange={(e) => {
                  const maxTai = Number(e.target.value);
                  if (isMaxTai(maxTai)) onChange({ ...settings, maxTai });
                }}
              >
                {MAX_TAI_OPTIONS.map((t) => (
                  <NativeSelectOption key={t} value={t}>
                    {t} tai
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
          </div>
          <PanelHint className="mt-2">The payout doubles with each extra tai, up to your limit. See the chart below.</PanelHint>
          {settings.stakesId === 'custom' && (
            <CustomStakesFields stakes={settings.customStakes} onChange={(customStakes) => onChange({ ...settings, customStakes })} />
          )}

          <PayoutTable settings={settings} />
        </Panel>

        <Panel title="House rules" icon={<SlidersIcon />}>
          {HOUSE_RULE_ROWS.map(({ key, ...rule }) => (
            <HouseRuleRow
              key={key}
              {...rule}
              checked={settings.houseRules[key]}
              onChange={(on) => setRule(key, on)}
              onOpenRule={onOpenRule}
            />
          ))}
        </Panel>
      </div>
    </>
  );
}
