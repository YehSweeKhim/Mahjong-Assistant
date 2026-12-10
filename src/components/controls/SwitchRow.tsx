import { SettingText } from '@/components/layout/SettingText';
import { Switch } from '@/components/ui/switch';

interface Props {
  label: string;
  description: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}

/** A switch with its name and a line of explanation, under a hairline: a yes/no that belongs to the panel above it. */
export function SwitchRow({ label, description, checked, onChange }: Props) {
  return (
    <label className="mt-3 flex cursor-pointer items-center justify-between gap-4 border-t border-border pt-3">
      <SettingText label={label} description={description} />
      <Switch checked={checked} onCheckedChange={(on: boolean) => onChange(on)} />
    </label>
  );
}
