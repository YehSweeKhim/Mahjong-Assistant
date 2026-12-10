import { WithZh } from '@/components/display/WithZh';

/** A setting's name with a line of explanation under it, for the left side of a row (a switch, a stepper). */
export function SettingText({ label, description }: { label: string; description: string }) {
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[15px] font-bold">
        <WithZh>{label}</WithZh>
      </span>
      <span className="text-[12.5px] leading-[1.4] text-subtle-foreground">{description}</span>
    </span>
  );
}
