import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { cn } from '@/lib/utils';

/**
 * shadcn/ui's Tabs (Base UI), styled as this app's segmented control: a recessed pill track with one
 * raised pill per tab. Arrow keys move between tabs. The line variant and the vertical layout are removed.
 */
function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn('flex flex-col', className)} {...props} />;
}

function TabsList({ className, children, ...props }: TabsPrimitive.List.Props) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn('relative inline-flex w-fit gap-0.5 rounded-full bg-foreground/6 p-1', className)}
      {...props}
    >
      {/* The raised pill, which slides to the chosen tab (Base UI measures it) */}
      <TabsPrimitive.Indicator
        data-slot="tabs-indicator"
        className="absolute top-0 left-0 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) translate-y-(--active-tab-top) rounded-full bg-card shadow-[0_1px_2px_rgba(34,29,26,0.08),0_6px_14px_-6px_rgba(34,29,26,0.28)] transition-[translate,width,height] duration-300 ease-(--ease)"
      />
      {children}
    </TabsPrimitive.List>
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        // Above the sliding pill, which is what raises the chosen tab
        'relative z-1 rounded-full border-0 bg-transparent px-4 py-2 text-[14px] font-bold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground',
        'data-active:text-foreground',
        className,
      )}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger };
