import { useEffect } from 'react';
import { Navigate, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useIsDesktop } from '../hooks/useMedia';
import { Avatar, FAB, Icon, Logo, Spinner, TabBar, WorkspaceSwitcher } from './ui';
import QuickComposer from './QuickComposer';
import { useNotificationCount } from '../hooks/useNotificationCount';

const TAB_PATHS = { home: '/', updates: '/updates', team: '/team', me: '/me' };
const NAV = [
  { key: 'home', label: 'Home', off: 'home-outline-rounded', on: 'home-rounded' },
  { key: 'updates', label: 'Updates', off: 'format-list-bulleted-rounded', on: 'format-list-bulleted-rounded' },
  { key: 'team', label: 'Team', off: 'group-outline-rounded', on: 'group-rounded' },
  { key: 'me', label: 'Me', off: 'person-outline-rounded', on: 'person-rounded' },
];

export const tabFor = (path) => {
  if (path.startsWith('/updates')) return 'updates';
  if (path === '/team') return 'team';
  if (path.startsWith('/team/')) return 'home'; // "22 Member" keeps Home lit, as designed
  if (path.startsWith('/me')) return 'me';
  return 'home';
};

/** Keeps the outlet that is leaving so AnimatePresence can animate it out. */
function AnimatedOutlet() {
  const outlet = useOutlet();
  const location = useLocation();
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div
        key={location.pathname}
        className="page"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
      >
        {outlet}
      </motion.div>
    </AnimatePresence>
  );
}

function Sidebar({ tab }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { active } = useData();
  const { openSwitchWorkspace, openUpdateForm, openNotifications, openAccount } = useSheets();
  const unread = useNotificationCount();
  return (
    <aside className="side">
      <div className="side-logo">
        <Logo />
      </div>
      {active && <WorkspaceSwitcher name={active.name} color={active.color} onClick={openSwitchWorkspace} />}
      <nav className="side-nav" aria-label="Main">
        {NAV.map((n) => {
          const on = n.key === tab;
          return (
            <button
              key={n.key}
              type="button"
              className="side-link"
              data-active={on ? 'yes' : 'no'}
              aria-current={on ? 'page' : undefined}
              onClick={() => navigate(TAB_PATHS[n.key])}
            >
              {on && <motion.span layoutId="side-pill" className="side-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <Icon name={on ? n.on : n.off} />
              <span>{n.label}</span>
            </button>
          );
        })}
        <button type="button" className="side-link" data-active="no" onClick={openNotifications}>
          <Icon name="notifications-outline-rounded" />
          <span>Activity</span>
          {unread > 0 && <b className="side-badge">{unread}</b>}
        </button>
      </nav>
      <button type="button" className="side-add tap" onClick={() => openUpdateForm({})}>
        <Icon name="add-rounded" />
        Add update
        <kbd>N</kbd>
      </button>
      <div className="onb-spacer" />
      <button type="button" className="side-me tap" onClick={openAccount}>
        <Avatar name={user?.name} seed={user?._id} size="sm" />
        <span>
          <b>{user?.name}</b>
          <small>{user?.email}</small>
        </span>
        <Icon name="more-horiz" />
      </button>
    </aside>
  );
}

/** The signed-in app: page + tab bar (mobile) or sidebar (desktop). */
export default function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const { workspaces, loadingWorkspaces, active } = useData();
  const { openUpdateForm } = useSheets();
  const tab = tabFor(location.pathname);
  const isHome = location.pathname === '/';
  const isUpdates = location.pathname.startsWith('/updates');

  // "N" adds an update from anywhere, like most desktop task apps.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      if (document.querySelector('.sheet')) return;
      e.preventDefault();
      openUpdateForm({});
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openUpdateForm]);

  if (loadingWorkspaces && !workspaces.length) {
    return (
      <div className="boot">
        <Spinner size={28} />
      </div>
    );
  }
  if (!loadingWorkspaces && !workspaces.length) return <Navigate to="/setup" replace />;

  return (
    <div className="shell" data-tab={tab} data-dock={isHome ? 'composer' : 'tabs'}>
      {desktop && <Sidebar tab={tab} />}
      <main className="shell-main">
        <AnimatedOutlet />
        {active && desktop && isHome && (
          <div className="desk-composer">
            <QuickComposer />
          </div>
        )}
      </main>
      {!desktop && (
        <div className="dock">
          <AnimatePresence>
            {isUpdates && (
              <div className="dock-fab" key="fab">
                <FAB onClick={() => navigate('/add')} />
              </div>
            )}
          </AnimatePresence>
          {isHome && active && <QuickComposer />}
          <TabBar active={tab} onSelect={(k) => navigate(TAB_PATHS[k])} />
        </div>
      )}
      {desktop && isUpdates && (
        <div className="desk-fab">
          <FAB onClick={() => openUpdateForm({})} />
        </div>
      )}
    </div>
  );
}
