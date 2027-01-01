import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useNotificationCount } from '../hooks/useNotificationCount';
import PullToRefresh from '../components/PullToRefresh';
import { PresenceAvatar, PresenceText } from '../components/Presence';
import { Card, DayHeader, Icon, IconButton, StatusChip, UpdateRow } from '../components/ui';
import { EmptyCard } from './HomePage';
import { dayGroupLabel, dueAsLocal, formatDay, formatTime, isSameDay } from '../lib/dates';
import { firstName, sameId } from '../lib/people';
import { groupByDay, plural, STATUS_LABEL, statusKey } from '../lib/tasks';
import { byAuthor, lastPosted, thisWeek } from '../lib/stats';

/** "22 Member": one teammate's updates, read-only. */
export default function MemberPage() {
  const { memberId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { active, tasks, refresh } = useData();
  const { openNotifications } = useSheets();
  const unread = useNotificationCount();
  const [status, setStatus] = useState('');

  const member = active?.members?.find((m) => sameId(m, memberId));
  const theirs = useMemo(() => byAuthor(tasks, memberId), [tasks, memberId]);
  const counts = useMemo(() => {
    const c = { done: 0, progress: 0, pending: 0 };
    theirs.forEach((t) => (c[statusKey(t)] += 1));
    return c;
  }, [theirs]);
  const visible = status ? theirs.filter((t) => statusKey(t) === status) : theirs;
  const groups = useMemo(() => groupByDay(visible), [visible]);

  if (sameId(memberId, user?._id)) return <Navigate to="/me" replace />;
  if (!active) return null;

  const name = member?.name || theirs[0]?.createdBy?.name || 'Teammate';
  const last = lastPosted(tasks, memberId);
  const lastText = last
    ? `last update ${isSameDay(last, new Date()) ? formatTime(last) : formatDay(last)}`
    : 'no updates yet';
  const role = sameId(active.owner, memberId) ? 'Owner' : active.category || 'Member';

  return (
    <PullToRefresh onRefresh={refresh}>
      <div className="scr scr-member">
        <div className="nav-row">
          <IconButton icon="arrow-back-rounded" label="Back" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/team'))} />
          <b>Teammate</b>
          <IconButton
            icon="notifications-outline-rounded"
            label="Activity"
            badge={unread ? (unread > 9 ? '9+' : unread) : undefined}
            onClick={openNotifications}
          />
        </div>

        <motion.div
          className="member-head"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        >
          <PresenceAvatar id={memberId} name={name} size="lg" />
          <div className="member-id">
            <h1>{name}</h1>
            <span>
              {role} · <PresenceText id={memberId} fallback={lastText} />
            </span>
          </div>
          <div className="member-count">
            <b>{thisWeek(theirs).length}</b>
            <span>this week</span>
          </div>
        </motion.div>

        <div className="chip-row count-pills">
          {['done', 'progress', 'pending'].map((k) => (
            <motion.button
              key={k}
              type="button"
              className="count-pill"
              data-status={k}
              data-active={status === k ? 'yes' : 'no'}
              whileTap={{ scale: 0.94 }}
              onClick={() => setStatus((s) => (s === k ? '' : k))}
            >
              <i />
              {counts[k]} {k === 'progress' ? 'In progress' : STATUS_LABEL[k]}
            </motion.button>
          ))}
        </div>

        <div className="groups">
          {groups.length === 0 ? (
            <EmptyCard
              icon="inbox-outline-rounded"
              title={status ? `No ${STATUS_LABEL[status].toLowerCase()} updates` : `${firstName(name)} hasn't posted yet`}
              body={status ? 'Tap the filter again to see everything.' : 'Their updates will show up here.'}
            />
          ) : (
            <AnimatePresence initial={false} mode="popLayout">
              {groups.map((g) => {
                const { day, date } = dayGroupLabel(g.date);
                return (
                  <motion.section
                    key={g.key}
                    className="day-group"
                    layout="position"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <DayHeader day={day} date={date} count={plural(g.items.length, 'update')} />
                    <Card>
                      {g.items.map((t, i) => (
                        <UpdateRow
                          key={t._id}
                          divider={i < g.items.length - 1}
                          title={t.title}
                          meta={[
                            t.priority,
                            t.status !== 'Done' && t.dueDate ? `Due ${formatDay(dueAsLocal(t.dueDate))}` : null,
                            formatTime(t.createdAt),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                          status={<StatusChip status={statusKey(t)} />}
                        />
                      ))}
                    </Card>
                  </motion.section>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        <p className="lock-note pad">
          <Icon name="lock-outline-rounded" />
          Only {firstName(name)} can edit or delete these
        </p>
      </div>
    </PullToRefresh>
  );
}
