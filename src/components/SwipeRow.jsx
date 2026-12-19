import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { Icon } from './ui';
import { haptic } from '../lib/haptics';

const ACTION_W = 68;
const OPEN_X = -ACTION_W * 2;

// Only one row stays open at a time.
const bus = new EventTarget();

/**
 * Slide left to reveal Edit / Delete (as in "20 Updates Mine"). A long swipe
 * past the actions deletes straight away.
 */
export default function SwipeRow({ id, children, onEdit, onDelete, disabled, divider }) {
  const x = useMotionValue(0);
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState(false);
  const dragged = useRef(false);
  const deleteScale = useTransform(x, [OPEN_X - 80, OPEN_X, 0], [1.08, 1, 0.6]);
  const editScale = useTransform(x, [OPEN_X, -ACTION_W, 0], [1, 0.85, 0.6]);

  const snap = (to) => {
    setLive(true);
    animate(x, to, {
      type: 'spring',
      stiffness: 520,
      damping: 42,
      onComplete: () => setLive(to !== 0),
    });
    setOpen(to !== 0);
    if (to !== 0) bus.dispatchEvent(new CustomEvent('open', { detail: id }));
  };

  useEffect(() => {
    const onOther = (e) => {
      // Rows that are already closed have nothing to animate.
      if (e.detail === id || x.get() === 0) return;
      setOpen(false);
      animate(x, 0, {
        type: 'spring',
        stiffness: 520,
        damping: 42,
        onComplete: () => setLive(false),
      });
    };
    bus.addEventListener('open', onOther);
    return () => bus.removeEventListener('open', onOther);
  }, [id, x]);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (!e.target.closest?.(`[data-swipe-id="${id}"]`)) snap(0);
    };
    document.addEventListener('pointerdown', onDoc);
    return () => document.removeEventListener('pointerdown', onDoc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id]);

  if (disabled) return children;

  return (
    <div className={`swipe ${divider ? 'row-divider' : ''}`} data-swipe-id={id}>
      <div className="swipe-actions" aria-hidden={!open}>
        <motion.button
          type="button"
          className="swipe-action"
          data-kind="edit"
          tabIndex={open ? 0 : -1}
          onClick={() => {
            snap(0);
            onEdit?.();
          }}
        >
          <motion.span style={{ scale: editScale, display: 'inline-flex' }}>
            <Icon name="edit-outline-rounded" />
          </motion.span>
          Edit
        </motion.button>
        <motion.button
          type="button"
          className="swipe-action"
          data-kind="delete"
          tabIndex={open ? 0 : -1}
          onClick={() => {
            haptic.warn();
            snap(0);
            onDelete?.();
          }}
        >
          <motion.span style={{ scale: deleteScale, display: 'inline-flex' }}>
            <Icon name="delete-outline-rounded" />
          </motion.span>
          Delete
        </motion.button>
      </div>
      <motion.div
        className="swipe-front"
        data-live={live ? 'yes' : 'no'}
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: OPEN_X, right: 0 }}
        dragElastic={{ left: 0.5, right: 0.05 }}
        onDragStart={() => {
          dragged.current = true;
          setLive(true);
        }}
        onDragEnd={(_, info) => {
          setTimeout(() => {
            dragged.current = false;
          }, 0);
          const pos = x.get();
          if (pos < OPEN_X - 90 || info.velocity.x < -1400) {
            haptic.warn();
            snap(0);
            onDelete?.();
            return;
          }
          if (pos < OPEN_X / 2 || info.velocity.x < -400) {
            haptic.tap();
            snap(OPEN_X);
          } else snap(0);
        }}
        onClickCapture={(e) => {
          // A drag should not also count as a tap on the row.
          if (dragged.current || open) {
            e.stopPropagation();
            e.preventDefault();
            if (open) snap(0);
          }
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
