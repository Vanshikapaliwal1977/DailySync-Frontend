import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import Sheet from '../components/Sheet';
import { Button, Card, WorkspaceRow } from '../components/ui';
import { SkeletonLine } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { sameId } from '../lib/people';
import { startOfWeek } from '../lib/dates';
import { plural } from '../lib/tasks';
import { haptic } from '../lib/haptics';

/** "25 Switch Workspace" */
export default function SwitchWorkspaceSheet({ open, onClose }) {
  const { user } = useAuth();
  const { workspaces, active, setActiveId, fetchWorkspaceTasks, seen } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const [stats, setStats] = useState({});

  useEffect(() => {
    let cancelled = false;
    const weekStart = startOfWeek().getTime();
    workspaces.forEach(async (w) => {
      try {
        const tasks = await fetchWorkspaceTasks(w._id);
        if (cancelled) return;
        const since = new Date(seen[`ws:${w._id}`] || 0).getTime();
        setStats((s) => ({
          ...s,
          [w._id]: {
            week: tasks.filter((t) => new Date(t.createdAt).getTime() >= weekStart).length,
            fresh: tasks.filter(
              (t) => !sameId(t.createdBy, user._id) && new Date(t.createdAt).getTime() > since
            ).length,
          },
        }));
      } catch {
        // counts are a nicety; leave the row without them
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaces]);

  const metaFor = (w) => {
    const owner = sameId(w.owner, user._id);
    const s = stats[w._id];
    const role = owner ? 'Owner' : 'Member';
    if (!s) return null;
    const current = sameId(w, active);
    if (current || owner) return `${role} · ${plural(s.week, 'update')} this week`;
    const parts = [role, plural(w.members.length, 'member')];
    if (s.fresh) parts.push(`${s.fresh} new ${s.fresh === 1 ? 'update' : 'updates'}`);
    return parts.join(' · ');
  };

  const go = (path) => {
    onClose();
    setTimeout(() => navigate(path), 120);
  };

  return (
    <Sheet open={open} onClose={onClose} label="Your workspaces">
      <div className="sheet-head">
        <h2 className="sheet-title">Your workspaces</h2>
        <span className="mono" style={{ color: 'var(--color-ink-70)' }}>
          {workspaces.length}
        </span>
      </div>
      <Card style={{ marginTop: 16 }}>
        {workspaces.map((w, i) => {
          const current = sameId(w, active);
          const s = stats[w._id];
          const meta = metaFor(w);
          const trailing = current ? 'current' : s?.fresh ? 'new' : 'chevron';
          return (
            <motion.div
              key={w._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <WorkspaceRow
                name={w.name}
                color={w.color}
                meta={meta ?? <SkeletonLine width={150} height={10} style={{ marginTop: 3 }} />}
                trailing={trailing}
                divider={i < workspaces.length - 1}
                onClick={() => {
                  if (current) return onClose();
                  haptic.select();
                  setActiveId(w._id);
                  onClose();
                  toast.show({ message: `Switched to ${w.name}`, icon: 'swap-horiz-rounded' });
                }}
              />
            </motion.div>
          );
        })}
      </Card>
      <div className="btn-pair" style={{ marginTop: 16 }}>
        <Button onClick={() => go('/workspace/new')}>Create new</Button>
        <Button tone="secondary" onClick={() => go('/join')}>
          Join with code
        </Button>
      </div>
    </Sheet>
  );
}
