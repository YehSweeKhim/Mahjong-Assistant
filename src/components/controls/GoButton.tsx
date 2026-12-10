/** A way from one screen to the thing it is talking about on another: from the Guide to a setting, and back */
export interface Action {
  label: string;
  go: () => void;
}

// Made like a tile, as the logo is: an ivory face on a jade back, which it sinks onto when pressed
const GO_BUTTON =
  'inline-flex h-6 cursor-pointer items-center gap-1 rounded-[7px] border border-tile-edge bg-[linear-gradient(180deg,white,var(--tile-shade))] px-2 py-0 text-[12px] font-bold whitespace-nowrap text-foreground shadow-[0_1.5px_0_var(--jade),0_3px_5px_-3px_rgba(34,29,26,0.25)] transition-[translate,box-shadow,filter] hover:brightness-[1.03] active:translate-y-[1.5px] active:shadow-[0_0_0_var(--jade)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring';

export function GoButton({
  label,
  go,
  description,
}: Action & { /** Said by a screen reader instead, where the label alone doesn't say where it goes */ description?: string }) {
  return (
    <button type="button" className={GO_BUTTON} aria-label={description} onClick={go}>
      {label}
      <span className="text-success" aria-hidden="true">
        →
      </span>
    </button>
  );
}
