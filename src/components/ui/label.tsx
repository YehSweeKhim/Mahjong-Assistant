import * as React from 'react';
import { cn } from '@/lib/utils';

/** shadcn/ui's Label, sized as the app's field names (15 px, bold). */
function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return <label data-slot="label" className={cn('block text-[15px] font-bold select-none', className)} {...props} />;
}

export { Label };
