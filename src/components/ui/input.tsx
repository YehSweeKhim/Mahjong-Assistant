import * as React from 'react';
import { Input as InputPrimitive } from '@base-ui/react/input';
import { cn } from '@/lib/utils';

/**
 * shadcn/ui's Input (Base UI), as the bare text field inside this app's bordered amount box: the box
 * (border, focus ring, the "$") is drawn by the wrapper, so the field itself has none.
 */
function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        'min-w-0 flex-1 border-0 bg-transparent px-0.5 py-px outline-none [font:inherit] disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
