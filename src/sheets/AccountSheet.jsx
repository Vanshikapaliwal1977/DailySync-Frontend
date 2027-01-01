import { useNavigate } from 'react-router-dom';
import Sheet, { SheetHeader } from '../components/Sheet';
import { Avatar, Card, IconButton, SettingsRow } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useReminder } from '../hooks/useReminder';

/** Opened from the gear on "26 Me". */
export default function AccountSheet({ open, onClose }) {
  const { user, logout } = useAuth();
  const { workspaces, tags } = useData();
  const { confirm, openReminder, openManageTags, openSwitchWorkspace } = useSheets();
  const [reminder] = useReminder();
  const navigate = useNavigate();

  const next = (fn) => {
    onClose();
    setTimeout(fn, 150);
  };

  // Logging out clears the user while this sheet is still sliding away.
  if (!user) return null;

  return (
    <Sheet open={open} onClose={onClose} label="Settings">
      <SheetHeader title="Settings" action={<IconButton icon="close-rounded" label="Close" onClick={onClose} />} />
      <div className="ws-hero">
        <Avatar name={user.name} seed={user._id} size="lg" />
        <div style={{ minWidth: 0 }}>
          <b className="ellipsis" style={{ display: 'block' }}>
            {user.name}
          </b>
          <span className="ellipsis" style={{ display: 'block', fontSize: 'var(--text-sm)', color: 'var(--color-ink-70)' }}>
            {user.email}
          </span>
        </div>
      </div>
      <Card>
        <SettingsRow
          icon="alarm-outline-rounded"
          label="Daily reminder"
          value={reminder.on ? reminder.label : 'Off'}
          onClick={() => next(openReminder)}
        />
        <SettingsRow icon="sell-outline-rounded" label="Your tags" value={tags.length} onClick={() => next(openManageTags)} />
        <SettingsRow
          icon="groups-outline-rounded"
          label="Workspaces"
          value={workspaces.length}
          divider={false}
          onClick={() => next(openSwitchWorkspace)}
        />
      </Card>
      <Card style={{ marginTop: 12 }}>
        <SettingsRow
          icon="logout-rounded"
          label="Log out"
          tone="danger"
          divider={false}
          onClick={async () => {
            const ok = await confirm({
              title: 'Log out of DailySync?',
              message: 'Your updates stay saved. Log back in any time.',
              confirmLabel: 'Log out',
              icon: 'logout-rounded',
            });
            if (!ok) return;
            onClose();
            await logout();
            navigate('/welcome', { replace: true });
          }}
        />
      </Card>
    </Sheet>
  );
}
