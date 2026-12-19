import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Button, Icon, IconButton, Logo, WorkspaceBadge } from '../components/ui';
import { firstName, formatInviteCode } from '../lib/people';
import { plural } from '../lib/tasks';

const shortName = (name = '') => {
  const [a, b] = String(name).trim().split(/\s+/);
  return b ? `${a} ${b[0]}.` : a;
};
import { pendingInvite } from '../lib/pending';
import { haptic } from '../lib/haptics';

const CHOICES = [
  {
    key: 'create',
    icon: 'add-home-outline-rounded',
    tone: { background: 'var(--color-blush)', color: 'var(--color-accent)' },
    title: 'Create a workspace',
    body: "Set up a space for your team. You'll be the owner and can invite people right away.",
  },
  {
    key: 'join',
    icon: 'link-rounded',
    tone: { background: 'var(--color-progress-soft)', color: 'var(--color-progress)' },
    title: 'Join with an invite',
    body: 'Paste an invite link or enter the 6-character code your teammate shared.',
  },
];

const list = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 28 } },
};

/** "04 Workspace Setup" */
export default function WorkspaceSetupPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  void logout;
  const { workspaces, previewInvite } = useData();
  const [choice, setChoice] = useState('create');
  const [invite, setInvite] = useState(null);
  const code = pendingInvite.get();

  useEffect(() => {
    if (!code) return;
    let alive = true;
    previewInvite(code)
      .then((ws) => alive && setInvite(ws))
      .catch(() => pendingInvite.clear());
    return () => {
      alive = false;
    };
  }, [code, previewInvite]);

  const back = async () => {
    if (workspaces.length) return navigate(-1);
    await logout();
    navigate('/welcome', { replace: true });
  };

  return (
    <div className="onb">
      <motion.div className="onb-content" variants={list} initial="hidden" animate="show">
        {workspaces.length > 0 && (
          <motion.div className="onb-top" variants={item}>
            <IconButton icon="arrow-back-rounded" label="Back" onClick={back} />
            <Logo />
            <span style={{ width: 44 }} />
          </motion.div>
        )}

        <motion.div className="onb-head" variants={item}>
          <span className="onb-step">Step 2 of 2</span>
          <h1 className="onb-h1">
            Hi {firstName(user?.name) || 'there'}! Where does
            <br />
            your team sync?
          </h1>
          <p className="onb-sub">Start a new workspace or hop into one you were invited to.</p>
        </motion.div>


        <div className="onb-fields" role="radiogroup">
          {CHOICES.map((c) => {
            const on = choice === c.key;
            return (
              <motion.button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={on}
                className="choice-card"
                data-selected={on ? 'yes' : 'no'}
                variants={item}
                onClick={() => {
                  haptic.select();
                  setChoice(c.key);
                }}
                onDoubleClick={() => navigate(c.key === 'create' ? '/workspace/new' : '/join')}
              >
                <span className="choice-ic" style={c.tone}>
                  <Icon name={c.icon} />
                </span>
                <b>{c.title}</b>
                <p>{c.body}</p>
                <span className="radio" data-on={on ? 'yes' : 'no'}>
                  <AnimatePresence>
                    {on && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        style={{ display: 'flex' }}
                      >
                        <Icon name="check-rounded" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </motion.button>
            );
          })}
        </div>

        <div className="onb-spacer" />
        <AnimatePresence>
          {invite && (
            <motion.div
              className="invite-banner"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              <WorkspaceBadge name={invite.name} color={invite.color} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <b>{invite.name}</b>
                <small>
                  {invite.owner?.name ? `${shortName(invite.owner.name)} invited you` : formatInviteCode(invite.inviteCode)} ·{' '}
                  {plural(invite.memberCount, 'member')}
                </small>
              </span>
              <button type="button" className="pill-white tap" onClick={() => navigate(`/join/${code}`)}>
                Join
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div variants={item}>
          <Button
            icon="arrow-forward-rounded"
            onClick={() => navigate(choice === 'create' ? '/workspace/new' : '/join')}
          >
            Continue
          </Button>
        </motion.div>
      </motion.div>
    </div>
  );
}
