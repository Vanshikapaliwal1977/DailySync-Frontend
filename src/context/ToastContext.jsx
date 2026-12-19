import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '../components/ui';
import { haptic } from '../lib/haptics';

const ToastContext = createContext(null);

const ICONS = { success: 'check-circle-rounded', error: 'error-outline-rounded', info: 'notifications-outline-rounded' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  /**
   * show('Saved') or show({ message, tone, action: { label, onClick }, duration })
   */
  const show = useCallback(
    (input) => {
      const opts = typeof input === 'string' ? { message: input } : input;
      const id = Math.random().toString(36).slice(2);
      const toast = { id, tone: 'success', duration: 2600, ...opts };
      if (toast.tone === 'error') haptic.warn();
      setToasts((list) => [...list.slice(-2), toast]);
      timers.current.set(
        id,
        setTimeout(() => {
          toast.onExpire?.();
          dismiss(id);
        }, toast.duration)
      );
      return id;
    },
    [dismiss]
  );

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              className="toast"
              data-tone={t.tone}
              initial={{ opacity: 0, y: -24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 500, damping: 34 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.8, bottom: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.y < -30) dismiss(t.id);
              }}
            >
              <Icon name={t.icon || ICONS[t.tone] || ICONS.info} />
              <span>{t.message}</span>
              {t.action && (
                <button
                  type="button"
                  className="toast-action tap"
                  onClick={() => {
                    t.action.onClick();
                    dismiss(t.id);
                  }}
                >
                  {t.action.label}
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
