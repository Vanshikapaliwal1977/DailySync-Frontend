import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from './ui';

/** A soft pill that drops in from the top while the device is offline. */
export default function OfflineBanner() {
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false);
  const [back, setBack] = useState(false);

  useEffect(() => {
    let t;
    const on = () => {
      setOffline(false);
      setBack(true);
      t = setTimeout(() => setBack(false), 2200);
    };
    const off = () => {
      clearTimeout(t);
      setBack(false);
      setOffline(true);
    };
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      clearTimeout(t);
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return (
    <AnimatePresence>
      {(offline || back) && (
        <motion.div
          role="status"
          className="offline"
          data-back={back ? 'yes' : 'no'}
          initial={{ y: -60, opacity: 0, x: '-50%' }}
          animate={{ y: 0, opacity: 1, x: '-50%' }}
          exit={{ y: -60, opacity: 0, x: '-50%' }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        >
          <Icon name={back ? 'check-circle-rounded' : 'wifi-off-rounded'} />
          <span>{back ? 'Back online' : "You're offline — changes will fail until you reconnect"}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
