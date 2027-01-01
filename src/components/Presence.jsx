import { Avatar } from './ui';
import { usePresence } from '../context/DataContext';
import { lastSeenLabel } from '../lib/dates';

const label = (presence) => (presence.online ? 'Online' : lastSeenLabel(presence.lastSeenAt));

/** Avatar with a green dot while that person has the app open. */
export function PresenceAvatar({ id, ...avatar }) {
  const presence = usePresence(id);
  return (
    <span className="pa" title={presence && label(presence)}>
      <Avatar seed={id} {...avatar} />
      {presence?.online && <i className="pa-dot" role="img" aria-label="Online" />}
    </span>
  );
}

/** "Online" or "Last seen 5 min ago"; the fallback shows until we know. */
export function PresenceText({ id, fallback = null }) {
  const presence = usePresence(id);
  if (!presence) return fallback;
  return <span className={presence.online ? 'presence-on' : undefined}>{label(presence)}</span>;
}
