import { WithZh } from '@/components/display/WithZh';
import { Switch } from '@/components/ui/switch';

/**
 * Robbing the Gang: you won on the tile another player added to their pong, for 1 more tai. A switch beside the
 * card's headline, offered only on a discard win. Gold when on, since the app's red would vanish into the card.
 */
export function RobbedGang({ checked, onChange }: { checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label
      className="relative z-1 inline-flex cursor-pointer items-center gap-2 text-[13px] font-bold whitespace-nowrap text-cream select-none"
      title="You won on the tile another player added to their Pong to make a Gang"
    >
      <span>
        <WithZh>Robbed a Gang (抢杠) +1</WithZh>
      </span>
      <Switch
        size="sm"
        checked={checked}
        onCheckedChange={(on: boolean) => onChange(on)}
        className="focus-visible:outline-gold data-checked:bg-gold data-unchecked:bg-[rgba(255,244,230,0.3)]"
      />
    </label>
  );
}
