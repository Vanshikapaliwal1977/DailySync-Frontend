import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useNotificationCount } from '../hooks/useNotificationCount';
import { useIsDesktop } from '../hooks/useMedia';
import PullToRefresh from '../components/PullToRefresh';
import { SkeletonRows, SkeletonTiles } from '../components/Skeleton';
import {
  Avatar,
  Card,
  CountTile,
  Icon,
  IconButton,
  SectionHeader,
  StatusChip,
  UpdateRow,
  WorkspaceSwitcher,
} from '../components/ui';
import { formatDay, formatWeekRange, greeting } from '../lib/dates';
import { firstName, idOf, sameId } from '../lib/people';
import { ownMeta, statusKey, teamMeta } from '../lib/tasks';
import { memberCounts } from '../lib/stats';

const listAnim = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const rowSpring = { type: 'spring', stiffness: 400, damping: 32 };
const rowAnim = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: rowSpring },
};

export function EmptyCard({ icon, title, body, action }) {
  return (
    <Card>
      <div className="empty">
        <span className="empty-ic">
          <Icon name={icon} />
        </span>
        <b>{title}</b>
        {body && <p>{body}</p>}
        {action}
      </div>
    </Card>
  );
}

/** "17 Home" */
export default function HomePage() {
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const { user } = useAuth();
  const { active, tasks, myTasks, loadingTasks, refresh } = useData();
  const { openSwitchWorkspace, openNotifications, openQuickStatus, openAccount } = useSheets();
  const unread = useNotificationCount();

  const tiles = useMemo(() => memberCounts(active?.members, tasks, user?._id), [active, tasks, user]);
  const mine = useMemo(
    () =>
      [...myTasks]
        .sort((a, b) => (a.status === 'Done') - (b.status === 'Done') || new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 3),
    [myTasks]
  );
  const team = useMemo(
    () =>
      tasks
        .filter((t) => !sameId(t.createdBy, user?._id))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 4),
    [tasks, user]
  );

  return (
    <PullToRefresh onRefresh={refresh}>
      <div className="scr scr-home">
        <div className="home-top">
          {active && !desktop && <WorkspaceSwitcher name={active.name} color={active.color} onClick={openSwitchWorkspace} />}
          <span style={{ flex: 1 }} />
          <IconButton
            icon="notifications-outline-rounded"
            label="Activity"
            badge={unread ? (unread > 9 ? '9+' : unread) : undefined}
            onClick={openNotifications}
          />
          {!desktop && (
            <button type="button" className="tap" aria-label="Account" onClick={openAccount} style={{ display: 'flex' }}>
              <Avatar name={user?.name} seed={user?._id} size="lg" ring="white" />
            </button>
          )}
        </div>

        <div className="home-greet">
          <h1>
            {greeting()}, {firstName(user?.name)}
          </h1>
          <span>{formatDay(new Date())}</span>
        </div>

        <div className="sec">
          <SectionHeader title="Updates this week" link={formatWeekRange()} linkTone="muted" />
        </div>
        <div className="tiles hscroll">
          {loadingTasks && !tasks.length ? (
            <SkeletonTiles count={5} />
          ) : (
            tiles.map(({ member, count, you }, i) => (
              <motion.div
                key={member._id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04, type: 'spring', stiffness: 400, damping: 28 }}
              >
                <CountTile
                  tone={you ? 'you' : 'teammate'}
                  count={count}
                  name={you ? 'You' : firstName(member.name)}
                  avatar={<Avatar name={member.name} seed={member._id} />}
                  onClick={() => navigate(you ? '/updates' : `/team/${member._id}`)}
                />
              </motion.div>
            ))
          )}
        </div>

        <div className="sec">
          <SectionHeader title="Your recent updates" link="See all" onLink={() => navigate('/updates')} />
        </div>
        <div className="sec-card">
          {loadingTasks && !tasks.length ? (
            <Card>
              <SkeletonRows count={2} />
            </Card>
          ) : mine.length ? (
            <Card>
              <motion.div variants={listAnim} initial="hidden" animate="show">
                <AnimatePresence initial={false} mode="popLayout">
                  {mine.map((t, i) => (
                    <motion.div
                      key={t._id}
                      variants={rowAnim}
                      layout
                      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}
                      transition={rowSpring}
                    >
                      <UpdateRow
                        divider={i < mine.length - 1}
                        title={t.title}
                        meta={ownMeta(t)}
                        done={t.status === 'Done'}
                        status={<StatusChip status={statusKey(t)} editable onClick={() => openQuickStatus(t)} />}
                        onClick={() => openQuickStatus(t)}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            </Card>
          ) : (
            <EmptyCard
              icon="sunny-outline-rounded"
              title="Nothing posted yet today"
              body="Type what you're working on below — it takes a few seconds."
            />
          )}
        </div>

        <div className="sec sec-lg">
          <SectionHeader title="Team updates" link="See all" onLink={() => navigate('/updates?view=team')} />
        </div>
        <div className="sec-card">
          {loadingTasks && !tasks.length ? (
            <Card>
              <SkeletonRows count={3} lead />
            </Card>
          ) : team.length ? (
            <Card>
              <motion.div variants={listAnim} initial="hidden" animate="show">
                {team.map((t, i) => (
                  <motion.div key={t._id} variants={rowAnim}>
                    <UpdateRow
                      divider={i < team.length - 1}
                      title={t.title}
                      meta={teamMeta(t, firstName(t.createdBy?.name), { withPriority: false })}
                      lead={<Avatar name={t.createdBy?.name} seed={idOf(t.createdBy)} />}
                      done={t.status === 'Done'}
                      status={<StatusChip status={statusKey(t)} />}
                      onClick={() => navigate(`/team/${idOf(t.createdBy)}`)}
                    />
                  </motion.div>
                ))}
              </motion.div>
            </Card>
          ) : (
            <EmptyCard
              icon="groups-outline-rounded"
              title="Your team is quiet so far"
              body="Invite teammates with your workspace code from the Team tab."
              action={
                <button type="button" className="link-accent tap" onClick={() => navigate('/team')}>
                  Open Team
                </button>
              }
            />
          )}
        </div>
      </div>
    </PullToRefresh>
  );
}
