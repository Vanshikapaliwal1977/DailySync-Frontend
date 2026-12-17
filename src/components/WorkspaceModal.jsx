import { useState } from 'react';
import { ArrowRight, Check, Loader2, Plus, UserPlus, X } from 'lucide-react';

const WORKSPACE_COLORS = ['#5A8F76', '#486D96', '#C86A4A', '#C88A32', '#7B5EA7'];
const CATEGORIES = ['Design', 'Dev', 'Ops', 'Other'];

export default function WorkspaceModal({
  mode, // 'switch' | 'create' | 'join' | null
  workspaces,
  activeWorkspaceId,
  userId,
  onSelectWorkspace,
  onCreateWorkspace,
  onJoinWorkspace,
  onChangeMode,
  onClose,
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(WORKSPACE_COLORS[0]);
  const [category, setCategory] = useState('Design');
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!mode) return null;

  const extractInviteCode = (raw) => {
    const trimmed = raw.trim();
    const joinMatch = trimmed.match(/\/join\/([a-zA-Z0-9_-]+)/);
    return joinMatch ? joinMatch[1] : trimmed;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Workspace name must be at least 2 characters.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onCreateWorkspace({ name: name.trim(), color, category });
      setName('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    const code = extractInviteCode(inviteCode);
    if (!code) {
      setError('Please enter an invite code or link.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onJoinWorkspace(code);
      setInviteCode('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired invite code.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2D231E]/40 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-t-[28px] border border-[#EAE2DC] bg-[#FAF6F2] p-5 shadow-xl sm:rounded-[28px] sm:p-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#DFCFC6] sm:hidden" />

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#2D231E]">
            {mode === 'switch'
              ? 'Your workspaces'
              : mode === 'create'
                ? 'New workspace'
                : 'Join a workspace'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#7A6E68] hover:text-[#2D231E]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-2xl border border-[#F2C6C6] bg-[#FBEAEA] px-3.5 py-2.5 text-sm text-[#B53D3D]">
            {error}
          </div>
        )}

        {mode === 'switch' && (
          <div className="space-y-4">
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {workspaces.map((ws) => {
                const isActive = ws._id === activeWorkspaceId;
                const isOwner = ws.owner?._id === userId || ws.owner === userId;
                return (
                  <button
                    key={ws._id}
                    type="button"
                    onClick={() => {
                      onSelectWorkspace(ws._id);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition ${
                      isActive
                        ? 'border-[#2D231E] bg-white shadow-xs'
                        : 'border-[#EAE2DC] bg-white/80 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                        style={{ backgroundColor: ws.color || '#5A8F76' }}
                      >
                        {ws.name?.[0]?.toUpperCase() || 'W'}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#2D231E]">{ws.name}</p>
                        <p className="text-xs text-[#7A6E68]">
                          {isOwner ? 'Owner' : 'Member'} · {ws.members?.length || 1} member
                          {(ws.members?.length || 1) === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>
                    {isActive && (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2D231E] text-white">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  onChangeMode('create');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#2D231E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#3A2D27]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create new</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  onChangeMode('join');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#EAE2DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#2D231E] hover:bg-[#F3E6DF]/50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Join with code</span>
              </button>
            </div>
          </div>
        )}

        {mode === 'create' && (
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border border-[#EAE2DC] bg-white p-3.5">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold text-white"
                style={{ backgroundColor: color }}
              >
                {name.trim()?.[0]?.toUpperCase() || 'W'}
              </span>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#7A6E68]">Workspace colour</p>
                <div className="flex gap-2">
                  {WORKSPACE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`h-6 w-6 rounded-full transition ${
                        color === c ? 'ring-2 ring-[#2D231E] ring-offset-2' : ''
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`Select color ${c}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="ws-name"
                className="mb-1.5 block text-xs font-semibold text-[#2D231E]"
              >
                Workspace name
              </label>
              <input
                id="ws-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pinecone Studio"
                className="w-full rounded-2xl border border-[#EAE2DC] bg-white px-4 py-3 text-sm text-[#2D231E] placeholder-[#A49892] focus:border-[#2D231E] focus:outline-none"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#2D231E]">
                What does the team work on?
              </span>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      category === cat
                        ? 'bg-[#2D231E] text-white'
                        : 'border border-[#EAE2DC] bg-white text-[#7A6E68] hover:text-[#2D231E]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2D231E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3A2D27] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Create workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}

        {mode === 'join' && (
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label
                htmlFor="ws-invite"
                className="mb-1.5 block text-xs font-semibold text-[#2D231E]"
              >
                Invite code or link
              </label>
              <input
                id="ws-invite"
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Paste invite code or link"
                className="w-full rounded-2xl border border-[#EAE2DC] bg-white px-4 py-3 text-sm text-[#2D231E] placeholder-[#A49892] focus:border-[#2D231E] focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-[#7A6E68]">
                Ask your workspace owner to tap Copy invite and send it to you.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2D231E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3A2D27] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Join workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

