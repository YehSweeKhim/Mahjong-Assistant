import { Accordion as AccordionPrimitive } from '@base-ui/react/accordion';
import { ChevronIcon } from '@/components/display/icons';
import { cn } from '@/lib/utils';

/**
 * shadcn/ui's Accordion (Base UI), restyled to this app: a row with a trigger that turns its chevron over, and a
 * panel that grows from nothing. The icon package and the animation utilities the stock component needs are
 * replaced by the app's own ChevronIcon and a height transition. Keep every row's `value` unique.
 */
function Accordion({ className, ...props }: AccordionPrimitive.Root.Props) {
  return <AccordionPrimitive.Root data-slot="accordion" className={cn('flex w-full flex-col', className)} {...props} />;
}

function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  return <AccordionPrimitive.Item data-slot="accordion-item" className={className} {...props} />;
}

function AccordionTrigger({ className, children, ...props }: AccordionPrimitive.Trigger.Props) {
  return (
    <AccordionPrimitive.Header className="m-0 flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          'group/accordion-trigger flex flex-1 cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid',
          className,
        )}
        {...props}
      >
        {children}
        <span
          className="ml-auto inline-flex shrink-0 text-muted-foreground transition-transform duration-200 ease-(--ease) group-aria-expanded/accordion-trigger:rotate-180 [&>svg]:size-4"
          data-slot="accordion-trigger-icon"
          aria-hidden="true"
        >
          <ChevronIcon />
        </span>
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({ className, children, ...props }: Omit<AccordionPrimitive.Panel.Props, 'className'> & { className?: string }) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-200 ease-(--ease) data-ending-style:h-0 data-starting-style:h-0"
      {...props}
    >
      <div className={className}>{children}</div>
    </AccordionPrimitive.Panel>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
