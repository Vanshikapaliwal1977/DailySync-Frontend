import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { Icon } from './ui';
import { haptic } from '../lib/haptics';

const THRESHOLD = 72;

/**
 * Touch pull-to-refresh for the page scroll. Wrap a screen's content; the
 * spinner drops in from the top when pulled at scroll position 0.
 */
export default function PullToRefresh({ onRefresh, children }) {
  const y = useMotionValue(0);
  const [busy, setBusy] = useState(false);
  // The whole screen is translated during a pull, so promote it for the
  // duration instead of leaving a page-sized layer around all the time.
  const [pulling, setPulling] = useState(false);
  const start = useRef(null);
  const armed = useRef(false);
  const busyRef = useRef(false);
  const rotate = useTransform(y, [0, THRESHOLD], [0, 270]);
  const opacity = useTransform(y, [0, 24, THRESHOLD], [0, 0.6, 1]);
  const contentY = useTransform(y, (v) => v * 0.5);

  useEffect(() => {
    const onStart = (e) => {
      if (busyRef.current || window.scrollY > 0 || e.touches.length !== 1) return;
      start.current = e.touches[0].clientY;
      armed.current = false;
    };
    const onMove = (e) => {
      if (start.current === null) return;
      const dy = e.touches[0].clientY - start.current;
      if (dy <= 0 || window.scrollY > 0) {
        if (y.get() !== 0) y.set(0);
        return;
      }
      setPulling(true);
      const pulled = Math.min(120, dy * 0.55);
      y.set(pulled);
      if (pulled >= THRESHOLD && !armed.current) {
        armed.current = true;
        haptic.select();
      } else if (pulled < THRESHOLD) armed.current = false;
    };
    const onEnd = async () => {
      if (start.current === null) return;
      start.current = null;
      if (y.get() >= THRESHOLD && onRefresh) {
        busyRef.current = true;
        setBusy(true);
        animate(y, THRESHOLD * 0.8, { type: 'spring', stiffness: 400, damping: 30 });
        try {
          await onRefresh();
        } finally {
          busyRef.current = false;
          setBusy(false);
          animate(y, 0, {
            type: 'spring',
            stiffness: 400,
            damping: 34,
            onComplete: () => setPulling(false),
          });
        }
      } else {
        animate(y, 0, {
          type: 'spring',
          stiffness: 400,
          damping: 34,
          onComplete: () => setPulling(false),
        });
      }
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, [onRefresh, y]);

  return (
    <div style={{ position: 'relative' }}>
      <motion.div className="ptr" style={{ y, opacity, top: 'calc(var(--safe-top) + 4px)' }} aria-hidden>
        <motion.span style={{ rotate: busy ? undefined : rotate, display: 'inline-flex' }}>
          <span style={busy ? { display: 'inline-flex', animation: 'spin .8s linear infinite' } : { display: 'inline-flex' }}>
            <Icon name="refresh-rounded" />
          </span>
        </motion.span>
      </motion.div>
      <motion.div className="ptr-content" data-pulling={pulling ? 'yes' : 'no'} style={{ y: contentY }}>
        {children}
      </motion.div>
    </div>
  );
}
