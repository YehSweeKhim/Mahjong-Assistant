import { useId } from 'react';
import { WithZh } from '@/components/display/WithZh';
import { GoButton } from '@/components/controls/GoButton';
import { Switch } from '@/components/ui/switch';

interface Props {
  label: string;
  description: string;
  /** Where the Guide shows more than the line here can */
  guide?: { ruleId: string; name: string };
  checked: boolean;
  onChange: (on: boolean) => void;
  onOpenRule: (ruleId: string) => void;
}

/**
 * One house rule: its name, with a way to the Guide right beside it, what it does, and its switch. The name and
 * the explanation are each a label for the switch, so tapping either flips it; the button between them is
 * outside both, so it never does.
 */
export function HouseRuleRow({ label, description, guide, checked, onChange, onOpenRule }: Props) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <label className="cursor-pointer text-[15px] font-bold" htmlFor={id}>
            <span id={`${id}-name`}>
              <WithZh>{label}</WithZh>
            </span>
          </label>
          {guide && <GoButton label="Examples" description={`See ${guide.name} in the Guide`} go={() => onOpenRule(guide.ruleId)} />}
        </span>
        <label className="cursor-pointer text-[12.5px] leading-[1.4] text-subtle-foreground" htmlFor={id} id={`${id}-note`}>
          <WithZh>{description}</WithZh>
        </label>
      </div>
      <Switch
        id={id}
        // Base UI's way for a switch whose label is beside it, not around it
        nativeButton
        render={<button type="button" />}
        aria-labelledby={`${id}-name`}
        aria-describedby={`${id}-note`}
        checked={checked}
        onCheckedChange={(on: boolean) => onChange(on)}
      />
    </div>
  );
}
