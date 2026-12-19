import { useState } from 'react';
import { motion } from 'motion/react';
import Sheet from '../components/Sheet';
import { Card, Icon, SettingsRow } from '../components/ui';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../services/api';
import { formatTime } from '../lib/dates';
import { ownMeta, STATUS_API, STATUS_LABEL, STATUSES, statusKey } from '../lib/tasks';
import { haptic } from '../lib/haptics';

const STATUS_ICON = {
  pending: 'radio-button-unchecked',
  progress: 'clock-loader-40',
  done: 'check-circle-outline-rounded',
};

/** "24 Quick Status": one tap sets the status and saves instantly. */
export default function QuickStatusSheet({ open, onClose, task: initial }) {
  const { tasks, updateTask, deleteTask } = useData();
  const { openUpdateForm } = useSheets();
  const toast = useToast();
  const task = tasks.find((t) => t._id === initial._id) || initial;
  const [current, setCurrent] = useState(statusKey(task));

  const setStatus = async (key) => {
    if (key === current) return;
    const prev = current;
    setCurrent(key);
    key === 'done' ? haptic.success() : haptic.select();
    try {
      await updateTask(task._id, { status: STATUS_API[key] });
      setTimeout(onClose, 380);
      if (key === 'done') toast.show({ message: 'Nice — marked done', icon: 'celebration-outline-rounded' });
    } catch (err) {
      setCurrent(prev);
      toast.show({ tone: 'error', message: errorMessage(err, 'Could not update status') });
    }
  };

  const remove = () => {
    onClose();
    const { undo } = deleteTask(task._id, {
      onError: (err) => toast.show({ tone: 'error', message: errorMessage(err, 'Could not delete update') }),
    });
    toast.show({
      message: 'Update deleted',
      icon: 'delete-outline-rounded',
      duration: 4500,
      action: { label: 'Undo', onClick: undo },
    });
  };

  return (
    <Sheet open={open} onClose={onClose} label="Update status">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h2 className="sheet-title">{task.title}</h2>
        <span className="sheet-sub">
          {ownMeta(task)} · posted {formatTime(task.createdAt)}
        </span>
      </div>
      <p className="qs-hint">Set status — one tap, saves instantly</p>
      <div className="qs-row">
        {STATUSES.map((key) => {
          const on = key === current;
          return (
            <motion.button
              key={key}
              type="button"
              className="qs-opt"
              data-status={key}
              data-selected={on ? 'yes' : 'no'}
              aria-pressed={on}
              onClick={() => setStatus(key)}
              whileTap={{ scale: 0.94 }}
            >
              <motion.span
                key={on ? `${key}-on` : key}
                initial={on ? { scale: 0.4, rotate: -40 } : false}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                style={{ display: 'inline-flex' }}
              >
                <Icon name={STATUS_ICON[key]} />
              </motion.span>
              <span>{STATUS_LABEL[key]}</span>
            </motion.button>
          );
        })}
      </div>
      <Card style={{ marginTop: 16 }}>
        <SettingsRow
          icon="edit-rounded"
          label="Edit details"
          onClick={() => {
            onClose();
            setTimeout(() => openUpdateForm({ task }), 120);
          }}
        />
        <SettingsRow icon="delete-outline-rounded" label="Delete update" tone="danger" divider={false} onClick={remove} />
      </Card>
      <p className="lock-note" style={{ justifyContent: 'center', marginTop: 16 }}>
        <Icon name="lock-outline-rounded" />
        Only you can edit or delete your updates
      </p>
    </Sheet>
  );
}
