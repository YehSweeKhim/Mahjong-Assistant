import { WithZh } from '@/components/display/WithZh';

/** A receipt line's name with a note under it. */
export function LedgerName({ name, note }: { name: string; note: string }) {
  return (
    <span className="flex min-w-0 flex-col gap-px">
      <span className="text-[14.5px] font-bold">
        <WithZh>{name}</WithZh>
      </span>
      <span className="text-[12.5px] text-subtle-foreground">{note}</span>
    </span>
  );
}
