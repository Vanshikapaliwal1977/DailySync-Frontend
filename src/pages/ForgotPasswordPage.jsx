import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import api, { errorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Button, Icon, IconButton, Logo, TextField } from '../components/ui';
import { haptic } from '../lib/haptics';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SECONDS = 60;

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
const STRENGTH_COLOR = [
  '',
  'var(--color-danger)',
  'var(--color-priority-medium)',
  'var(--color-done)',
  'var(--color-done)',
];

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [step, setStep] = useState('email'); // 'email' | 'otp' | 'reset'
  const [email, setEmail] = useState(() => location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [otpFocused, setOtpFocused] = useState(false);
  const [resetToken, setResetToken] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const otpInputRef = useRef(null);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleBack = () => {
    setError('');
    setInfo('');
    if (step === 'otp') {
      setOtp('');
      setStep('email');
    } else if (step === 'reset') {
      setStep('otp');
    } else {
      navigate('/login');
    }
  };

  const requestOtp = async (e) => {
    if (e) e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmedEmail)) {
      haptic.warn();
      setError('Enter a valid email address.');
      return;
    }

    setBusy(true);
    setError('');
    setInfo('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email: trimmedEmail });
      haptic.success();
      setEmail(trimmedEmail);
      setOtp('');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setInfo(data.message || 'If an account with that email exists, a 6-digit verification code has been sent.');
      setStep('otp');
    } catch (err) {
      haptic.warn();
      setError(errorMessage(err, 'Could not send reset code.'));
    } finally {
      setBusy(false);
    }
  };

  const resendOtp = async () => {
    if (cooldown > 0 || busy) return;
    await requestOtp();
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      haptic.warn();
      setError('Enter all 6 digits of the verification code.');
      return;
    }

    setBusy(true);
    setError('');
    setInfo('');
    try {
      const { data } = await api.post('/auth/verify-reset-otp', {
        email: email.trim().toLowerCase(),
        otp: cleanOtp,
      });
      haptic.success();
      setResetToken(data.resetToken);
      setInfo('Code verified. Choose your new password.');
      setStep('reset');
    } catch (err) {
      haptic.warn();
      setError(errorMessage(err, 'Invalid or expired verification code.'));
    } finally {
      setBusy(false);
    }
  };

  const submitReset = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      haptic.warn();
      setError('Use at least 8 characters for your new password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      haptic.warn();
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    setError('');
    setInfo('');
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: email.trim().toLowerCase(),
        resetToken,
        newPassword,
        confirmPassword,
      });
      haptic.success();
      toast.show({
        message: data.message || 'Password reset! You can log in now.',
        tone: 'success',
        icon: 'check-circle-rounded',
      });
      navigate('/login', { replace: true, state: { email: email.trim().toLowerCase() } });
    } catch (err) {
      haptic.warn();
      setError(errorMessage(err, 'Could not reset password.'));
    } finally {
      setBusy(false);
    }
  };

  const strength = strengthOf(newPassword);
  const otpChars = otp.split('');

  const renderOtpBox = (i) => {
    const ch = otpChars[i];
    const active = otpFocused && (i === otpChars.length || (otpChars.length === 6 && i === 5));
    return (
      <motion.span
        key={i}
        className="otp-box"
        data-active={active ? 'yes' : 'no'}
        data-error={error ? 'yes' : 'no'}
        animate={error ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.4 }}
      >
        <AnimatePresence mode="popLayout">
          {ch ? (
            <motion.span
              key={ch + i}
              initial={{ y: 10, opacity: 0, scale: 0.6 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              {ch}
            </motion.span>
          ) : (
            active && <span className="caret" />
          )}
        </AnimatePresence>
      </motion.span>
    );
  };

  const headCopy =
    step === 'email'
      ? {
          title: 'Forgot password?',
          sub: 'Enter your registered email and we will send you a 6-digit verification code.',
        }
      : step === 'otp'
        ? {
            title: 'Enter verification code',
            sub: `We sent a 6-digit code to ${email}. It expires in 10 minutes.`,
          }
        : {
            title: 'Create new password',
            sub: 'Choose a strong new password of at least 8 characters.',
          };

  const onSubmit = step === 'email' ? requestOtp : step === 'otp' ? verifyOtp : submitReset;

  return (
    <div className="onb">
      <form className="onb-content" onSubmit={onSubmit} noValidate>
        <div className="onb-top">
          <IconButton icon="arrow-back-rounded" label="Back" onClick={handleBack} />
          <Logo />
          <span style={{ width: 44 }} />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            className="onb-head"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1 className="onb-h1">{headCopy.title}</h1>
            <p className="onb-sub">{headCopy.sub}</p>
          </motion.div>
        </AnimatePresence>

        {info && (
          <div className="form-success" role="status">
            <Icon name="mark-email-read-outline-rounded" />
            <span>{info}</span>
          </div>
        )}

        {step === 'email' && (
          <div className="onb-fields">
            <div className="onb-field">
              <span className="field-label">Registered email</span>
              <TextField
                icon="mail-outline-rounded"
                type="email"
                inputMode="email"
                placeholder="you@company.com"
                autoComplete="email"
                autoFocus
                value={email}
                invalid={Boolean(error)}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
        )}

        {step === 'otp' && (
          <div className="onb-fields">
            <div className="otp" onClick={() => otpInputRef.current?.focus()}>
              {[0, 1, 2].map(renderOtpBox)}
              <span className="otp-dash" />
              {[3, 4, 5].map(renderOtpBox)}
              <input
                ref={otpInputRef}
                className="otp-input"
                aria-label="6-digit verification code"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                autoFocus
                value={otp}
                onFocus={() => setOtpFocused(true)}
                onBlur={() => setOtpFocused(false)}
                onChange={(e) => {
                  setError('');
                  setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                }}
              />
            </div>

            <div className="otp-resend-row">
              <span>Didn&apos;t receive the code?</span>
              <button
                type="button"
                className="link-accent tap"
                disabled={cooldown > 0 || busy}
                onClick={resendOtp}
                style={{ opacity: cooldown > 0 ? 0.55 : 1 }}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>
          </div>
        )}

        {step === 'reset' && (
          <div className="onb-fields">
            <div className="onb-field">
              <span className="field-label">New password</span>
              <TextField
                icon="lock-outline-rounded"
                type={showNewPw ? 'text' : 'password'}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                autoFocus
                value={newPassword}
                invalid={Boolean(error) && newPassword.length < 8}
                onChange={(e) => setNewPassword(e.target.value)}
                trailing={
                  <button
                    type="button"
                    className="tap"
                    aria-label={showNewPw ? 'Hide password' : 'Show password'}
                    onClick={() => setShowNewPw((v) => !v)}
                    style={{ display: 'flex', color: 'var(--color-ink-45)' }}
                  >
                    <Icon
                      name={showNewPw ? 'visibility-off-outline-rounded' : 'visibility-outline-rounded'}
                    />
                  </button>
                }
              />
              <div className="strength" aria-live="polite">
                {[1, 2, 3, 4].map((i) => (
                  <i
                    key={i}
                    style={{
                      background: i <= strength.score ? STRENGTH_COLOR[strength.score] : undefined,
                    }}
                  />
                ))}
                <b style={{ color: STRENGTH_COLOR[strength.score] || 'var(--color-ink-45)' }}>
                  {strength.label || ' '}
                </b>
              </div>
            </div>

            <div className="onb-field">
              <span className="field-label">Confirm password</span>
              <TextField
                icon="lock-outline-rounded"
                type={showConfirmPw ? 'text' : 'password'}
                placeholder="Re-enter your new password"
                autoComplete="new-password"
                value={confirmPassword}
                invalid={Boolean(error) && newPassword !== confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                trailing={
                  <button
                    type="button"
                    className="tap"
                    aria-label={showConfirmPw ? 'Hide password' : 'Show password'}
                    onClick={() => setShowConfirmPw((v) => !v)}
                    style={{ display: 'flex', color: 'var(--color-ink-45)' }}
                  >
                    <Icon
                      name={
                        showConfirmPw
                          ? 'visibility-off-outline-rounded'
                          : 'visibility-outline-rounded'
                      }
                    />
                  </button>
                }
              />
            </div>
          </div>
        )}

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
          {step === 'email'
            ? 'Send OTP'
            : step === 'otp'
              ? 'Verify OTP'
              : 'Reset password'}
        </Button>
      </form>
    </div>
  );
}

