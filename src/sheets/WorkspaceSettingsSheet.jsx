import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sheet, { SheetHeader } from '../components/Sheet';
import { Card, IconButton, SettingsRow, Spinner, WorkspaceBadge } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../services/api';
import { formatInviteCode, inviteLink, sameId } from '../lib/people';
import { shareInvite } from '../lib/share';

/** Opened from the gear on "23 Team". */
export default function WorkspaceSettingsSheet({ open, onClose }) {
  const { user } = useAuth();
  const { active, regenerateInvite, leaveWorkspace } = useData();
  const { confirm, openSwitchWorkspace } = useSheets();
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState('');
  if (!active) return null;
  const isOwner = sameId(active.owner, user._id);

  const regenerate = async () => {
    const ok = await confirm({
      title: 'Make a new invite code?',
      message: `The current code ${formatInviteCode(active.inviteCode)} stops working. People already in the workspace stay in.`,
      confirmLabel: 'New code',
      tone: 'accent',
      icon: 'refresh-rounded',
    });
    if (!ok) return;
    setBusy('regen');
    try {
      const ws = await regenerateInvite(active._id);
      toast.show(`New code: ${formatInviteCode(ws.inviteCode)}`);
    } catch (err) {
      toast.show({ tone: 'error', message: errorMessage(err) });
    } finally {
      setBusy('');
    }
  };

  const leave = async () => {
    const ok = await confirm({
      title: `Leave ${active.name}?`,
      message: 'Your updates stay with the team. You can rejoin later with an invite code.',
      confirmLabel: 'Leave',
      icon: 'logout-rounded',
    });
    if (!ok) return;
    setBusy('leave');
    try {
      const rest = await leaveWorkspace(active._id);
      onClose();
      toast.show(`You left ${active.name}`);
      if (!rest.length) navigate('/setup', { replace: true });
    } catch (err) {
      toast.show({ tone: 'error', message: errorMessage(err) });
    } finally {
      setBusy('');
    }
  };

  return (
    <Sheet open={open} onClose={onClose} label="Workspace settings">
      <SheetHeader
        title="Workspace"
        subtitle={`${active.members.length} members · ${active.category || 'Team'}`}
        action={<IconButton icon="close-rounded" label="Close" onClick={onClose} />}
      />
      <div className="ws-hero">
        <WorkspaceBadge name={active.name} color={active.color} className="ws-hero-badge" />
        <div style={{ minWidth: 0 }}>
          <b className="ellipsis" style={{ display: 'block', fontSize: 'var(--text-lg)' }}>
            {active.name}
          </b>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-70)' }}>
            {isOwner ? 'You own this workspace' : `Owned by ${active.owner?.name}`}
          </span>
        </div>
      </div>
      <Card>
        <SettingsRow
          icon="share-outline-rounded"
          label="Share invite link"
          value={formatInviteCode(active.inviteCode)}
          onClick={() => shareInvite(active, toast)}
        />
        <SettingsRow
          icon="content-copy-outline-rounded"
          label="Copy invite link"
          onClick={async () => {
            await navigator.clipboard?.writeText(inviteLink(active.inviteCode));
            toast.show('Invite link copied');
          }}
        />
        {isOwner && (
          <SettingsRow
            icon="refresh-rounded"
            label="New invite code"
            onClick={regenerate}
            trailing={busy === 'regen' ? <Spinner size={18} /> : undefined}
          />
        )}
        <SettingsRow
          icon="swap-horiz-rounded"
          label="Switch workspace"
          divider={!isOwner}
          onClick={() => {
            onClose();
            setTimeout(openSwitchWorkspace, 150);
          }}
        />
        {!isOwner && (
          <SettingsRow
            icon="logout-rounded"
            label="Leave workspace"
            tone="danger"
            divider={false}
            onClick={leave}
            trailing={busy === 'leave' ? <Spinner size={18} /> : undefined}
          />
        )}
      </Card>
    </Sheet>
  );
}
