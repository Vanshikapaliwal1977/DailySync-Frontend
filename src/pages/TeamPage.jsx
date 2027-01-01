import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../services/api';
import PullToRefresh from '../components/PullToRefresh';
import { PresenceAvatar, PresenceText } from '../components/Presence';
import { Avatar, Card, Icon, IconButton, InviteCodeRow, MemberRow, WorkspaceBadge } from '../components/ui';
import { formatInviteCode, inviteLink, sameId } from '../lib/people';
import { plural } from '../lib/tasks';
import { memberCounts, thisWeek } from '../lib/stats';
import { shareInvite } from '../lib/share';
import { haptic } from '../lib/haptics';

/** "23 Team" */
export default function TeamPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { active, tasks, refresh, leaveWorkspace } = useData();
  const { openWorkspaceSettings, confirm } = useSheets();
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const rows = useMemo(() => memberCounts(active?.members, tasks, user?._id), [active, tasks, user]);
  const weekTotal = useMemo(() => thisWeek(tasks).length, [tasks]);
  if (!active) return null;
  const isOwner = sameId(active.owner, user?._id);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink(active.inviteCode));
      haptic.success();
      setCopied(true);
      toast.show({ message: `Invite link for ${formatInviteCode(active.inviteCode)} copied`, icon: 'content-copy-outline-rounded' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.show({ tone: 'error', message: 'Could not copy the link' });
    }
  };

  const leave = async () => {
    if (isOwner) {
      toast.show({
        message: "Owners can't leave their own workspace — it would lose its owner.",
        icon: 'workspace-premium-outline-rounded',
        duration: 3600,
      });
      return;
    }
    const ok = await confirm({
      title: `Leave ${active.name}?`,
      message: "You'll stop seeing its updates. Your own updates stay for the team. You can rejoin with the invite code.",
      confirmLabel: 'Leave workspace',
      tone: 'danger',
      icon: 'logout-rounded',
    });
    if (!ok) return;
    try {
      const rest = await leaveWorkspace(active._id);
      toast.show({ message: `You left ${active.name}`, icon: 'logout-rounded' });
      navigate(rest.length ? '/' : '/setup', { replace: true });
    } catch (err) {
      toast.show({ tone: 'error', message: errorMessage(err, 'Could not leave the workspace') });
    }
  };

  return (
    <PullToRefresh onRefresh={refresh}>
      <div className="scr scr-team">
        <div className="page-title">
          <div className="page-title-row">
            <h1>Team</h1>
            <IconButton icon="settings-outline-rounded" label="Workspace settings" onClick={openWorkspaceSettings} />
          </div>
        </div>
        <div className="team-sub">
          <span className="team-ws">
            <WorkspaceBadge name={active.name} color={active.color} />
            <span>
              <b>{active.name}</b> · {plural(active.members?.length || 0, 'member')} · {active.category || 'Design'}
            </span>
          </span>
          <span className="role-pill">
            {isOwner && <Icon name="workspace-premium-outline-rounded" />}
            {isOwner ? 'Owner' : 'Member'}
          </span>
        </div>

        <div className="pad" style={{ paddingTop: 16 }}>
          <InviteCodeRow
            code={formatInviteCode(active.inviteCode)}
            copied={copied}
            onCopy={copy}
            onInvite={() => shareInvite(active, toast)}
          />
        </div>

        <div className="members-head">
          <b>Members · {active.members?.length || 0}</b>
          <span>{plural(weekTotal, 'update')} this week</span>
        </div>
        <div className="sec-card">
          <Card>
            {rows.map(({ member, count, you }, i) => (
              <motion.div
                key={member._id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.035, type: 'spring', stiffness: 400, damping: 32 }}
              >
                <MemberRow
                  you={you}
                  divider={i < rows.length - 1}
                  name={member.name}
                  role={
                    <>
                      {sameId(active.owner, member._id) && 'Owner · '}
                      <PresenceText id={member._id} fallback="Member" />
                    </>
                  }
                  count={count}
                  avatar={<PresenceAvatar id={member._id} name={member.name} />}
                  onClick={() => navigate(you ? '/me' : `/team/${member._id}`)}
                />
              </motion.div>
            ))}
          </Card>
        </div>

        {rows.length <= 1 && (
          <div className="pad invite-hint">
            <Avatar name="?" size="sm" />
            Share the code above — teammates appear here as soon as they join.
          </div>
        )}

        <div className="pad leave-row">
          <button type="button" className="danger-link tap" onClick={leave}>
            <Icon name="logout-rounded" />
            Leave workspace
          </button>
        </div>
      </div>
    </PullToRefresh>
  );
}
