import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { cn } from '@/lib/utils';

/**
 * shadcn/ui's RadioGroup (Base UI): role="radiogroup", one tab stop, arrow keys move the choice.
 * Unlike the stock component, an item has no built-in circle: it is whatever you put inside it (a tile,
 * a picture and a caption). Style the chosen one with data-checked: on the item, or
 * group-data-checked: on what is inside it.
 */
function RadioGroup({ className, ...props }: RadioGroupPrimitive.Props) {
  return <RadioGroupPrimitive data-slot="radio-group" className={className} {...props} />;
}

function RadioGroupItem({ className, ...props }: RadioPrimitive.Root.Props) {
  return (
    <RadioPrimitive.Root data-slot="radio-group-item" className={cn('group cursor-pointer text-left outline-none', className)} {...props} />
  );
}

export { RadioGroup, RadioGroupItem };
