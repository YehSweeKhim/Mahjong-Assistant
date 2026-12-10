// How things in the rack look, shared by the rack and its sets

/**
 * The tray a set sits on, declared or read from a winning hand. Its side padding leaves each tile on it exactly one
 * column wide, and it has none above or below, so a row with a tray is no taller than a row without: the hand
 * doesn't jump when a set goes in. Its edge is a shadow, which takes no room.
 */
export const TRAY = 'rounded-[8px] bg-[rgba(34,29,26,0.07)] shadow-[inset_0_1px_3px_rgba(34,29,26,0.22),0_0_0_1.5px_rgba(34,29,26,0.28)]';

/**
 * The × on the corner of anything in the rack that can be removed, a single tile or a tile in a set. A mouse sees
 * it on hover. On a touch screen it is always there, small so as not to cover the tiles (17px), and takes taps
 * from a circle half as big again around it.
 */
export const REMOVE_MARK =
  'flex items-center justify-center absolute -top-[7px] -right-1.5 z-3 size-5 scale-[0.7] rounded-full border-0 bg-inverse p-0 text-[13px] leading-none text-inverse-foreground opacity-0 shadow-[0_0_0_2px_var(--paper-2)] transition-[opacity,scale] duration-[140ms] ease-(--ease) group-hover:scale-100 group-hover:opacity-100 hover:bg-primary focus-visible:scale-100 focus-visible:opacity-100 [@media(hover:none)]:scale-[0.85] [@media(hover:none)]:opacity-75 [@media(hover:none)]:before:absolute [@media(hover:none)]:before:-inset-[6px] [@media(hover:none)]:before:content-[""]';
