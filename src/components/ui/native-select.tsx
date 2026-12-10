import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * shadcn/ui's NativeSelect: a real <select> (so a phone shows its own picker and the keyboard works as
 * usual), styled as this app's dropdown. The caret is drawn in CSS (10 px: 8 plus its borders), so no icon package is needed. The
 * size variants and the dark-mode and validation classes are removed.
 */
function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <div data-slot="native-select-wrapper" className={cn('relative block has-[select:disabled]:opacity-50', className)}>
      <select
        data-slot="native-select"
        className="h-[46px] w-full min-w-0 cursor-pointer appearance-none truncate rounded-[12px] border border-input bg-card py-0 pr-9 pl-3.5 font-display text-[16px] font-bold text-foreground tabular-nums outline-none hover:border-subtle-foreground focus-visible:border-foreground focus-visible:shadow-[0_0_0_3px_rgba(212,166,63,0.35)] disabled:cursor-not-allowed"
        {...props}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 -mt-1.5 size-2.5 rotate-45 border-r-2 border-b-2 border-muted-foreground"
      />
    </div>
  );
}

function NativeSelectOption(props: React.ComponentProps<'option'>) {
  return <option data-slot="native-select-option" {...props} />;
}

export { NativeSelect, NativeSelectOption };
