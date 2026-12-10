import { glideTo } from '@/lib/motion';

/** How long a control stays ringed in gold after being jumped to */
const RING_MS = 1400;

type PillTarget = 'compass' | 'win' | 'payout';

/** Scroll to the control that sets something the pill shows, and ring it so the eye finds it. */
export function goToControl(target: PillTarget) {
  const control = document.querySelector<HTMLElement>(`[data-pill-target="${target}"]`);
  if (!control) return;
  glideTo(control);
  control.setAttribute('data-ringed', '');
  window.setTimeout(() => control.removeAttribute('data-ringed'), RING_MS);
}
