import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useReminder } from '../hooks/useReminder';
import PullToRefresh from '../components/PullToRefresh';
import { Avatar, Card, Icon, IconButton, SectionHeader, SettingsRow, StatusChip, TagPill, TagStat, UpdateRow } from '../components/ui';
import { addDays, formatMonth, formatMonthShort, startOfDay } from '../lib/dates';
import { ownMeta, plural, statusKey, tagColorKey } from '../lib/tasks';
import { dayStreak, earlyBird, monthCount, onTimeRate } from '../lib/stats';

function Stat({ value, label, delay }) {
  return (
    <motion.div
      className="me-stat"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: 'spring', stiffness: 380, damping: 30 }}
    >
      <b>{value}</b>
      <span>{label}</span>
    </motion.div>
  );
}

/** "26 Me" */
export default function MePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { active, myTasks, workspaces, tags, refresh } = useData();
  const { openAccount, openQuickStatus, openReminder, openManageTags, openSwitchWorkspace } = useSheets();
  const [reminder] = useReminder();

  const streak = useMemo(() => dayStreak(myTasks), [myTasks]);
  const month = useMemo(() => monthCount(myTasks), [myTasks]);
  const onTime = useMemo(() => onTimeRate(myTasks), [myTasks]);
  const early = useMemo(() => earlyBird(myTasks), [myTasks]);

  // Last 7 days, one bar each; taller = more updates, accent = before 10 AM.
  const bars = useMemo(() => {
    const today = startOfDay();
    return Array.from({ length: 6 }, (_, i) => {
      const day = addDays(today, i - 5);
      const next = addDays(day, 1);
      const items = myTasks.filter((t) => {
        const d = new Date(t.createdAt);
        return d >= day && d < next;
      });
      const first = items.reduce((m, t) => Math.min(m, new Date(t.createdAt).getHours()), 24);
      return { key: day.getTime(), n: items.length, early: first < 10, label: 'MTWTFSS'[(day.getDay() + 6) % 7] };
    });
  }, [myTasks]);
  const maxBar = Math.max(1, ...bars.map((b) => b.n));

  const tagTotal = tags.reduce((s, t) => s + t.count, 0);
  const open = useMemo(
    () =>
      myTasks
        .filter((t) => t.status !== 'Done')
        .sort((a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0))
        .slice(0, 4),
    [myTasks]
  );

  return (
    <PullToRefresh onRefresh={refresh}>
      <div className="scr scr-me">
        <motion.div className="me-head" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Avatar name={user?.name} seed={user?._id} size="lg" />
          <div className="member-id">
            <h1>{user?.name}</h1>
            <span>
              {active?.category || 'Team'} · {active?.name}
            </span>
          </div>
          <IconButton icon="settings-outline-rounded" label="Account settings" onClick={openAccount} />
        </motion.div>

        <div className="sec-card sec-first">
          <div className="me-card">
            <div className="early">
              <span className="bars" aria-hidden="true">
                {bars.map((b, i) => {
                  const h = Math.max(3, Math.round((b.n / maxBar) * 22));
                  return (
                    <motion.i
                      key={b.key}
                      data-early={b.early ? 'yes' : 'no'}
                      style={{ height: h, transformOrigin: 'bottom' }}
                      initial={{ scaleY: 3 / h }}
                      animate={{ scaleY: 1 }}
                      transition={{ delay: 0.1 + i * 0.05, type: 'spring', stiffness: 260, damping: 18 }}
                    />
                  );
                })}
              </span>
              <span className="early-tx">
                <b>{early.total && early.early / early.total >= 0.5 ? 'Early bird' : 'Your rhythm'}</b>
                <span>
                  {early.total
                    ? `${early.early} of ${plural(early.total, 'update')} before 10 AM in ${formatMonth()}`
                    : `No updates yet in ${formatMonth()}`}
                </span>
              </span>
            </div>
            <div className="me-stats">
              <Stat value={streak} label="day streak" delay={0.05} />
              <Stat value={month} label={`updates in ${formatMonthShort()}`} delay={0.1} />
              <Stat value={onTime === null ? '—' : `${onTime}%`} label="on time" delay={0.15} />
            </div>
          </div>
        </div>

        {tags.length > 0 && (
          <div className="sec-card">
            <div className="me-card">
              <div className="bytag-head">
                <b>By tag</b>
                <span>{formatMonth()} · only you</span>
                <span style={{ flex: 1 }} />
                <button type="button" className="link-accent tap" onClick={openManageTags}>
                  Manage
                </button>
              </div>
              <div className="tag-bar">
                {tags
                  .filter((t) => t.count)
                  .map((t, i) => (
                    <motion.i
                      key={t.name}
                      data-color={tagColorKey(t.color)}
                      initial={{ flexGrow: 0 }}
                      animate={{ flexGrow: t.count }}
                      transition={{ delay: 0.1 + i * 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    />
                  ))}
                <i className="tag-bar-rest" style={{ flexGrow: Math.max(1, Math.round(tagTotal / 8)) }} />
              </div>
              <div className="tag-stats">
                {tags.map((t) => (
                  <TagStat
                    key={t.name}
                    color={tagColorKey(t.color)}
                    label={t.name}
                    count={t.count}
                    done={t.count ? `· ${Math.round((t.done / t.count) * 100)}% done` : '· unused'}
                    onClick={() => navigate(`/updates?tag=${encodeURIComponent(t.name)}`)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="sec">
          <SectionHeader title="Your open updates" link="See all" onLink={() => navigate('/updates')} />
        </div>
        <div className="sec-card">
          <Card>
            {open.length ? (
              open.map((t, i) => (
                <UpdateRow
                  key={t._id}
                  divider={i < open.length - 1}
                  title={t.title}
                  meta={ownMeta(t)}
                  tag={t.tag?.name ? <TagPill color={tagColorKey(t.tag.color)} label={t.tag.name} /> : null}
                  status={<StatusChip status={statusKey(t)} editable onClick={() => openQuickStatus(t)} />}
                  onClick={() => openQuickStatus(t)}
                />
              ))
            ) : (
              <div className="empty">
                <span className="empty-ic">
                  <Icon name="celebration-outline-rounded" />
                </span>
                <b>All caught up</b>
                <p>Nothing pending or in progress.</p>
              </div>
            )}
          </Card>
        </div>

        <div className="sec-card sec-settings">
          <Card>
            <SettingsRow icon="alarm-outline-rounded" label="Daily reminder" value={reminder.on ? reminder.label : 'Off'} onClick={openReminder} />
            <SettingsRow icon="sell-outline-rounded" label="Your tags" value={String(tags.length)} onClick={openManageTags} />
            <SettingsRow
              icon="groups-outline-rounded"
              label="Workspaces"
              value={String(workspaces.length)}
              divider={false}
              onClick={openSwitchWorkspace}
            />
          </Card>
        </div>
      </div>
    </PullToRefresh>
  );
}
