import { useEffect, useState } from 'react';

/** Long enough for the page's entrance to play out */
const ENTRANCE_MS = 1600;

/** True while the page is making its entrance, the first time it loads. */
export function useFirstLoad() {
  const [first, setFirst] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setFirst(false), ENTRANCE_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return first;
}
