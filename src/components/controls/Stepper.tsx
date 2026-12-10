import { Button } from '@/components/ui/button';

interface Props {
  /** What is being counted, e.g. "Concealed gang". Names the number and both buttons */
  label: string;
  value: number;
  /** As high as it goes */
  max?: number;
  onChange: (value: number) => void;
}

/** A count that goes up and down from 0, by its two buttons or the arrow keys. */
export function Stepper({ label, value, max = Infinity, onChange }: Props) {
  const set = (next: number) => onChange(Math.min(Math.max(0, next), max));
  return (
    <div className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted p-[3px] shadow-[inset_0_0_0_1px_var(--line)]">
      <Button variant="raised" size="stepper" aria-label={`Fewer: ${label}`} disabled={value <= 0} onClick={() => set(value - 1)}>
        −
      </Button>
      <span
        className="min-w-7 rounded-[6px] text-center font-display text-[16px] font-extrabold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') set(value + 1);
          else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') set(value - 1);
          else return;
          e.preventDefault();
        }}
      >
        {value}
      </span>
      <Button variant="raised" size="stepper" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => set(value + 1)}>
        +
      </Button>
    </div>
  );
}
