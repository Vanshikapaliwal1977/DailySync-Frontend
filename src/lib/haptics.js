// Light haptic ticks on devices that support it (Android Chrome); no-op elsewhere.
const vibrate = (pattern) => {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    // ignore
  }
};

export const haptic = {
  tap: () => vibrate(6),
  select: () => vibrate(10),
  success: () => vibrate([10, 40, 14]),
  warn: () => vibrate([18, 30, 18]),
};
