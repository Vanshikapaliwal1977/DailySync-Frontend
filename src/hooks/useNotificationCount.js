import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { sameId } from '../lib/people';

/** Teammates' updates changed since the activity sheet was last opened. */
export function useNotificationCount() {
  const { user } = useAuth();
  const { tasks, active, seen } = useData();
  return useMemo(() => {
    if (!active || !user) return 0;
    const marker = seen[`notif:${active._id}`];
    // Before the first visit to Activity, only the last day counts as new.
    const since = marker ? new Date(marker).getTime() : Date.now() - 24 * 3600 * 1000;
    return tasks.filter((t) => !sameId(t.createdBy, user._id) && new Date(t.updatedAt).getTime() > since).length;
  }, [tasks, active, seen, user]);
}
