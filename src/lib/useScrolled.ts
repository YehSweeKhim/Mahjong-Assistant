import { useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
  window.addEventListener('scroll', onChange, { passive: true });
  return () => window.removeEventListener('scroll', onChange);
};

/** Whether the page has been scrolled at all, so the top bar can lift off the content under it. */
export const useScrolled = () => useSyncExternalStore(subscribe, () => window.scrollY > 0);
