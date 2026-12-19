/**
 * Pulls lazy chunks in while the main thread is idle. A screen or sheet that
 * still has to fetch its chunk when you tap it suspends the tree, so the
 * slide-in is replaced by a blank wait — prefetching keeps the first open as
 * smooth as every one after it.
 *
 * Returns a cleanup function, so it drops straight into useEffect.
 */
export function warmChunks(loaders) {
  const net = navigator.connection;
  // Don't spend someone's data budget on chunks they may never open.
  if (net?.saveData || /(^|-)2g$/.test(net?.effectiveType || '')) return undefined;

  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    loaders.forEach((load) => load().catch(() => {}));
  };

  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(run, { timeout: 3000 });
    return () => {
      cancelled = true;
      window.cancelIdleCallback?.(handle);
    };
  }
  const timer = setTimeout(run, 1200);
  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}
