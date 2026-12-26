import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Home,
  ListTodo,
  Loader2,
  LogOut,
  Plus,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import TaskFormModal from '../components/TaskFormModal';
import QuickStatusSheet from '../components/QuickStatusSheet';
import WorkspaceModal from '../components/WorkspaceModal';
import UserTaskSection, { getInitials } from '../components/UserTaskSection';
import BrandLogo from '../components/BrandLogo';

const ACTIVE_WORKSPACE_KEY = 'dailysync_active_workspace';
const WORKSPACES_CACHE_PREFIX = 'dailysync_workspaces_';
const TASKS_CACHE_PREFIX = 'dailysync_tasks_';

const readJsonCache = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJsonCache = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
};

export default function DashboardPage() {
  const { user, logout } = useAuth();

  const [activeWorkspaceId, setActiveWorkspaceId] = useState(
    () => localStorage.getItem(ACTIVE_WORKSPACE_KEY) || ''
  );
  const [workspaces, setWorkspaces] = useState(() =>
    user?._id ? readJsonCache(`${WORKSPACES_CACHE_PREFIX}${user._id}`, []) : []
  );
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(() => {
    const cached = user?._id
      ? readJsonCache(`${WORKSPACES_CACHE_PREFIX}${user._id}`, [])
      : [];
    return cached.length === 0;
  });

  const [tasks, setTasks] = useState(() => {
    const savedId = localStorage.getItem(ACTIVE_WORKSPACE_KEY);
    return savedId ? readJsonCache(`${TASKS_CACHE_PREFIX}${savedId}`, []) : [];
  });
  const [loadingTasks, setLoadingTasks] = useState(() => {
    const savedId = localStorage.getItem(ACTIVE_WORKSPACE_KEY);
    const cached = savedId ? readJsonCache(`${TASKS_CACHE_PREFIX}${savedId}`, []) : [];
    return Boolean(savedId) && cached.length === 0;
  });
  const [syncing, setSyncing] = useState(false);

  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'tasks' | 'team' | 'me'
  const [tasksScope, setTasksScope] = useState('mine'); // 'mine' | 'team'
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [quickStatusTask, setQuickStatusTask] = useState(null);
  const [workspaceModalMode, setWorkspaceModalMode] = useState(null); // 'switch' | 'create' | 'join' | null

  const [copiedInvite, setCopiedInvite] = useState(false);
  const [error, setError] = useState('');

  const activeWorkspace = useMemo(
    () => workspaces.find((ws) => ws._id === activeWorkspaceId) || null,
    [workspaces, activeWorkspaceId]
  );

  const loadWorkspaces = useCallback(async () => {
    if (!user?._id) return;
    setSyncing(true);
    try {
      const { data } = await api.get('/workspaces');
      const list = data.workspaces || [];
      setWorkspaces(list);
      writeJsonCache(`${WORKSPACES_CACHE_PREFIX}${user._id}`, list);

      if (list.length > 0) {
        const saved = localStorage.getItem(ACTIVE_WORKSPACE_KEY);
        const validSaved = list.find((ws) => ws._id === saved);
        const chosenId = validSaved ? validSaved._id : list[0]._id;
        setActiveWorkspaceId(chosenId);
        localStorage.setItem(ACTIVE_WORKSPACE_KEY, chosenId);
      } else {
        setActiveWorkspaceId('');
        localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load workspaces.');
    } finally {
      setLoadingWorkspaces(false);
      setSyncing(false);
    }
  }, [user?._id]);

  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  const loadTasks = useCallback(async () => {
    if (!activeWorkspaceId) {
      setTasks([]);
      setLoadingTasks(false);
      return;
    }

    const cachedTasks = readJsonCache(`${TASKS_CACHE_PREFIX}${activeWorkspaceId}`, []);
    if (cachedTasks.length > 0) {
      setTasks(cachedTasks);
      setLoadingTasks(false);
    } else {
      setLoadingTasks(true);
    }
    setSyncing(true);
    setError('');
    try {
      const { data } = await api.get(`/workspaces/${activeWorkspaceId}/tasks`);
      const freshTasks = data.tasks || [];
      setTasks(freshTasks);
      writeJsonCache(`${TASKS_CACHE_PREFIX}${activeWorkspaceId}`, freshTasks);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks.');
    } finally {
      setLoadingTasks(false);
      setSyncing(false);
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleSelectWorkspace = (id) => {
    setActiveWorkspaceId(id);
    setSelectedMemberId(null);
    localStorage.setItem(ACTIVE_WORKSPACE_KEY, id);
  };

  const handleCreateWorkspace = async (payload) => {
    const { data } = await api.post('/workspaces', payload);
    const ws = data.workspace;
    setWorkspaces((prev) => {
      const next = [...prev, ws];
      if (user?._id) writeJsonCache(`${WORKSPACES_CACHE_PREFIX}${user._id}`, next);
      return next;
    });
    handleSelectWorkspace(ws._id);
  };

  const handleJoinWorkspace = async (inviteCode) => {
    const { data } = await api.post('/workspaces/join', { inviteCode });
    const ws = data.workspace;
    setWorkspaces((prev) => {
      const exists = prev.some((item) => item._id === ws._id);
      const next = exists
        ? prev.map((item) => (item._id === ws._id ? ws : item))
        : [...prev, ws];
      if (user?._id) writeJsonCache(`${WORKSPACES_CACHE_PREFIX}${user._id}`, next);
      return next;
    });
    handleSelectWorkspace(ws._id);
  };

  const handleLeaveWorkspace = async () => {
    if (!activeWorkspace) return;
    try {
      await api.post(`/workspaces/${activeWorkspace._id}/leave`);
      const remaining = workspaces.filter((ws) => ws._id !== activeWorkspace._id);
      setWorkspaces(remaining);
      if (user?._id) writeJsonCache(`${WORKSPACES_CACHE_PREFIX}${user._id}`, remaining);
      localStorage.removeItem(`${TASKS_CACHE_PREFIX}${activeWorkspace._id}`);
      if (remaining.length > 0) {
        handleSelectWorkspace(remaining[0]._id);
      } else {
        setActiveWorkspaceId('');
        localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
      }
      setActiveTab('home');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not leave workspace.');
    }
  };

  const handleCopyInvite = async () => {
    if (!activeWorkspace?.inviteCode) return;
    const inviteUrl = `${window.location.origin}/join/${activeWorkspace.inviteCode}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      setError(`Invite code: ${activeWorkspace.inviteCode}`);
    }
  };

  const handleOpenAddTask = () => {
    setEditingTask(null);
    setTaskModalOpen(true);
  };

  const handleOpenEditTask = (task) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const handleSaveTaskModal = async (payload) => {
    if (editingTask) {
      const { data } = await api.patch(`/tasks/${editingTask._id}`, payload);
      setTasks((prev) => {
        const next = prev.map((t) => (t._id === editingTask._id ? data.task : t));
        if (activeWorkspaceId) writeJsonCache(`${TASKS_CACHE_PREFIX}${activeWorkspaceId}`, next);
        return next;
      });
    } else {
      const { data } = await api.post(`/workspaces/${activeWorkspaceId}/tasks`, payload);
      setTasks((prev) => {
        const next = [data.task, ...prev];
        if (activeWorkspaceId) writeJsonCache(`${TASKS_CACHE_PREFIX}${activeWorkspaceId}`, next);
        return next;
      });
    }
  };

  const handleQuickStatusChange = async (taskId, nextStatus) => {
    try {
      const { data } = await api.patch(`/tasks/${taskId}`, { status: nextStatus });
      setTasks((prev) => {
        const next = prev.map((t) => (t._id === taskId ? data.task : t));
        if (activeWorkspaceId) writeJsonCache(`${TASKS_CACHE_PREFIX}${activeWorkspaceId}`, next);
        return next;
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update task status.');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => {
        const next = prev.filter((t) => t._id !== taskId);
        if (activeWorkspaceId) writeJsonCache(`${TASKS_CACHE_PREFIX}${activeWorkspaceId}`, next);
        return next;
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete task.');
    }
  };

  // Group tasks by workspace member, keeping current user's section first.
  const memberSections = useMemo(() => {
    if (!activeWorkspace) return [];

    const tasksByUser = new Map();
    for (const task of tasks) {
      const creatorId = task.createdBy?._id || task.createdBy;
      if (!creatorId) continue;
      if (!tasksByUser.has(creatorId)) {
        tasksByUser.set(creatorId, []);
      }
      tasksByUser.get(creatorId).push(task);
    }

    const membersList = activeWorkspace.members || [];
    const sortedMembers = [...membersList].sort((a, b) => {
      if (a._id === user?._id) return -1;
      if (b._id === user?._id) return 1;
      return (a.name || '').localeCompare(b.name || '');
    });

    const seenIds = new Set(sortedMembers.map((m) => m._id));
    const sections = sortedMembers.map((member) => ({
      member,
      tasks: tasksByUser.get(member._id) || [],
    }));

    for (const [creatorId, creatorTasks] of tasksByUser.entries()) {
      if (!seenIds.has(creatorId)) {
        const creator = creatorTasks[0]?.createdBy || { _id: creatorId, name: 'Member' };
        sections.push({ member: creator, tasks: creatorTasks });
      }
    }

    return sections;
  }, [activeWorkspace, tasks, user?._id]);

  const myTasks = useMemo(
    () => tasks.filter((t) => (t.createdBy?._id || t.createdBy) === user?._id),
    [tasks, user?._id]
  );

  const filteredSectionsForTasksTab = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const targetSections =
      tasksScope === 'mine'
        ? memberSections.filter((s) => s.member._id === user?._id)
        : memberSections.filter((s) => s.member._id !== user?._id);

    return targetSections.map((section) => ({
      ...section,
      tasks: section.tasks.filter((task) => {
        const matchesStatus = statusFilter === 'All' || task.status === statusFilter;
        const matchesQuery =
          !query ||
          task.title.toLowerCase().includes(query) ||
          (task.description && task.description.toLowerCase().includes(query)) ||
          (task.tag?.name && task.tag.name.toLowerCase().includes(query));
        return matchesStatus && matchesQuery;
      }),
    }));
  }, [memberSections, tasksScope, statusFilter, searchQuery, user?._id]);

  const isOwner =
    activeWorkspace &&
    (activeWorkspace.owner?._id === user?._id || activeWorkspace.owner === user?._id);

  const myDoneCount = myTasks.filter((t) => t.status === 'Done').length;
  const myInProgressCount = myTasks.filter((t) => t.status === 'In Progress').length;
  const myPendingCount = myTasks.filter((t) => t.status === 'Pending').length;

  const focusedMemberSection = selectedMemberId
    ? memberSections.find((s) => s.member._id === selectedMemberId) || null
    : null;

  return (
    <div className="min-h-screen bg-[#FAF6F2] pb-24 text-[#2D231E]">
      <div className="mx-auto max-w-2xl px-4 pt-4 sm:pt-6">
        {/* Top Header */}
        <header className="mb-5 flex items-center justify-between gap-3">
          {activeWorkspace ? (
            <button
              type="button"
              onClick={() => setWorkspaceModalMode('switch')}
              className="inline-flex items-center gap-2 rounded-full border border-[#EAE2DC] bg-white py-1.5 pr-3 pl-1.5 shadow-xs transition hover:border-[#DFCFC6]"
            >
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: activeWorkspace.color || '#5A8F76' }}
              >
                {activeWorkspace.name?.[0]?.toUpperCase() || 'W'}
              </span>
              <span className="max-w-[150px] truncate text-sm font-semibold text-[#2D231E] sm:max-w-[220px]">
                {activeWorkspace.name}
              </span>
              {syncing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C86A4A]" aria-label="Syncing" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#7A6E68]" />
              )}
            </button>
          ) : (
            <BrandLogo size="sm" />
          )}

          <div className="flex items-center gap-2">
            {activeWorkspace && (
              <button
                type="button"
                onClick={handleOpenAddTask}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2D231E] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#3A2D27] sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Add Task</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('me')}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAE2DC] bg-white text-xs font-bold text-[#2D231E] shadow-xs hover:border-[#DFCFC6]"
              title={user?.name}
            >
              {getInitials(user?.name)}
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-[#F2C6C6] bg-[#FBEAEA] px-4 py-2.5 text-sm text-[#B53D3D]">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="ml-2">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {loadingWorkspaces ? (
          <div className="flex justify-center py-16 text-sm text-[#7A6E68]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C86A4A]" />
            <span>Loading workspaces...</span>
          </div>
        ) : !activeWorkspace ? (
          <div className="rounded-[28px] border border-[#EAE2DC] bg-white p-7 text-center shadow-[0_8px_30px_rgba(45,35,30,0.04)]">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F6E3DA] text-[#C86A4A]">
              <Users className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-[#2D231E]">
              Hi {user?.name}! Where does your team sync?
            </h1>
            <p className="mt-1.5 text-sm text-[#7A6E68]">
              Create a new workspace or join one using an invite code.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => setWorkspaceModalMode('create')}
                className="rounded-full bg-[#2D231E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3A2D27]"
              >
                Create a workspace
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceModalMode('join')}
                className="rounded-full border border-[#EAE2DC] bg-white px-6 py-3 text-sm font-semibold text-[#2D231E] hover:bg-[#FAF6F2]"
              >
                Join with an invite
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* HOME TAB */}
            {activeTab === 'home' && (
              <div className="space-y-5">
                <div className="flex items-end justify-between">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#2D231E]">
                      {getGreeting()}, {user?.name?.split(' ')[0]}
                    </h1>
                    <p className="mt-0.5 text-xs font-medium text-[#7A6E68]">
                      {new Date().toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE2DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#2D231E] shadow-xs hover:border-[#DFCFC6]"
                  >
                    {copiedInvite ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#3DA36E]" />
                        <span>Invite copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#C86A4A]" />
                        <span>Invite</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Member Quick Strip */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#7A6E68]">
                      Workspace members
                    </span>
                    {selectedMemberId && (
                      <button
                        type="button"
                        onClick={() => setSelectedMemberId(null)}
                        className="text-xs font-semibold text-[#C86A4A] hover:underline"
                      >
                        Show all
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {memberSections.map(({ member, tasks: mTasks }) => {
                      const isMe = member._id === user?._id;
                      const isSelected = selectedMemberId === member._id;
                      return (
                        <button
                          key={member._id}
                          type="button"
                          onClick={() =>
                            setSelectedMemberId((prev) =>
                              prev === member._id ? null : member._id
                            )
                          }
                          className={`flex min-w-[82px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 transition ${
                            isSelected || (isMe && !selectedMemberId)
                              ? 'border-[#2D231E] bg-[#2D231E] text-white'
                              : 'border-[#EAE2DC] bg-white text-[#2D231E] hover:border-[#DFCFC6]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${
                                isSelected || (isMe && !selectedMemberId)
                                  ? 'bg-white/20 text-white'
                                  : 'bg-[#F3E6DF] text-[#2D231E]'
                              }`}
                            >
                              {getInitials(member.name)}
                            </span>
                            <span className="text-sm font-bold">{mTasks.length}</span>
                          </div>
                          <span className="mt-1.5 max-w-[72px] truncate text-[11px] font-medium">
                            {isMe ? 'You' : member.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Separate User-Wise Task Sections */}
                {loadingTasks ? (
                  <div className="flex justify-center py-10 text-sm text-[#7A6E68]">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C86A4A]" />
                    <span>Loading tasks...</span>
                  </div>
                ) : focusedMemberSection ? (
                  <UserTaskSection
                    member={focusedMemberSection.member}
                    isCurrentUser={focusedMemberSection.member._id === user?._id}
                    tasks={focusedMemberSection.tasks}
                    onEditTask={handleOpenEditTask}
                    onDeleteTask={handleDeleteTask}
                    onOpenQuickStatus={setQuickStatusTask}
                  />
                ) : (
                  <div className="space-y-4">
                    {memberSections.map(({ member, tasks: memberTasks }) => (
                      <UserTaskSection
                        key={member._id}
                        member={member}
                        isCurrentUser={member._id === user?._id}
                        tasks={memberTasks}
                        onEditTask={handleOpenEditTask}
                        onDeleteTask={handleDeleteTask}
                        onOpenQuickStatus={setQuickStatusTask}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TASKS TAB */}
            {activeTab === 'tasks' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-bold tracking-tight text-[#2D231E]">Tasks</h1>
                  <div className="relative w-44 sm:w-56">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A49892]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search tasks..."
                      className="w-full rounded-full border border-[#EAE2DC] bg-white py-1.5 pr-3 pl-8 text-xs text-[#2D231E] placeholder-[#A49892] focus:border-[#2D231E] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 rounded-full bg-[#F3E6DF] p-1">
                  <button
                    type="button"
                    onClick={() => setTasksScope('mine')}
                    className={`rounded-full py-2 text-xs font-semibold transition ${
                      tasksScope === 'mine'
                        ? 'bg-white text-[#2D231E] shadow-xs'
                        : 'text-[#7A6E68] hover:text-[#2D231E]'
                    }`}
                  >
                    My tasks ({myTasks.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTasksScope('team')}
                    className={`rounded-full py-2 text-xs font-semibold transition ${
                      tasksScope === 'team'
                        ? 'bg-white text-[#2D231E] shadow-xs'
                        : 'text-[#7A6E68] hover:text-[#2D231E]'
                    }`}
                  >
                    Team tasks ({tasks.length - myTasks.length})
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['All', 'Pending', 'In Progress', 'Done'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        statusFilter === st
                          ? 'bg-[#2D231E] text-white'
                          : 'border border-[#EAE2DC] bg-white text-[#7A6E68] hover:text-[#2D231E]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {filteredSectionsForTasksTab.length === 0 ? (
                  <div className="rounded-[24px] border border-[#EAE2DC] bg-white p-6 text-center text-sm text-[#7A6E68]">
                    {tasksScope === 'team'
                      ? 'Invite teammates to see their tasks here.'
                      : 'No tasks match your filter.'}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredSectionsForTasksTab.map(({ member, tasks: memberTasks }) => (
                      <UserTaskSection
                        key={member._id}
                        member={member}
                        isCurrentUser={member._id === user?._id}
                        tasks={memberTasks}
                        onEditTask={handleOpenEditTask}
                        onDeleteTask={handleDeleteTask}
                        onOpenQuickStatus={setQuickStatusTask}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TEAM TAB */}
            {activeTab === 'team' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#2D231E]">Team</h1>
                    <p className="text-xs text-[#7A6E68]">
                      {activeWorkspace.name} · {activeWorkspace.members?.length || 1} member
                      {(activeWorkspace.members?.length || 1) === 1 ? '' : 's'}
                    </p>
                  </div>
                  {isOwner && (
                    <span className="rounded-full bg-[#F6E3DA] px-3 py-1 text-xs font-semibold text-[#A84D2E]">
                      Owner
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[#EAE2DC] bg-white p-4">
                  <div>
                    <p className="text-[11px] font-semibold text-[#7A6E68]">Invite code</p>
                    <code className="text-base font-bold tracking-wider text-[#2D231E]">
                      {activeWorkspace.inviteCode}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#2D231E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3A2D27]"
                  >
                    {copiedInvite ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Link copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy invite link</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="divide-y divide-[#F0E9E4] overflow-hidden rounded-[24px] border border-[#EAE2DC] bg-white">
                  {memberSections.map(({ member, tasks: memberTasks }) => {
                    const isMe = member._id === user?._id;
                    const memberIsOwner =
                      activeWorkspace.owner?._id === member._id ||
                      activeWorkspace.owner === member._id;
                    return (
                      <button
                        key={member._id}
                        type="button"
                        onClick={() => {
                          setSelectedMemberId(member._id);
                          setActiveTab('home');
                        }}
                        className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-[#FAF6F2]"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                              isMe
                                ? 'bg-[#2D231E] text-white'
                                : 'bg-[#F3E6DF] text-[#2D231E]'
                            }`}
                          >
                            {getInitials(member.name)}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-[#2D231E]">
                              {member.name}
                              {isMe && (
                                <span className="ml-1.5 text-xs font-medium text-[#7A6E68]">
                                  (You)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#7A6E68]">
                              {memberIsOwner ? 'Owner' : 'Member'} · {member.email}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#7A6E68]">
                          {memberTasks.length} tasks →
                        </span>
                      </button>
                    );
                  })}
                </div>

                {!isOwner && (
                  <button
                    type="button"
                    onClick={handleLeaveWorkspace}
                    className="w-full rounded-full border border-[#F2C6C6] bg-white py-2.5 text-xs font-semibold text-[#B53D3D] hover:bg-[#FBEAEA]"
                  >
                    Leave workspace
                  </button>
                )}
              </div>
            )}

            {/* ME TAB */}
            {activeTab === 'me' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-[24px] border border-[#EAE2DC] bg-white p-5">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2D231E] text-base font-bold text-white">
                      {getInitials(user?.name)}
                    </span>
                    <div>
                      <h1 className="text-lg font-bold text-[#2D231E]">{user?.name}</h1>
                      <p className="text-xs text-[#7A6E68]">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE2DC] bg-[#FAF6F2] px-3.5 py-2 text-xs font-semibold text-[#2D231E] hover:bg-[#F3E6DF]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-[#EAE2DC] bg-white p-4 text-center">
                    <p className="text-2xl font-bold text-[#2D231E]">{myPendingCount}</p>
                    <p className="mt-0.5 text-xs text-[#7A6E68]">Pending</p>
                  </div>
                  <div className="rounded-2xl border border-[#EAE2DC] bg-white p-4 text-center">
                    <p className="text-2xl font-bold text-[#2F649F]">{myInProgressCount}</p>
                    <p className="mt-0.5 text-xs text-[#7A6E68]">In Progress</p>
                  </div>
                  <div className="rounded-2xl border border-[#EAE2DC] bg-white p-4 text-center">
                    <p className="text-2xl font-bold text-[#2D7A53]">{myDoneCount}</p>
                    <p className="mt-0.5 text-xs text-[#7A6E68]">Done</p>
                  </div>
                </div>

                <UserTaskSection
                  member={user}
                  isCurrentUser
                  tasks={myTasks}
                  onEditTask={handleOpenEditTask}
                  onDeleteTask={handleDeleteTask}
                  onOpenQuickStatus={setQuickStatusTask}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Navigation Bar */}
      {activeWorkspace && (
        <nav
          aria-label="Primary navigation"
          className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#EAE2DC] bg-white/95 backdrop-blur-sm"
        >
          <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-2">
            {[
              { id: 'home', label: 'Home', icon: Home },
              { id: 'tasks', label: 'Tasks', icon: ListTodo },
              { id: 'team', label: 'Team', icon: Users },
              { id: 'me', label: 'Me', icon: User },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="flex flex-col items-center justify-center gap-1 py-1"
                >
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                      active ? 'bg-[#F6E3DA] text-[#C86A4A]' : 'text-[#7A6E68]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      active ? 'text-[#C86A4A]' : 'text-[#7A6E68]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <TaskFormModal
        isOpen={taskModalOpen}
        initialTask={editingTask}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTaskModal}
      />

      <QuickStatusSheet
        task={quickStatusTask}
        onClose={() => setQuickStatusTask(null)}
        onSelectStatus={handleQuickStatusChange}
        onEdit={handleOpenEditTask}
        onDelete={handleDeleteTask}
      />

      <WorkspaceModal
        mode={workspaceModalMode}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        userId={user?._id}
        onSelectWorkspace={handleSelectWorkspace}
        onCreateWorkspace={handleCreateWorkspace}
        onJoinWorkspace={handleJoinWorkspace}
        onChangeMode={setWorkspaceModalMode}
        onClose={() => setWorkspaceModalMode(null)}
      />
    </div>
  );
}
