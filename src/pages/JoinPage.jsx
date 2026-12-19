import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../services/api';
import { Avatar, Button, Icon, IconButton, Spinner, WorkspaceBadge } from '../components/ui';
import Mascot from '../components/Mascot';
import { CODE_PATTERN, firstName, formatInviteCode, normalizeInviteCode, sameId } from '../lib/people';
import { pendingInvite } from '../lib/pending';
import { haptic } from '../lib/haptics';
import { plural } from '../lib/tasks';

/** People mix up O/0 and I/1 (and S/5, B/8): try the likely intended code. */
/** "Priya Nair" → "Priya N." */
const shortName = (name = '') => {
  const [first, last] = String(name).trim().split(/\s+/);
  return last ? `${first} ${last[0]}.` : first || 'a teammate';
};

const POSITION = ['first', 'second', 'third', 'fourth', 'fifth', 'last'];
const KIND = (ch) => (/\d/.test(ch) ? `number ${ch}` : `letter ${ch}`);

/** "Almost! The last character looks like the letter O — codes only use the number 0." */
const mixUpHint = (typed, fixed) => {
  const i = [...typed].findIndex((ch, k) => ch !== fixed[k]);
  if (i < 0) return null;
  const rule = i < 3 ? 'codes start with three letters' : 'codes end with three numbers';
  return `Almost! The ${POSITION[i]} character looks like the ${KIND(typed[i])} — ${rule}, so it's the ${KIND(
    fixed[i]
  )}. Try ${formatInviteCode(fixed)}?`;
};

const suggestionsFor = (code) => {
  const letters = code.slice(0, 3).replace(/0/g, 'O').replace(/1/g, 'I').replace(/5/g, 'S').replace(/8/g, 'B');
  const digits = code.slice(3).replace(/[OQD]/g, '0').replace(/[IL]/g, '1').replace(/S/g, '5').replace(/B/g, '8');
  const out = new Set([`${letters}${digits}`, `${code.slice(0, 3)}${digits}`, `${letters}${code.slice(3)}`]);
  out.delete(code);
  return [...out].filter((c) => CODE_PATTERN.test(c));
};

/** "06 Join Workspace" and "07 Join Error" */
export default function JoinPage() {
  const navigate = useNavigate();
  const params = useParams();
  const toast = useToast();
  const { previewInvite, joinWorkspace, workspaces, setActiveId } = useData();
  const [code, setCode] = useState(() => normalizeInviteCode(params.code || '').slice(0, 6));
  const [focused, setFocused] = useState(false);
  const [state, setState] = useState({ kind: 'idle' }); // idle | checking | found | error
  const [joining, setJoining] = useState(false);
  const inputRef = useRef(null);
  const lookup = useRef(0);

  useEffect(() => {
    // The link was used, so it no longer needs to wait for sign in.
    if (params.code) pendingInvite.clear();
  }, [params.code]);

  const check = useCallback(
    async (value) => {
      const id = ++lookup.current;
      setState({ kind: 'checking' });
      try {
        const ws = await previewInvite(value);
        if (id !== lookup.current) return;
        haptic.success();
        setState({ kind: 'found', ws });
      } catch (err) {
        if (id !== lookup.current) return;
        haptic.warn();
        let suggestion = null;
        if (err?.response?.status === 404) {
          for (const alt of suggestionsFor(value)) {
            try {
              const ws = await previewInvite(alt);
              suggestion = { code: alt, ws };
              break;
            } catch {
              /* try the next one */
            }
          }
        }
        if (id !== lookup.current) return;
        setState({
          kind: 'error',
          message: err?.response?.status === 404 ? null : errorMessage(err, 'Could not check that code.'),
          suggestion,
        });
      }
    },
    [previewInvite]
  );

  useEffect(() => {
    if (code.length === 6) check(code);
    else {
      lookup.current += 1;
      setState({ kind: 'idle' });
    }
  }, [code, check]);

  const setFromText = (text) => setCode(normalizeInviteCode(text).slice(0, 6));

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const m = text.match(/([a-z]{3})-?(\d{3})(?![\da-z])/i);
      setFromText(m ? m[1] + m[2] : text);
      haptic.tap();
    } catch {
      inputRef.current?.focus();
      toast.show('Paste the code into the boxes.');
    }
  };

  const join = async () => {
    if (state.kind !== 'found') return;
    const ws = state.ws;
    if (ws.alreadyMember) {
      const mine = workspaces.find((w) => sameId(w, ws));
      if (mine) setActiveId(mine._id);
      navigate('/', { replace: true });
      return;
    }
    setJoining(true);
    try {
      await joinWorkspace(code);
      haptic.success();
      toast.show({ message: `Welcome to ${ws.name}!`, tone: 'success', icon: 'celebration-outline-rounded' });
      navigate('/', { replace: true });
    } catch (err) {
      toast.show({ message: errorMessage(err, 'Could not join.'), tone: 'error' });
    } finally {
      setJoining(false);
    }
  };

  const error = state.kind === 'error';
  const chars = code.split('');
  const box = (i) => {
    const ch = chars[i];
    const active = focused && !error && (i === chars.length || (chars.length === 6 && i === 5));
    const bad = error && state.suggestion && state.suggestion.code[i] !== ch;
    return (
      <motion.span
        key={i}
        className="otp-box"
        data-active={active ? 'yes' : 'no'}
        data-error={error ? 'yes' : 'no'}
        data-bad={bad ? 'yes' : 'no'}
        animate={error ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.4 }}
      >
        <AnimatePresence mode="popLayout">
          {ch ? (
            <motion.span key={ch + i} initial={{ y: 10, opacity: 0, scale: 0.6 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              {ch}
            </motion.span>
          ) : (
            active && <span className="caret" />
          )}
        </AnimatePresence>
      </motion.span>
    );
  };

  const ws = state.kind === 'found' ? state.ws : null;

  return (
    <div className="onb">
      <div className="onb-content">
        <div className="onb-top">
          <span className="onb-top-title">
            <IconButton icon="arrow-back-rounded" label="Back" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))} />
            Join a workspace
          </span>
        </div>

        <div className="onb-head">
          <h1 className="onb-h1">Enter your invite code</h1>
          <p className="onb-sub">6 characters, shared by your workspace owner.</p>
        </div>

        <div className="otp" onClick={() => inputRef.current?.focus()}>
          {[0, 1, 2].map(box)}
          <span className="otp-dash" />
          {[3, 4, 5].map(box)}
          <input
            ref={inputRef}
            className="otp-input"
            aria-label="Invite code"
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus={!params.code}
            value={code}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setFromText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && join()}
          />
        </div>

        <button type="button" className="paste-link tap" onClick={paste}>
          <Icon name="content-paste-rounded" />
          Paste an invite link instead
        </button>

        <AnimatePresence mode="wait">
          {state.kind === 'checking' && (
            <motion.div key="checking" className="found-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span className="found-pill" style={{ background: 'var(--color-blush)', color: 'var(--color-ink-70)' }}>
                <Spinner size={14} />
                Looking up {formatInviteCode(code)}…
              </span>
              <div className="found-ws">
                <span className="skel" style={{ width: 52, height: 52, borderRadius: 14 }} />
                <span style={{ flex: 1, display: 'grid', gap: 8 }}>
                  <span className="skel" style={{ width: '60%', height: 16, borderRadius: 8 }} />
                  <span className="skel" style={{ width: '40%', height: 12, borderRadius: 6 }} />
                </span>
              </div>
            </motion.div>
          )}

          {ws && (
            <motion.div
              key="found"
              className="found-card"
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            >
              <span className="found-pill">
                <Icon name="check-circle-rounded" />
                Workspace found
              </span>
              <div className="found-ws">
                <WorkspaceBadge name={ws.name} color={ws.color} />
                <span>
                  <b>{ws.name}</b>
                  <span>
                    Owner {shortName(ws.owner?.name)} · {plural(ws.memberCount, 'member')}
                  </span>
                </span>
              </div>
              <div className="found-people">
                <span className="av-stack">
                  {(ws.members || []).slice(0, 4).map((m) => (
                    <Avatar key={m._id} name={m.name} seed={m._id} size="sm" ring="white" />
                  ))}
                  {ws.memberCount > 4 && (
                    <span className="av av-more" data-size="sm">
                      +{ws.memberCount - 4}
                    </span>
                  )}
                </span>
                <span>{ws.postedToday ? `${ws.postedToday} posted today` : 'No one has posted yet today'}</span>
              </div>
              <p>
                {ws.alreadyMember
                  ? "You're already in this workspace — we'll take you there."
                  : "Once you join, you'll see today's updates and can post your own."}
              </p>
            </motion.div>
          )}

          {error && (
            <motion.div key="error" className="join-error" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert">
              <span className="join-error-title">
                <Icon name="error-outline-rounded" />
                {state.message ? "Couldn't check the code" : 'No workspace matches that code'}
              </span>
              <p>
                {state.message ||
                  (state.suggestion && mixUpHint(code, state.suggestion.code)) ||
                  'Codes are 3 letters and 3 numbers, like PIN-482. Check for typos, or ask for a fresh invite link.'}
              </p>
              {state.suggestion && (
                <motion.button
                  type="button"
                  className="suggest-btn"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    haptic.tap();
                    setCode(state.suggestion.code);
                  }}
                >
                  <Icon name="auto-fix-normal-outline-rounded" style={{ color: 'var(--color-accent)' }} />
                  Use {formatInviteCode(state.suggestion.code)}
                </motion.button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="onb-spacer" />

        {error && (
          <motion.div className="stuck" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Mascot size={84} />
            <span>
              Still stuck? Ask {state.suggestion?.ws?.owner?.name ? firstName(state.suggestion.ws.owner.name) : 'your workspace owner'} for a
              fresh invite link.
            </span>
          </motion.div>
        )}

        <Button
          icon="arrow-forward-rounded"
          loading={joining}
          disabled={!ws || joining}
          onClick={join}
        >
          {ws ? (ws.alreadyMember ? `Open ${ws.name}` : `Join ${ws.name}`) : 'Join workspace'}
        </Button>
      </div>
    </div>
  );
}
