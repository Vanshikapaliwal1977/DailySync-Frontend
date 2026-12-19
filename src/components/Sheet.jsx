import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { useIsDesktop } from '../hooks/useMedia';

const sheetSpring = { type: 'spring', stiffness: 420, damping: 40, mass: 0.9 };

let openCount = 0;
const lockScroll = () => {
  openCount += 1;
  document.documentElement.style.overflow = 'hidden';
};
const unlockScroll = () => {
  openCount = Math.max(0, openCount - 1);
  if (!openCount) document.documentElement.style.overflow = '';
};

/**
 * Bottom sheet on mobile (drag the grabber or the sheet down to dismiss);
 * a centred dialog on desktop. Matches the 32px-top-radius sheets in the design.
 */
export default function Sheet({ open, onClose, children, label, className = '', fullHeight = false }) {
  const isDesktop = useIsDesktop();
  const controls = useDragControls();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    lockScroll();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const t = setTimeout(() => panelRef.current?.focus({ preventScroll: true }), 60);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKey);
      clearTimeout(t);
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="scrim"
            className="scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
          />
          {isDesktop ? (
            <motion.div
              key="dialog"
              ref={panelRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label={label}
              className={`sheet sheet-dialog ${className}`}
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={sheetSpring}
            >
              <div className="sheet-body">{children}</div>
            </motion.div>
          ) : (
            <motion.div
              key="sheet"
              ref={panelRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label={label}
              className={`sheet ${className}`}
              style={fullHeight ? { height: 'calc(100dvh - var(--safe-top) - 56px)' } : undefined}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={sheetSpring}
              drag="y"
              dragListener={false}
              dragControls={controls}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.04, bottom: 0.9 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 110 || info.velocity.y > 600) onClose?.();
              }}
            >
              <div
                className="sheet-drag"
                onPointerDown={(e) => controls.start(e)}
                style={{ touchAction: 'none', display: 'flex', flexDirection: 'column', margin: '-10px -24px 0', padding: '10px 24px 0' }}
              >
                <span className="grabber" />
              </div>
              <div className="sheet-body">{children}</div>
            </motion.div>
          )}
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}

/** Title row used at the top of most sheets: title, subtitle, close button. */
export function SheetHeader({ title, subtitle, action }) {
  return (
    <div className="sheet-head">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
        <h2 className="sheet-title">{title}</h2>
        {subtitle && <span className="sheet-sub">{subtitle}</span>}
      </div>
      {action}
    </div>
  );
}
