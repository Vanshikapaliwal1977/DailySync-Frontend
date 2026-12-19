import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import Mascot from '../components/Mascot';
import { Button, Icon, Logo } from '../components/ui';
import { formatDay } from '../lib/dates';

const HEART =
  'M14.386 24.789q-3.412-2.654-5.893-4.945-2.508-2.317-4.145-4.34-1.665-2.057-2.494-3.889-.854-1.89-.854-3.615 0-1.656.599-3.026.566-1.292 1.612-2.221.973-.866 2.251-1.32 1.217-.433 2.538-.433 1.273 0 2.422.42 1.074.393 2.067 1.166.884.687 1.759 1.721.749.885 1.584 2.138l-.832.555-.832-.555q.835-1.253 1.584-2.138.875-1.034 1.759-1.721.993-.773 2.067-1.166 1.149-.42 2.422-.42 1.321 0 2.538.433 1.278.454 2.251 1.32 1.046.929 1.612 2.221.599 1.37.599 3.026 0 1.725-.854 3.615-.829 1.832-2.494 3.889-1.637 2.023-4.145 4.34-2.481 2.291-5.893 4.945-.132.103-.289.157-.158.054-.325.054-.167 0-.325-.054-.157-.054-.289-.157zM15.614 23.211l-.614.789-.614-.789q6.627-5.155 9.712-8.965 2.902-3.585 2.902-6.246 0-1.237-.432-2.224-.389-.89-1.107-1.529-.683-.606-1.593-.93-.892-.317-1.868-.317-.919 0-1.735.298-.78.286-1.526.866-.719.56-1.46 1.435-.675.798-1.447 1.956-.027.041-.059.079-.031.038-.066.073-.035.035-.073.066-.038.032-.079.059-.166.11-.361.149-.195.039-.39 0-.195-.039-.36-.15-.166-.111-.276-.276-.772-1.158-1.447-1.956-.741-.875-1.46-1.435-.746-.58-1.526-.866-.816-.298-1.735-.298-.976 0-1.868.317-.91.324-1.593.93-.718.639-1.107 1.529-.432.987-.432 2.224 0 2.661 2.902 6.246 3.085 3.81 9.712 8.965z';
const SPARK =
  'M1.2 19.4l6-8q.119-.159.291-.26.171-.102.368-.13.196-.028.389.021.193.05.352.169.159.119.26.291.102.171.13.368.028.196-.021.389-.05.193-.169.352l-6 8q-.119.159-.291.26-.171.102-.368.13-.196.028-.389-.021-.193-.05-.352-.169-.159-.119-.26-.291-.102-.171-.13-.368-.028-.196.021-.389.05-.193.169-.352zM11.003 15.917l1-12q.017-.198.108-.375.091-.177.243-.305.152-.129.341-.189.19-.061.388-.045.198.017.375.108.177.091.305.243.129.152.189.341.061.19.045.388l-1 12q-.017.198-.108.375-.091.177-.243.305-.152.129-.341.189-.19.061-.388.045-.198-.017-.375-.108-.177-.091-.305-.243-.129-.152-.189-.341-.061-.19-.045-.388zM17.2 17.4l6-8q.119-.159.291-.26.171-.102.368-.13.196-.028.389.021.193.05.352.169.159.119.26.291.102.171.13.368.028.196-.021.389-.05.193-.169.352l-6 8q-.119.159-.291.26-.171.102-.368.13-.196.028-.389-.021-.193-.05-.352-.169-.159-.119-.26-.291-.102-.171-.13-.368-.028-.196.021-.389.05-.193.169-.352z';

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { type: 'spring', stiffness: 260, damping: 26, delay },
});

/** The decorative stage from "01 Welcome": hills, glow, mascot and live-looking chips. */
export function WelcomeStage({ className = '' }) {
  return (
    <div className={`welcome-stage ${className}`} aria-hidden="true">
      <motion.div
        className="welcome-glow"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: [1, 1.06, 1] }}
        transition={{ opacity: { duration: 0.8 }, scale: { duration: 5, repeat: Infinity, ease: 'easeInOut' } }}
      />
      <motion.svg
        viewBox="0 0 300 140"
        preserveAspectRatio="none"
        style={{ left: -40, top: 330, width: 300, height: 140, zIndex: 1 }}
        {...rise(0.1)}
      >
        <path d="M0 140c40-100 120-140 170-120 50 20 90 70 130 120z" fill="#f2cfc5" />
      </motion.svg>
      <motion.svg
        viewBox="0 0 260 180"
        preserveAspectRatio="none"
        style={{ left: 180, top: 300, width: 260, height: 180, zIndex: 2 }}
        {...rise(0.16)}
      >
        <path d="M0 180c50-120 130-180 200-150 30 15 50 50 60 90v60z" fill="#ecbfb4" />
      </motion.svg>
      <motion.svg
        viewBox="0 0 430 140"
        preserveAspectRatio="none"
        style={{ left: -20, top: 420, width: 430, height: 140, zIndex: 3 }}
        {...rise(0.22)}
      >
        <path d="M0 60c90-50 200-60 300-35 60 15 100 25 130 20v95h-430z" fill="#f6e2da" />
      </motion.svg>
      <motion.div
        style={{ left: 85, top: 168, width: 220, height: 220, zIndex: 4 }}
        initial={{ opacity: 0, scale: 0.5, y: 40 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.25 }}
      >
        <Mascot size={220} />
      </motion.div>
      <motion.div
        className="float-chip"
        style={{ left: 18, top: 120 }}
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0, y: [0, -6, 0] }}
        transition={{
          opacity: { delay: 0.55 },
          x: { type: 'spring', stiffness: 200, damping: 20, delay: 0.55 },
          y: { duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 1.2 },
        }}
      >
        <span className="float-chip-badge" style={{ background: 'var(--color-done-soft)', color: 'var(--color-done)' }}>
          <Icon name="check-rounded" />
        </span>
        <span>
          <b>Aanya posted</b>
          <span>Onboarding flow · In Progress</span>
        </span>
      </motion.div>
      <motion.div
        className="float-chip"
        style={{ left: 196, top: 360 }}
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0, y: [0, 6, 0] }}
        transition={{
          opacity: { delay: 0.7 },
          x: { type: 'spring', stiffness: 200, damping: 20, delay: 0.7 },
          y: { duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 1.4 },
        }}
      >
        <span className="float-chip-badge" style={{ background: 'var(--color-blush)', color: 'var(--color-accent)' }}>
          <Icon name="groups-rounded" />
        </span>
        <span>
          <b>4 of 6 synced</b>
          <span>Today, {formatDay(new Date()).replace(',', '')}</span>
        </span>
      </motion.div>
      <motion.svg
        viewBox="0 0 30 26"
        style={{ left: 300, top: 150, width: 30, height: 26, zIndex: 7 }}
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: [1, 1.15, 1] }}
        transition={{ opacity: { delay: 0.9 }, scale: { duration: 1.6, repeat: Infinity, delay: 0.9 } }}
      >
        <path d={HEART} fill="#d98a6a" />
      </motion.svg>
      <motion.svg
        viewBox="0 0 26 22"
        style={{ left: 64, top: 330, width: 26, height: 22, zIndex: 8 }}
        initial={{ opacity: 0, rotate: -30 }}
        animate={{ opacity: 1, rotate: [0, 8, 0] }}
        transition={{ opacity: { delay: 1 }, rotate: { duration: 3, repeat: Infinity, delay: 1 } }}
      >
        <path d={SPARK} fill="#d98a6a" />
      </motion.svg>
    </div>
  );
}

/** "01 Welcome" */
export default function WelcomePage() {
  const navigate = useNavigate();
  return (
    <div className="welcome">
      <div className="welcome-hero">
        <div className="welcome-bg">
          <WelcomeStage />
        </div>
        <motion.div className="welcome-logo" {...rise(0.05)}>
          <Logo />
        </motion.div>
      </div>
      <motion.div
        className="welcome-sheet"
        initial={{ y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 26, delay: 0.15 }}
      >
        <span className="grabber" />
        <motion.h1 className="welcome-h1" {...rise(0.3)}>
          Your team's day,
          <br />
          in one calm place.
        </motion.h1>
        <motion.p className="welcome-copy" {...rise(0.38)}>
          Post what you worked on, see who's checked in, and keep every update in sync — in under a minute.
        </motion.p>
        <motion.div className="proof-row" {...rise(0.46)}>
          <span className="proof">
            <Icon name="bolt-outline-rounded" />
            30-sec updates
          </span>
          <span className="proof">
            <Icon name="groups-outline-rounded" />
            Team workspaces
          </span>
          <span className="proof">
            <Icon name="history-rounded" />
            Daily history
          </span>
        </motion.div>
        <motion.div style={{ width: '100%' }} {...rise(0.54)}>
          <Button icon="arrow-forward-rounded" onClick={() => navigate('/signup')}>
            Get started
          </Button>
        </motion.div>
        <motion.div className="login-link" {...rise(0.6)}>
          Already on a team?
          <button type="button" className="link-accent tap" onClick={() => navigate('/login')}>
            Log in
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}
