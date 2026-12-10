import { Switch as SwitchPrimitive } from '@base-ui/react/switch';
import { cn } from '@/lib/utils';

/**
 * shadcn/ui's Switch, sized to this app: 44 x 26 px by default, 36 x 22 px with size="sm" for a switch
 * that sits in a line of text. Put it inside a <label> with the words that name it. Dark-mode and
 * form-validation classes are removed: the app has neither.
 */
function Switch({ className, size = 'default', ...props }: SwitchPrimitive.Root.Props & { size?: 'sm' | 'default' }) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        'peer group/switch relative inline-flex shrink-0 items-center rounded-full border-0 p-[3px] transition-colors duration-200 ease-(--ease) outline-none',
        'data-[size=default]:h-[26px] data-[size=default]:w-11 data-[size=sm]:h-[22px] data-[size=sm]:w-9',
        'data-checked:bg-primary data-unchecked:bg-input',
        'focus-visible:outline-[2.5px] focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:outline-solid',
        'data-disabled:cursor-not-allowed data-disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'pointer-events-none block rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]',
          'group-data-[size=default]/switch:size-5 group-data-[size=default]/switch:data-checked:translate-x-[18px]',
          'group-data-[size=sm]/switch:size-4 group-data-[size=sm]/switch:data-checked:translate-x-[14px]',
          'data-unchecked:translate-x-0',
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
