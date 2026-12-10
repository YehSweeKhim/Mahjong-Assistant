import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  /** What it does. This is its accessible name and its tooltip, so it never needs a text label */
  label: string;
  /** `destructive` for a button that removes something: it warms to red when hovered */
  variant?: 'ghost' | 'destructive';
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** A round, icon-only Button. */
export function IconButton({ label, variant = 'ghost', disabled, onClick, children }: Props) {
  return (
    <Button variant={variant} size="icon" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  );
}
