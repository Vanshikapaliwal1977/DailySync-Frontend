import { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import Sheet, { SheetHeader } from '../components/Sheet';
import { Avatar, Card, Icon, IconButton, StatusChip, UpdateRow } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { firstName, idOf, sameId } from '../lib/people';
import { dayGroupLabel, formatTime } from '../lib/dates';
import { statusKey } from '../lib/tasks';

/** Teammates' recent updates, newest first, with the unseen ones marked. */
export default function NotificationsSheet({ open, onClose }) {
  const { user } = useAuth();
  const { tasks, active, seen, markSeen } = useData();
  const navigate = useNavigate();
  const key = `notif:${active?._id}`;
  const since = useRef(seen[key] ? new Date(seen[key]).getTime() : Date.now() - 24 * 3600 * 1000);

  const items = useMemo(
    () =>
      tasks
        .filter((t) => !sameId(t.createdBy, user._id))
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 25),
    [tasks, user._id]
  );

  useEffect(() => () => markSeen(key), [key, markSeen]);

  return (
    <Sheet open={open} onClose={onClose} label="Activity">
      <SheetHeader
        title="Activity"
        subtitle={`What your team posted in ${active?.name ?? 'this workspace'}`}
        action={<IconButton icon="close-rounded" label="Close" onClick={onClose} />}
      />
      {items.length ? (
        <Card style={{ marginTop: 16 }}>
          {items.map((t, i) => {
            const fresh = new Date(t.updatedAt).getTime() > since.current;
            const { day } = dayGroupLabel(t.updatedAt);
            return (
              <motion.div
                key={t._id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i, 8) * 0.03 }}
                style={{ position: 'relative' }}
              >
                {fresh && <i className="fresh-dot pulse-ring" />}
                <UpdateRow
                  divider={i < items.length - 1}
                  title={t.title}
                  meta={`${firstName(t.createdBy?.name)} · ${day === 'Today' ? formatTime(t.updatedAt) : day}`}
                  lead={<Avatar name={t.createdBy?.name} seed={idOf(t.createdBy)} />}
                  status={<StatusChip status={statusKey(t)} />}
                  onClick={() => {
                    onClose();
                    navigate(`/team/${idOf(t.createdBy)}`);
                  }}
                />
              </motion.div>
            );
          })}
        </Card>
      ) : (
        <div className="empty" style={{ marginTop: 24 }}>
          <span className="empty-ic">
            <Icon name="notifications-off-outline-rounded" />
          </span>
          <b>All quiet for now</b>
          <span>When teammates post updates, they show up here.</span>
        </div>
      )}
    </Sheet>
  );
}
