import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { idOf, sameId } from '../lib/people';
import { TAG_COLORS, tagColorKey } from '../lib/tasks';

const DataContext = createContext(null);
// Separate from DataContext: it changes on every poll, and only the few
// components that show it should re-render for that.
const PresenceContext = createContext({});

const ACTIVE_KEY = 'dailysync_active_workspace';
const LAST_WS_KEY = 'dailysync_last_workspace';
const SEEN_KEY = 'dailysync_seen';
const WS_CACHE_PREFIX = 'dailysync_workspaces_';
const TASKS_CACHE_PREFIX = 'dailysync_tasks_';
const POLL_MS = 30000;

const readJSON = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const writeJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
};

/**
 * The background poll usually comes back with exactly what we already have.
 * Keeping the old array in that case spares the lists a full re-render — and
 * a re-render landing mid-animation is what makes a sheet or row stutter.
 */
const taskSignature = (list) =>
  list
    .map((t) => `${t._id}:${t.updatedAt}:${t.status}:${idOf(t.createdBy)}:${t.createdBy?.name || ''}`)
    .join('|');

export const lastWorkspace = () => readJSON(LAST_WS_KEY, null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const userId = user?._id;

  const initialWs = userId ? readJSON(`${WS_CACHE_PREFIX}${userId}`, []) : [];
  const initialActiveId = localStorage.getItem(ACTIVE_KEY) || initialWs[0]?._id || '';
  const initialTasks = initialActiveId ? readJSON(`${TASKS_CACHE_PREFIX}${initialActiveId}`, []) : [];

  const [workspaces, setWorkspaces] = useState(initialWs);
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(() => Boolean(userId) && initialWs.length === 0);
  const [activeId, setActiveIdState] = useState(() => localStorage.getItem(ACTIVE_KEY) || '');
  const [tasks, setTasks] = useState(initialTasks);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [tasksFor, setTasksFor] = useState(() => (initialTasks.length ? initialActiveId : ''));
  const [presence, setPresence] = useState({});
  const [seen, setSeen] = useState(() => readJSON(SEEN_KEY, {}));
  const [localTags, setLocalTags] = useState([]);
  const pendingDeletes = useRef(new Map());

  const tagsKey = userId ? `dailysync_tags_${userId}` : null;

  useEffect(() => {
    if (tagsKey) setLocalTags(readJSON(tagsKey, []));
  }, [tagsKey]);

  const active = useMemo(
    () => workspaces.find((w) => sameId(w, activeId)) || workspaces[0] || null,
    [workspaces, activeId]
  );

  const setActiveId = useCallback((id) => {
    setActiveIdState(id);
    if (id) localStorage.setItem(ACTIVE_KEY, id);
  }, []);

  // Remember the last workspace for the "Last signed in to" card on Log in and parallel task prefetch.
  useEffect(() => {
    if (active) {
      writeJSON(LAST_WS_KEY, {
        id: active._id,
        name: active.name,
        color: active.color,
        email: user?.email,
      });
    }
  }, [active, user?.email]);

  useEffect(() => {
    if (userId && !loadingWorkspaces) {
      writeJSON(`${WS_CACHE_PREFIX}${userId}`, workspaces);
    }
  }, [userId, workspaces, loadingWorkspaces]);

  useEffect(() => {
    if (tasksFor) {
      writeJSON(
        `${TASKS_CACHE_PREFIX}${tasksFor}`,
        tasks.filter((t) => !t.optimistic)
      );
    }
  }, [tasksFor, tasks]);

  const loadWorkspaces = useCallback(async () => {
    if (!userId) return [];
    try {
      const { data } = await api.get('/workspaces');
      setWorkspaces(data.workspaces);
      writeJSON(`${WS_CACHE_PREFIX}${userId}`, data.workspaces);
      return data.workspaces;
    } finally {
      setLoadingWorkspaces(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setWorkspaces([]);
      setTasks([]);
      setTasksFor('');
      setLoadingWorkspaces(true);
      return;
    }
    const cachedWs = readJSON(`${WS_CACHE_PREFIX}${userId}`, []);
    if (cachedWs.length > 0) {
      setWorkspaces(cachedWs);
      setLoadingWorkspaces(false);
      const savedActive = localStorage.getItem(ACTIVE_KEY) || cachedWs[0]._id;
      const cachedTasks = readJSON(`${TASKS_CACHE_PREFIX}${savedActive}`, []);
      if (cachedTasks.length > 0) {
        setTasks(cachedTasks);
        setTasksFor(savedActive);
      }
    } else {
      setLoadingWorkspaces(true);
      const last = lastWorkspace();
      if (last?.id && last?.email === user?.email) {
        api
          .get(`/workspaces/${last.id}/tasks`)
          .then(({ data }) => {
            const next = data.tasks.filter((t) => !pendingDeletes.current.has(t._id));
            setTasks(next);
            setTasksFor(last.id);
            writeJSON(`${TASKS_CACHE_PREFIX}${last.id}`, next);
          })
          .catch(() => {});
      }
    }
    loadWorkspaces().catch(() => {});
  }, [userId, user?.email, loadWorkspaces]);

  const loadTasks = useCallback(
    async ({ silent = false } = {}) => {
      if (!active) return;
      const wsId = active._id;
      if (!silent) setLoadingTasks(true);
      try {
        const { data } = await api.get(`/workspaces/${wsId}/tasks`);
        // Keep deletes that are still waiting on their undo window hidden.
        const next = data.tasks.filter((t) => !pendingDeletes.current.has(t._id));
        setTasks((prev) => (taskSignature(prev) === taskSignature(next) ? prev : next));
        setTasksFor(wsId);
        writeJSON(`${TASKS_CACHE_PREFIX}${wsId}`, next);
        setPresence(Object.fromEntries((data.presence || []).map((p) => [p._id, p])));
      } catch (err) {
        // We can't tell who is online any more; show nothing over something stale.
        setPresence({});
        throw err;
      } finally {
        if (!silent) setLoadingTasks(false);
      }
    },
    [active]
  );

  useEffect(() => {
    if (!active) return undefined;
    const cachedTasks = readJSON(`${TASKS_CACHE_PREFIX}${active._id}`, []);
    if (tasksFor !== active._id) {
      if (cachedTasks.length > 0) {
        setTasks(cachedTasks);
        setTasksFor(active._id);
      } else {
        setTasks([]);
      }
    }
    loadTasks({ silent: cachedTasks.length > 0 }).catch(() => {});

    const tick = () => {
      if (document.visibilityState === 'visible') loadTasks({ silent: true }).catch(() => {});
    };
    const id = setInterval(tick, POLL_MS);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?._id]);

  const refresh = useCallback(
    () => Promise.all([loadWorkspaces(), loadTasks({ silent: true })]),
    [loadWorkspaces, loadTasks]
  );

  /* ---------- tasks ---------- */

  const createTask = useCallback(
    async (payload) => {
      if (!active) throw new Error('No workspace selected');
      const tempId = `tmp-${Date.now()}`;
      const now = new Date().toISOString();
      const optimistic = {
        _id: tempId,
        title: payload.title,
        description: payload.description || '',
        priority: payload.priority || 'Medium',
        status: payload.status || 'Pending',
        dueDate: payload.dueDate,
        tag: payload.tag || { name: '', color: '' },
        createdBy: { _id: userId, name: user?.name, email: user?.email },
        workspace: active._id,
        createdAt: now,
        updatedAt: now,
        optimistic: true,
      };
      setTasks((list) => [optimistic, ...list]);
      try {
        const { data } = await api.post(`/workspaces/${active._id}/tasks`, payload);
        setTasks((list) => list.map((t) => (t._id === tempId ? data.task : t)));
        return data.task;
      } catch (err) {
        setTasks((list) => list.filter((t) => t._id !== tempId));
        throw err;
      }
    },
    [active, userId, user]
  );

  const updateTask = useCallback(async (id, patch) => {
    let previous;
    setTasks((list) =>
      list.map((t) => {
        if (t._id !== id) return t;
        previous = t;
        return { ...t, ...patch, updatedAt: new Date().toISOString() };
      })
    );
    try {
      const { data } = await api.patch(`/tasks/${id}`, patch);
      setTasks((list) => list.map((t) => (t._id === id ? data.task : t)));
      return data.task;
    } catch (err) {
      if (previous) setTasks((list) => list.map((t) => (t._id === id ? previous : t)));
      throw err;
    }
  }, []);

  /**
   * Removes the task right away and only calls the API once the undo window
   * closes. Returns { undo } so the caller can offer an Undo toast.
   */
  const deleteTask = useCallback(
    (id, { delay = 4500, onError } = {}) => {
      let removed;
      let index = -1;
      setTasks((list) => {
        index = list.findIndex((t) => t._id === id);
        removed = list[index];
        return list.filter((t) => t._id !== id);
      });
      const timer = setTimeout(async () => {
        pendingDeletes.current.delete(id);
        try {
          await api.delete(`/tasks/${id}`);
        } catch (err) {
          if (removed) setTasks((list) => [...list.slice(0, index), removed, ...list.slice(index)]);
          onError?.(err);
        }
      }, delay);
      pendingDeletes.current.set(id, timer);
      return {
        undo: () => {
          clearTimeout(timer);
          pendingDeletes.current.delete(id);
          if (removed) {
            setTasks((list) => {
              const next = [...list];
              next.splice(Math.min(index, next.length), 0, removed);
              return next;
            });
          }
        },
      };
    },
    []
  );

  // Flush pending deletes if the page is closed during the undo window.
  useEffect(() => {
    const flush = () => {
      const token = localStorage.getItem('dailysync_token') || sessionStorage.getItem('dailysync_token');
      pendingDeletes.current.forEach((timer, id) => {
        clearTimeout(timer);
        fetch(`${api.defaults.baseURL}/tasks/${id}`, {
          method: 'DELETE',
          keepalive: true,
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
      });
      pendingDeletes.current.clear();
    };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  /* ---------- workspaces ---------- */

  const createWorkspace = useCallback(
    async (payload) => {
      const { data } = await api.post('/workspaces', payload);
      setWorkspaces((list) => [...list, data.workspace]);
      setActiveId(data.workspace._id);
      return data.workspace;
    },
    [setActiveId]
  );

  const previewInvite = useCallback(async (code) => {
    const { data } = await api.get(`/workspaces/invite/${encodeURIComponent(code)}`);
    return data.workspace;
  }, []);

  const joinWorkspace = useCallback(
    async (inviteCode) => {
      const { data } = await api.post('/workspaces/join', { inviteCode });
      setWorkspaces((list) =>
        list.some((w) => sameId(w, data.workspace)) ? list : [...list, data.workspace]
      );
      setActiveId(data.workspace._id);
      return data.workspace;
    },
    [setActiveId]
  );

  const leaveWorkspace = useCallback(
    async (id) => {
      await api.post(`/workspaces/${id}/leave`);
      const rest = workspaces.filter((w) => !sameId(w, id));
      setWorkspaces(rest);
      if (sameId(activeId, id) || sameId(active, id)) setActiveId(rest[0]?._id || '');
      return rest;
    },
    [workspaces, activeId, active, setActiveId]
  );

  const regenerateInvite = useCallback(async (id) => {
    const { data } = await api.post(`/workspaces/${id}/regenerate-invite`);
    setWorkspaces((list) => list.map((w) => (sameId(w, id) ? data.workspace : w)));
    return data.workspace;
  }, []);

  /** Tasks of any workspace — for the switcher's per-workspace counts. */
  const fetchWorkspaceTasks = useCallback(async (id) => {
    const { data } = await api.get(`/workspaces/${id}/tasks`);
    return data.tasks;
  }, []);

  /* ---------- "seen" markers (new-update dots, notifications) ---------- */

  const markSeen = useCallback((key) => {
    setSeen((prev) => {
      const next = { ...prev, [key]: new Date().toISOString() };
      writeJSON(SEEN_KEY, next);
      return next;
    });
  }, []);

  /* ---------- personal tags ---------- */

  const myTasks = useMemo(() => tasks.filter((t) => sameId(t.createdBy, userId)), [tasks, userId]);

  /**
   * The user's tag library: tags on their own updates plus tags they created
   * but haven't used yet (kept on this device). Tags are private to them.
   */
  const tags = useMemo(() => {
    const map = new Map();
    localTags.forEach((t) => {
      map.set(t.name.toLowerCase(), { name: t.name, color: tagColorKey(t.color), count: 0, done: 0, last: 0 });
    });
    myTasks.forEach((t) => {
      if (!t.tag?.name) return;
      const key = t.tag.name.toLowerCase();
      const entry = map.get(key) || { name: t.tag.name, color: tagColorKey(t.tag.color), count: 0, done: 0, last: 0 };
      entry.count += 1;
      if (t.status === 'Done') entry.done += 1;
      entry.last = Math.max(entry.last, new Date(t.updatedAt).getTime());
      map.set(key, entry);
    });
    return [...map.values()].sort((a, b) => b.count - a.count || b.last - a.last || a.name.localeCompare(b.name));
  }, [localTags, myTasks]);

  const saveLocalTags = useCallback(
    (next) => {
      setLocalTags(next);
      if (tagsKey) writeJSON(tagsKey, next);
    },
    [tagsKey]
  );

  const createTag = useCallback(
    (name, color) => {
      const clean = name.trim().slice(0, 24);
      const tag = { name: clean, color: TAG_COLORS.includes(color) ? color : 'slate' };
      saveLocalTags([...localTags.filter((t) => t.name.toLowerCase() !== clean.toLowerCase()), tag]);
      return tag;
    },
    [localTags, saveLocalTags]
  );

  /** Deletes a tag: removes it from the library and from your updates that use it. */
  const deleteTag = useCallback(
    async (name) => {
      const key = name.toLowerCase();
      saveLocalTags(localTags.filter((t) => t.name.toLowerCase() !== key));
      const affected = myTasks.filter((t) => t.tag?.name?.toLowerCase() === key);
      await Promise.all(affected.map((t) => updateTask(t._id, { tag: null })));
    },
    [localTags, myTasks, saveLocalTags, updateTask]
  );

  const value = useMemo(
    () => ({
      workspaces,
      loadingWorkspaces,
      active,
      setActiveId,
      tasks,
      myTasks,
      loadingTasks: loadingTasks || (Boolean(active) && tasksFor !== active._id),
      refresh,
      loadWorkspaces,
      createTask,
      updateTask,
      deleteTask,
      createWorkspace,
      previewInvite,
      joinWorkspace,
      leaveWorkspace,
      regenerateInvite,
      fetchWorkspaceTasks,
      seen,
      markSeen,
      tags,
      createTag,
      deleteTag,
    }),
    [
      workspaces,
      loadingWorkspaces,
      active,
      setActiveId,
      tasks,
      myTasks,
      loadingTasks,
      tasksFor,
      refresh,
      loadWorkspaces,
      createTask,
      updateTask,
      deleteTask,
      createWorkspace,
      previewInvite,
      joinWorkspace,
      leaveWorkspace,
      regenerateInvite,
      fetchWorkspaceTasks,
      seen,
      markSeen,
      tags,
      createTag,
      deleteTag,
    ]
  );

  return (
    <DataContext.Provider value={value}>
      <PresenceContext.Provider value={presence}>{children}</PresenceContext.Provider>
    </DataContext.Provider>
  );
}

/** { online, lastSeenAt } for a workspace member, or undefined if not known. */
export const usePresence = (userId) => useContext(PresenceContext)[userId];

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
