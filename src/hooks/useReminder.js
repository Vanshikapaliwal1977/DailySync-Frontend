import { useCallback, useEffect, useState } from 'react';

const KEY = 'dailysync_reminder';
const EVENT = 'dailysync-reminder';
const DEFAULT = { on: true, time: '09:30' };

const read = () => {
  try {
    return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return DEFAULT;
  }
};

export const reminderLabel = (time) => {
  const [h, m] = time.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(d);
};

/** Daily reminder preference, kept on this device and shared across components. */
export function useReminder() {
  const [value, setValue] = useState(read);

  useEffect(() => {
    const sync = () => setValue(read());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  const save = useCallback((next) => {
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [{ ...value, label: reminderLabel(value.time) }, save];
}
