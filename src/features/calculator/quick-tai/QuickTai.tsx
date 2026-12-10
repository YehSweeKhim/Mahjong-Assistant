import { Panel } from '@/components/layout/Panel';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface Props {
  tai: number;
  minTai: number;
  maxTai: number;
  onChange: (tai: number) => void;
}

/** Agreed tai picker: a plain button per tai (not tile-shaped, so it doesn't read as tiles to add). */
export function QuickTai({ tai, minTai, maxTai, onChange }: Props) {
  const options = Array.from({ length: maxTai - minTai + 1 }, (_, i) => minTai + i);
  return (
    // On a phone the explanation goes, so Quick tai fits without scrolling
    <Panel
      title="Agreed tai"
      hint="Already counted your tai? Pick the number, with your animals and flowers included."
      className="max-tablet:[&_[data-slot=card-description]]:hidden"
    >
      <RadioGroup
        aria-label="Agreed tai"
        value={tai}
        onValueChange={(next) => onChange(next as number)}
        className="mt-3.5 flex flex-wrap gap-2"
      >
        {options.map((t) => (
          <RadioGroupItem
            key={t}
            value={t}
            data-tilt
            aria-label={`${t} tai`}
            className="flex size-14 flex-col items-center justify-center gap-px rounded-[14px] border border-input bg-card p-0 text-foreground transition-[background-color,border-color,color] duration-150 ease-(--ease) hover:not-data-checked:border-subtle-foreground hover:not-data-checked:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid data-checked:border-primary data-checked:bg-primary data-checked:text-white max-tablet:size-[52px]"
          >
            <span className="font-display text-[21px] leading-none font-extrabold tabular-nums" aria-hidden="true">
              {t}
            </span>
            <span className="text-[11px] font-semibold text-subtle-foreground group-data-checked:text-white" aria-hidden="true">
              tai
            </span>
          </RadioGroupItem>
        ))}
      </RadioGroup>
    </Panel>
  );
}
