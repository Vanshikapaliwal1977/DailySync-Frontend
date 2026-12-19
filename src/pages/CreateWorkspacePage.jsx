import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../services/api';
import { Button, Icon, IconButton, WorkspaceBadge } from '../components/ui';
import {
  WORKSPACE_COLORS,
  codePrefix,
  formatInviteCode,
  inviteLink,
  randomDigits,
} from '../lib/people';
import { haptic } from '../lib/haptics';
import { shareInvite } from '../lib/share';

const CATEGORIES = ['Design', 'Dev', 'Ops', 'Other'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const rise = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 28 } },
};

/** "05 Create Workspace" */
export default function CreateWorkspacePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { createWorkspace } = useData();
  const [name, setName] = useState('');
  const [color, setColor] = useState(WORKSPACE_COLORS[0]);
  const [category, setCategory] = useState('Design');
  const [emails, setEmails] = useState([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);
  const [copied, setCopied] = useState(false);
  const nameRef = useRef(null);

  // Digits and fallback letters are fixed for this visit so only the prefix
  // follows the name as it is typed.
  const seed = useMemo(() => ({ digits: randomDigits(), pad: codePrefix('') }), []);
  const code = `${codePrefix(name, seed.pad)}${seed.digits}`;
  const link = inviteLink(code);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      haptic.success();
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.show('Could not copy — long-press the link instead.');
    }
  };

  const addEmail = () => {
    const parts = draft
      .split(/[\s,;]+/)
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean);
    const good = parts.filter((p) => EMAIL_RE.test(p));
    if (parts.length && !good.length) {
      haptic.warn();
      toast.show({ message: "That doesn't look like an email.", tone: 'error' });
      return;
    }
    setEmails((list) => [...new Set([...list, ...good])]);
    setDraft('');
    setAdding(false);
  };

  const submit = async () => {
    if (!name.trim()) {
      haptic.warn();
      setShake((n) => n + 1);
      nameRef.current?.focus();
      return;
    }
    setBusy(true);
    try {
      const ws = await createWorkspace({ name: name.trim(), color, category, inviteCode: code });
      haptic.success();
      if (emails.length) {
        const body = `Join ${ws.name} on DailySync: ${inviteLink(ws.inviteCode)}\n\nInvite code: ${formatInviteCode(
          ws.inviteCode
        )}`;
        window.location.href = `mailto:?bcc=${encodeURIComponent(emails.join(','))}&subject=${encodeURIComponent(
          `Join ${ws.name} on DailySync`
        )}&body=${encodeURIComponent(body)}`;
      }
      if (ws.inviteCode !== code) {
        toast.show({
          message: `That code was taken — yours is ${formatInviteCode(ws.inviteCode)}.`,
          icon: 'auto-fix-normal-outline-rounded',
        });
      } else {
        toast.show({ message: `${ws.name} is ready`, tone: 'success', icon: 'celebration-outline-rounded' });
      }
      navigate('/', { replace: true });
    } catch (err) {
      haptic.warn();
      toast.show({ message: errorMessage(err, 'Could not create the workspace.'), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="onb">
      <motion.div className="onb-content" variants={stagger} initial="hidden" animate="show">
        <motion.div className="onb-top" variants={rise}>
          <span className="onb-top-title">
            <IconButton icon="arrow-back-rounded" label="Back" onClick={() => navigate(-1)} />
            New workspace
          </span>
        </motion.div>

        <motion.div className="ws-pick" variants={rise}>
          <motion.span key={color} initial={{ scale: 0.8, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }}>
            <WorkspaceBadge name={name || 'W'} color={color} className="ws-big" />
          </motion.span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b className="field-label">Workspace colour</b>
            <div className="color-dots">
              {WORKSPACE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="color-dot"
                  aria-label={`Color ${c}`}
                  data-on={color === c ? 'yes' : 'no'}
                  style={{ background: c }}
                  onClick={() => {
                    haptic.select();
                    setColor(c);
                  }}
                />
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div className="onb-field" variants={rise}>
          <span className="field-label">Workspace name</span>
          <motion.label
            key={shake}
            className="field"
            data-invalid={shake && !name.trim() ? 'yes' : 'no'}
            animate={shake ? { x: [0, -8, 8, -4, 4, 0] } : {}}
            transition={{ duration: 0.4 }}
          >
            <Icon name="domain-rounded" />
            <input
              ref={nameRef}
              value={name}
              maxLength={40}
              placeholder="e.g. Pinecone Studio"
              autoFocus
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
            />
          </motion.label>
        </motion.div>

        <motion.div className="onb-field" variants={rise}>
          <span className="field-label">What does the team work on?</span>
          <div className="cat-row">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                className="cat tap"
                data-on={category === c ? 'yes' : 'no'}
                onClick={() => {
                  haptic.select();
                  setCategory(c);
                }}
              >
                {category === c && (
                  <motion.span layoutId="cat-bg" className="cat-bg" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                )}
                <span>{c}</span>
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div className="code-card" variants={rise}>
          <div className="code-card-top">
            <div>
              <span className="field-label">Your invite code</span>
              <div className="code-big" aria-live="polite">
                {formatInviteCode(code)
                  .split('')
                  .map((ch, i) => (
                    <motion.span
                      key={`${i}-${ch}`}
                      initial={{ y: -10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      style={{ display: 'inline-block' }}
                    >
                      {ch}
                    </motion.span>
                  ))}
              </div>
            </div>
            <IconButton
              icon={copied ? 'check-rounded' : 'content-copy-outline-rounded'}
              label="Copy invite link"
              onClick={copy}
              style={{ background: 'var(--color-surface)' }}
            />
          </div>
          <div className="code-link">
            <Icon name="link-rounded" />
            <span>{link.replace(/^https?:\/\//, '')}</span>
            <button
              type="button"
              className="link-accent tap"
              onClick={() => shareInvite({ name: name.trim() || 'my workspace', inviteCode: code }, toast)}
            >
              Share
            </button>
          </div>
        </motion.div>

        <motion.div className="onb-field" variants={rise}>
          <span className="field-label">Invite teammates now (optional)</span>
          <div className="email-chips">
            <AnimatePresence initial={false}>
              {emails.map((e) => (
                <motion.span
                  key={e}
                  className="email-chip"
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                >
                  <span>{e}</span>
                  <button type="button" aria-label={`Remove ${e}`} onClick={() => setEmails((l) => l.filter((x) => x !== e))}>
                    <Icon name="close-rounded" />
                  </button>
                </motion.span>
              ))}
            </AnimatePresence>
            {adding ? (
              <input
                className="email-input"
                type="email"
                autoFocus
                placeholder="name@company.com"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={addEmail}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    addEmail();
                  }
                  if (e.key === 'Escape') setAdding(false);
                }}
              />
            ) : (
              <button type="button" className="email-add tap" onClick={() => setAdding(true)}>
                <Icon name="add-rounded" />
                Add
              </button>
            )}
          </div>
        </motion.div>

        <div className="onb-spacer" />
        <motion.div variants={rise}>
          <Button icon="arrow-forward-rounded" loading={busy} onClick={submit} disabled={busy}>
            Create workspace
          </Button>
        </motion.div>
      </motion.div>
    </div>
  );
}
