import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * shadcn/ui's Button, with the variants this app uses. The look of each is the one the app had:
 *  - default: the main action
 *  - ghost: a quiet button that gets a wash on hover (Undo)
 *  - destructive: a quiet button that warms to red on hover (Clear hand)
 *  - raised: a small ivory button with a lift (the stepper's - and +)
 *  - segment: one option of a segmented control; the current page is raised
 */
const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center border-0 whitespace-nowrap transition-colors outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:opacity-35',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground enabled:hover:bg-primary/80',
        ghost: 'bg-transparent text-muted-foreground duration-[140ms] enabled:hover:bg-accent enabled:hover:text-foreground',
        destructive: 'bg-transparent text-muted-foreground duration-[140ms] enabled:hover:bg-primary/10 enabled:hover:text-destructive',
        raised:
          'bg-card text-foreground shadow-[0_1px_2px_rgba(34,29,26,0.12)] enabled:hover:bg-inverse enabled:hover:text-inverse-foreground disabled:shadow-none',
        segment:
          'bg-transparent text-muted-foreground hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-[0_1px_2px_rgba(34,29,26,0.08),0_6px_14px_-6px_rgba(34,29,26,0.28)]',
      },
      size: {
        default: 'h-9 rounded-lg px-3 text-[14px] font-medium',
        icon: 'size-9 rounded-full',
        stepper: 'size-9 rounded-full text-[18px] leading-none font-bold',
        pill: 'rounded-full px-4 py-2 text-[14px] font-bold',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

function Button({ className, variant, size, ...props }: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { Button, buttonVariants };
