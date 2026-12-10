import type { WinMethod } from '@/rules';
import { SlidingThumb } from '@/components/controls/SlidingThumb';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface Props {
  value: WinMethod;
  onChange: (value: WinMethod) => void;
}

const OPTIONS: { value: WinMethod; label: string }[] = [
  { value: 'discard', label: 'Discard' },
  { value: 'selfDraw', label: 'Self-draw' },
];

/**
 * Discard / Self-draw: a small switch at the top of the payout card, shown once there is a whole hand to pay
 * for. The line under the amount says who pays, so the options need no explaining.
 */
export function WinToggle({ value, onChange }: Props) {
  return (
    // Pulled left by its own padding (the track's 3 px and the option's), so the word "Discard" lines up with the
    // card's text below, not just the switch's edge
    <div className="-ml-[13px] rounded-full max-tablet:-ml-[11px]" data-pill-target="win">
      <RadioGroup
        aria-label="How you won"
        value={value}
        onValueChange={(next) => onChange(next as WinMethod)}
        className="relative inline-flex gap-0.5 rounded-full bg-[rgba(255,244,230,0.14)] p-[3px] shadow-[inset_0_0_0_1px_rgba(243,216,142,0.35)]"
      >
        <SlidingThumb selector="[data-checked]" />
        {OPTIONS.map(({ value: v, label }) => (
          <RadioGroupItem
            key={v}
            value={v}
            className="rounded-full border-0 bg-transparent px-2.5 py-1 text-[13px] font-bold whitespace-nowrap text-cream transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold focus-visible:outline-solid data-checked:bg-card data-checked:text-foreground max-tablet:px-2"
          >
            {label}
          </RadioGroupItem>
        ))}
      </RadioGroup>
    </div>
  );
}
