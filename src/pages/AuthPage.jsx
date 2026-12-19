import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { lastWorkspace } from '../context/DataContext';
import { errorMessage } from '../services/api';
import { Button, Icon, IconButton, Logo, TextField, WorkspaceBadge } from '../components/ui';
import { afterAuthPath } from '../lib/pending';
import { haptic } from '../lib/haptics';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function strengthOf(pw) {
  if (!pw) return { score: 0, label: '' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  score = Math.max(1, Math.min(4, score));
  return { score, label: ['', 'Weak', 'Okay', 'Good', 'Strong'][score] };
}
const STRENGTH_COLOR = ['', 'var(--color-danger)', 'var(--color-priority-medium)', 'var(--color-done)', 'var(--color-done)'];

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="5.5 5.5 15 15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19.6 10.2H12v3.5h4.3a4.6 4.6 0 0 1-4.3 3.1 4.8 4.8 0 1 1 3.2-8.4" />
    </svg>
  );
}
function AppleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
      <path d="M16.4 12.7c0-2 1.6-3 1.7-3.1a3.8 3.8 0 0 0-3-1.6c-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7a3.9 3.9 0 0 0-3.3 2c-1.4 2.4-.4 6 1 8 .7 1 1.5 2 2.5 2s1.4-.7 2.6-.7 1.5.7 2.6.6c1.1 0 1.7-1 2.4-1.9a8 8 0 0 0 1.1-2.3 3.4 3.4 0 0 1-2-3z" />
      <path d="M14.4 6.2c.5-.7.9-1.6.8-2.5-.8 0-1.7.5-2.3 1.2-.5.6-1 1.5-.8 2.4.9 0 1.8-.4 2.3-1.1z" />
    </svg>
  );
}

/** "02 Sign Up" and "03 Log In", one screen with an animated toggle. */
export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register, user } = useAuth();
  const toast = useToast();
  const mode = location.pathname.startsWith('/login') ? 'login' : 'signup';
  const last = useMemo(() => lastWorkspace(), []);

  const [name, setName] = useState('');
  const [email, setEmail] = useState(() => last?.email || '');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const firstField = useRef(null);

  useEffect(() => {
    if (user) navigate(afterAuthPath(), { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    setError('');
    setTouched(false);
  }, [mode]);

  const strength = strengthOf(password);
  const invalid = {
    name: mode === 'signup' && touched && !name.trim(),
    email: touched && !EMAIL_RE.test(email.trim()),
    password: touched && (mode === 'signup' ? password.length < 8 : !password),
  };

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    const bad =
      (mode === 'signup' && !name.trim()) ||
      !EMAIL_RE.test(email.trim()) ||
      (mode === 'signup' ? password.length < 8 : !password);
    if (bad) {
      haptic.warn();
      setError(
        mode === 'signup' && password && password.length < 8
          ? 'Use at least 8 characters for your password.'
          : 'Check the highlighted fields.'
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (mode === 'signup') await register(name.trim(), email.trim(), password);
      else await login(email.trim(), password, remember);
      haptic.success();
      // the effect above navigates once `user` is set
    } catch (err) {
      haptic.warn();
      setError(errorMessage(err, mode === 'signup' ? 'Could not create your account.' : 'Could not log you in.'));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next) => {
    if (next === mode) return;
    haptic.select();
    navigate(next === 'login' ? '/login' : '/signup', { replace: true });
  };

  const soon = (what) =>
    toast.show({ message: `${what} sign-in is coming soon — use email for now.`, icon: 'schedule-outline-rounded' });

  return (
    <div className="onb">
      <form className="onb-content" onSubmit={submit} noValidate>
        <div className="onb-top">
          <IconButton icon="arrow-back-rounded" label="Back" onClick={() => navigate('/welcome')} />
          <Logo />
          <span style={{ width: 44 }} />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mode}
            className="onb-head"
            initial={{ opacity: 0, x: mode === 'login' ? 24 : -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: mode === 'login' ? -24 : 24 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1 className="onb-h1">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
            <p className="onb-sub">
              {mode === 'signup'
                ? 'One account for every team you sync with.'
                : 'Log in to see what your team did today.'}
            </p>
          </motion.div>
        </AnimatePresence>

        <div className="auth-toggle" role="tablist">
          {[
            ['signup', 'Sign up'],
            ['login', 'Log in'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mode === key}
              className="auth-tab"
              data-active={mode === key ? 'yes' : 'no'}
              onClick={() => switchMode(key)}
            >
              {mode === key && (
                <motion.span
                  layoutId="auth-pill"
                  className="auth-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span>{label}</span>
            </button>
          ))}
        </div>


        <div className="onb-fields">
          <AnimatePresence initial={false}>
            {mode === 'signup' && (
              <motion.div
                className="onb-field"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.24 }}
              >
                <span className="field-label">Full name</span>
                <TextField
                  ref={firstField}
                  icon="person-outline-rounded"
                  placeholder="Aanya Kapoor"
                  autoComplete="name"
                  value={name}
                  invalid={invalid.name}
                  onChange={(e) => setName(e.target.value)}
                />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="onb-field">
            <span className="field-label">Work email</span>
            <TextField
              icon="mail-outline-rounded"
              type="email"
              inputMode="email"
              placeholder="you@company.com"
              autoComplete="email"
              value={email}
              invalid={invalid.email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="onb-field">
            <span className="field-label">Password</span>
            <TextField
              id="auth-password"
              icon="lock-outline-rounded"
              type={showPw ? 'text' : 'password'}
              placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              invalid={invalid.password}
              onChange={(e) => setPassword(e.target.value)}
              trailing={
                <button
                  type="button"
                  className="tap"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPw((v) => !v)}
                  style={{ display: 'flex', color: 'var(--color-ink-45)' }}
                >
                  <Icon name={showPw ? 'visibility-off-outline-rounded' : 'visibility-outline-rounded'} />
                </button>
              }
            />
            {mode === 'signup' && (
              <div className="strength" aria-live="polite">
                {[1, 2, 3, 4].map((i) => (
                  <i key={i} style={{ background: i <= strength.score ? STRENGTH_COLOR[strength.score] : undefined }} />
                ))}
                <b style={{ color: STRENGTH_COLOR[strength.score] || 'var(--color-ink-45)' }}>
                  {strength.label || ' '}
                </b>
              </div>
            )}
          </div>
          {mode === 'login' && (
            <div className="remember-row">
              <button type="button" className="check tap" onClick={() => setRemember((v) => !v)}>
                <span className="check-box" data-on={remember ? 'yes' : 'no'}>
                  <AnimatePresence>
                    {remember && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} style={{ display: 'flex' }}>
                        <Icon name="check-rounded" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                Keep me logged in
              </button>
              <button
                type="button"
                className="link-accent tap"
                onClick={() =>
                  toast.show({
                    message: 'Password reset is coming soon. Ask your workspace owner for help meanwhile.',
                    icon: 'mail-outline-rounded',
                  })
                }
              >
                Forgot password?
              </button>
            </div>
          )}
        </div>

        <AnimatePresence initial={false}>
          {mode === 'login' && last?.name && (
            <motion.button
              type="button"
              className="last-ws tap"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onClick={() => document.getElementById('auth-password')?.focus()}
            >
              <WorkspaceBadge name={last.name} color={last.color} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <small>Last signed in to</small>
                <b>{last.name}</b>
              </span>
              <Icon name="chevron-right-rounded" />
            </motion.button>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {error && (
            <motion.div
              className="form-error"
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0, x: [0, -6, 6, -3, 3, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Icon name="error-outline-rounded" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="onb-spacer" />
        <Button type="submit" icon="arrow-forward-rounded" loading={busy} onClick={() => {}}>
          {mode === 'signup' ? 'Create account' : 'Log in'}
        </Button>

        <div className="social-row">
          <button type="button" className="social-btn tap" onClick={() => soon('Google')}>
            <GoogleMark />
            Google
          </button>
          <button type="button" className="social-btn tap" onClick={() => soon('Apple')}>
            <AppleMark />
            Apple
          </button>
        </div>
        {mode === 'signup' && <p className="terms">By continuing you agree to our Terms and Privacy Policy.</p>}
      </form>
    </div>
  );
}
