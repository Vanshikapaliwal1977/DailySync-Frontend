import { useEffect, useState } from 'react';

const query = (q) => (typeof window !== 'undefined' ? window.matchMedia(q).matches : false);

export function useMedia(q) {
  const [match, setMatch] = useState(() => query(q));
  useEffect(() => {
    const mql = window.matchMedia(q);
    const on = () => setMatch(mql.matches);
    on();
    mql.addEventListener('change', on);
    return () => mql.removeEventListener('change', on);
  }, [q]);
  return match;
}

/** Desktop layout kicks in at 1024px; below that the app is the mobile design. */
export const DESKTOP_QUERY = '(min-width: 1024px)';
export const useIsDesktop = () => useMedia(DESKTOP_QUERY);
