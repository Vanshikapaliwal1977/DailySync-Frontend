import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useDeleteWithUndo } from '../hooks/useTaskActions';
import PullToRefresh from '../components/PullToRefresh';
import SwipeRow from '../components/SwipeRow';
import { SkeletonRows } from '../components/Skeleton';
import {
  Avatar,
  Card,
  DayHeader,
  FilterChip,
  Icon,
  IconButton,
  SegmentTabs,
  StatusChip,
  TagFilterChip,
  TagPill,
  UpdateRow,
} from '../components/ui';
import { EmptyCard } from './HomePage';
import { dayGroupLabel } from '../lib/dates';
import { firstName, idOf, sameId } from '../lib/people';
import { groupByDay, ownMeta, plural, STATUS_LABEL, statusKey, tagColorKey, teamMeta } from '../lib/tasks';

const STATUS_FILTERS = ['all', 'pending', 'progress', 'done'];
const rowSpring = { type: 'spring', stiffness: 520, damping: 42, mass: 0.7 };

/** One day's group of updates. */
function DayGroup({ group, children, count }) {
  const { day, date } = dayGroupLabel(group.date);
  return (
    <motion.section
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="day-group"
    >
      <DayHeader day={day} date={date} count={count} />
      <Card>{children}</Card>
    </motion.section>
  );
}

/** "20 Updates Mine", "21 Updates Team" and "29 Updates · Tag filter" */
export default function UpdatesPage() {
  const { user } = useAuth();
  const { tasks, myTasks, loadingTasks, refresh, tags, active } = useData();
  const { openQuickStatus, openUpdateForm } = useSheets();
  const removeWithUndo = useDeleteWithUndo();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const view = params.get('view') === 'team' ? 'team' : 'mine';
  const [status, setStatus] = useState(() => {
    const wanted = params.get('status');
    return STATUS_FILTERS.includes(wanted) ? wanted : 'all';
  });
  const tag = params.get('tag') || '';
  const person = params.get('person') || '';
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const searchRef = useRef(null);
  const lastTag = useRef(null);

  const setParam = (key, value) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );

  useEffect(() => {
    if (searching) searchRef.current?.focus();
  }, [searching]);

  const teamTasks = useMemo(() => tasks.filter((t) => !sameId(t.createdBy, user?._id)), [tasks, user]);
  const teammates = useMemo(
    () => (active?.members || []).filter((m) => !sameId(m, user?._id)),
    [active, user]
  );

  const base = view === 'mine' ? myTasks : teamTasks;
  const scoped = useMemo(() => {
    let list = base;
    if (view === 'mine' && tag) list = list.filter((t) => t.tag?.name === tag);
    if (view === 'team' && person) list = list.filter((t) => sameId(t.createdBy, person));
    const q = query.trim().toLowerCase();
    if (q)
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q) ||
          (t.tag?.name || '').toLowerCase().includes(q) ||
          (t.createdBy?.name || '').toLowerCase().includes(q)
      );
    return list;
  }, [base, view, tag, person, query]);

  const counts = useMemo(() => {
    const c = { all: scoped.length, pending: 0, progress: 0, done: 0 };
    scoped.forEach((t) => (c[statusKey(t)] += 1));
    return c;
  }, [scoped]);

  const visible = useMemo(
    () => (status === 'all' ? scoped : scoped.filter((t) => statusKey(t) === status)),
    [scoped, status]
  );
  const groups = useMemo(() => groupByDay(visible), [visible]);
  const activeTag = tag ? tags.find((t) => t.name === tag) : null;
  // Keep the last tag on screen while the banner collapses.
  if (activeTag) lastTag.current = activeTag;
  const bannerTag = activeTag || lastTag.current;

  const switchView = (v) => {
    setStatus('all');
    setParams(v === 'team' ? { view: 'team' } : {}, { replace: true });
  };

  return (
    <PullToRefresh onRefresh={refresh}>
      <div className="scr scr-updates">
        <div className="page-title">
          <AnimatePresence mode="wait" initial={false}>
            {searching ? (
              <motion.label
                key="search"
                className="search-field"
                initial={{ opacity: 0, width: '40%' }}
                animate={{ opacity: 1, width: '100%' }}
                exit={{ opacity: 0, width: '40%' }}
                transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              >
                <Icon name="search-rounded" />
                <input
                  ref={searchRef}
                  value={query}
                  placeholder={view === 'mine' ? 'Search your updates' : 'Search team updates'}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Escape' && (setQuery(''), setSearching(false))}
                />
                <button
                  type="button"
                  className="tap"
                  aria-label="Close search"
                  onClick={() => {
                    setQuery('');
                    setSearching(false);
                  }}
                >
                  <Icon name="close-rounded" />
                </button>
              </motion.label>
            ) : (
              <motion.div
                key="title"
                className="page-title-row"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <h1>Updates</h1>
                <IconButton icon="search-rounded" label="Search" onClick={() => setSearching(true)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="pad">
          <SegmentTabs
            value={view}
            onChange={switchView}
            options={[
              { value: 'mine', label: 'My updates', count: myTasks.length },
              { value: 'team', label: 'Team updates', count: teamTasks.length },
            ]}
          />
        </div>

        <LayoutGroup id={`status-${view}`}>
          <div className="chip-row hscroll">
            {STATUS_FILTERS.map((s) => (
              <FilterChip
                key={s}
                layoutGroup={`st-${view}`}
                active={status === s}
                label={s === 'all' ? 'All' : STATUS_LABEL[s]}
                count={counts[s]}
                onClick={() => setStatus(s)}
              />
            ))}
          </div>
        </LayoutGroup>

        <AnimatePresence mode="wait" initial={false}>
          {view === 'mine' ? (
            <motion.div key="mine-filters" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
              {tags.length > 0 && (
                <div className="chip-row tag-chip-row hscroll">
                  <Icon name="sell-outline-rounded" className="tag-row-ic" />
                  <TagFilterChip color="all" label="All tags" active={!tag} onClick={() => setParam('tag', '')} />
                  {tags.map((t) => (
                    <TagFilterChip
                      key={t.name}
                      color={tagColorKey(t.color)}
                      label={t.name}
                      count={t.count}
                      active={tag === t.name}
                      onClick={() => setParam('tag', tag === t.name ? '' : t.name)}
                    />
                  ))}
                </div>
              )}
              <div className="tag-banner-slot" data-open={activeTag ? 'yes' : 'no'} aria-hidden={!activeTag}>
                <div>
                  {bannerTag && (
                    <div className="tag-banner" data-color={tagColorKey(bannerTag.color)}>
                      <span className="tag-banner-in">
                        <i className="tag-banner-dot" />
                        <span>
                          <b>{plural(scoped.length, 'update')}</b> tagged {bannerTag.name} · {counts.done} done
                        </span>
                        <button type="button" className="tap" tabIndex={activeTag ? 0 : -1} onClick={() => setParam('tag', '')}>
                          Clear
                        </button>
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div key="team-filters" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }}>
              {teammates.length > 0 && (
                <LayoutGroup id="people">
                  <div className="chip-row hscroll">
                    <FilterChip layoutGroup="ppl" active={!person} label="Everyone" onClick={() => setParam('person', '')} />
                    {teammates.map((m) => (
                      <FilterChip
                        key={m._id}
                        layoutGroup="ppl"
                        active={sameId(person, m._id)}
                        lead={<Avatar name={m.name} seed={m._id} size="xs" />}
                        label={firstName(m.name)}
                        onClick={() => setParam('person', sameId(person, m._id) ? '' : m._id)}
                      />
                    ))}
                  </div>
                </LayoutGroup>
              )}
              <p className="view-note">
                <Icon name="lock-outline-rounded" />
                Your teammates' updates. Yours are under My updates.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="groups">
          {loadingTasks && !tasks.length ? (
            <Card>
              <SkeletonRows count={4} lead={view === 'team'} />
            </Card>
          ) : groups.length === 0 ? (
            <EmptyCard
              icon={query ? 'search-rounded' : status === 'done' ? 'celebration-outline-rounded' : 'inbox-outline-rounded'}
              title={
                query
                  ? `Nothing matches “${query}”`
                  : view === 'mine'
                    ? status === 'all'
                      ? 'No updates yet'
                      : `No ${STATUS_LABEL[status].toLowerCase()} updates`
                    : 'No team updates here yet'
              }
              body={
                view === 'mine' && !query && status === 'all'
                  ? 'Tap “Add update” to post what you are working on.'
                  : 'Try another filter.'
              }
              action={
                view === 'mine' && !query ? (
                  <button type="button" className="link-accent tap" onClick={() => openUpdateForm({})}>
                    Add update
                  </button>
                ) : null
              }
            />
          ) : (
            <AnimatePresence initial={false} mode="popLayout">
              {groups.map((g) => (
                <DayGroup key={g.key} group={g} count={plural(g.items.length, 'update')}>
                  <AnimatePresence initial={false} mode="popLayout">
                    {g.items.map((t, i) => {
                      const divider = i < g.items.length - 1;
                      const tagEl = t.tag?.name ? <TagPill color={tagColorKey(t.tag.color)} label={t.tag.name} /> : null;
                      return (
                        <motion.div
                          key={t._id}
                          layout
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}
                          transition={rowSpring}
                        >
                          {view === 'mine' ? (
                            <SwipeRow
                              id={t._id}
                              divider={divider}
                              disabled={String(t._id).startsWith('tmp-')}
                              onEdit={() => openUpdateForm({ task: t })}
                              onDelete={() => removeWithUndo(t)}
                            >
                              <UpdateRow
                                divider={false}
                                title={t.title}
                                meta={ownMeta(t)}
                                tag={tagEl}
                                done={t.status === 'Done'}
                                status={<StatusChip status={statusKey(t)} editable onClick={() => openQuickStatus(t)} />}
                                onClick={() => openQuickStatus(t)}
                              />
                            </SwipeRow>
                          ) : (
                            <UpdateRow
                              divider={divider}
                              title={t.title}
                              meta={teamMeta(t, firstName(t.createdBy?.name))}
                              lead={<Avatar name={t.createdBy?.name} seed={idOf(t.createdBy)} />}
                              done={t.status === 'Done'}
                              status={<StatusChip status={statusKey(t)} />}
                              onClick={() => navigate(`/team/${idOf(t.createdBy)}`)}
                            />
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </DayGroup>
              ))}
            </AnimatePresence>
          )}
          {view === 'mine' && groups.length > 0 && (
            <p className="swipe-hint">
              <Icon name="swap-horiz-rounded" /> Swipe an update left to edit or delete
            </p>
          )}
        </div>
      </div>
    </PullToRefresh>
  );
}
