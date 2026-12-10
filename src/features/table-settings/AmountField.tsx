import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface FieldProps {
  label: string;
  hint: string;
  text: string;
  error: string | undefined;
  onChange: (text: string) => void;
}

/** A dollar amount to type in, with a line under it that says what it is, or what to fix */
export function AmountField({ label, hint, text, error, onChange }: FieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex h-11 items-center gap-1 rounded-[12px] border border-input bg-card px-3 font-bold tabular-nums focus-within:border-foreground focus-within:shadow-[0_0_0_3px_rgba(212,166,63,0.35)] has-[input[aria-invalid=true]]:border-primary!">
        <span aria-hidden="true">$</span>
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-note`}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      <span
        id={`${id}-note`}
        className={
          error ? 'text-[12.5px] leading-[1.4] font-semibold text-destructive' : 'text-[12.5px] leading-[1.4] text-subtle-foreground'
        }
        role={error ? 'alert' : undefined}
      >
        {error ?? hint}
      </span>
    </div>
  );
}
