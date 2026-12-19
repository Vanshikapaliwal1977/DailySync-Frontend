import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useIsDesktop } from '../hooks/useMedia';
import { AnimatePresence, motion } from 'motion/react';
import { DefaultChip, Icon } from './ui';
import TagSelect from './TagMenu';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../services/api';
import { addDays, defaultDue, dueToApi, formatShort, startOfDay } from '../lib/dates';
import { PRIORITIES, STATUS_API, STATUS_LABEL } from '../lib/tasks';
import { haptic } from '../lib/haptics';

const STATUS_ICON = {
  pending: ['radio-button-unchecked', 'var(--color-pending)'],
  progress: ['clock-loader-40', 'var(--color-progress)'],
};
const PRIORITY_COLOR = { Low: 'var(--color-ink-45)', Medium: 'var(--color-priority-medium)', High: 'var(--color-danger)' };
const DUE_CYCLE = [2, 0, 1, 7];

/**
 * QuickComposer: type a title and send. The chips under it show the
 * defaults the update gets; tap one to cycle it, or open "More details".
 */
export default function QuickComposer({ placeholder = 'What are you working on?', onPosted }) {
  const { createTask, active } = useData();
  const { openUpdateForm } = useSheets();
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('pending');
  const [priority, setPriority] = useState('Medium');
  const [dueStep, setDueStep] = useState(0);
  const [tag, setTag] = useState(null);
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);

  const due = dueStep === 0 ? defaultDue() : addDays(startOfDay(), DUE_CYCLE[dueStep]);
  const canSend = Boolean(title.trim()) && !sending && Boolean(active);

  const reset = () => {
    setTitle('');
    setStatus('pending');
    setPriority('Medium');
    setDueStep(0);
  };

  const send = async () => {
    if (!canSend) {
      inputRef.current?.focus();
      return;
    }
    const payload = {
      title: title.trim(),
      description: '',
      status: STATUS_API[status],
      priority,
      dueDate: dueToApi(due),
      tag: tag ? { name: tag.name, color: tag.color } : null,
    };
    setSending(true);
    reset();
    haptic.success();
    try {
      await createTask(payload);
      toast.show({ message: 'Update posted', tone: 'success', icon: 'check-circle-rounded' });
      onPosted?.();
    } catch (err) {
      setTitle(payload.title);
      toast.show({ message: errorMessage(err, 'Could not post that.'), tone: 'error' });
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const more = () =>
    openUpdateForm({
      draft: { title: title.trim(), status, priority, dueDate: due, tag },
      onSaved: reset,
    });

  return (
    <motion.div
      className="qc"
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <form
        className="qc-field"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <button type="button" className="tap" aria-label="New update" onClick={() => (desktop || title.trim() ? more() : navigate('/add'))} style={{ display: 'flex' }}>
          <Icon name="add-rounded" className="qc-plus" />
        </button>
        <input
          ref={inputRef}
          className="qc-input"
          value={title}
          maxLength={120}
          placeholder={active ? placeholder : 'Join a workspace to post'}
          disabled={!active}
          onChange={(e) => setTitle(e.target.value)}
          enterKeyHint="send"
        />
        <motion.button
          type="submit"
          className="qc-send"
          aria-label="Post update"
          disabled={!active || sending}
          animate={{ scale: canSend ? 1 : 0.92 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25 }}
        >
          <Icon name="arrow-upward-rounded" />
        </motion.button>
      </form>
      <div className="qc-defs">
        <DefaultChip
          icon={STATUS_ICON[status][0]}
          iconColor={STATUS_ICON[status][1]}
          label={STATUS_LABEL[status]}
          role="button"
          onClick={() => {
            haptic.select();
            setStatus((s) => (s === 'pending' ? 'progress' : 'pending'));
          }}
        />
        <DefaultChip
          icon="flag-rounded"
          iconColor={PRIORITY_COLOR[priority]}
          label={priority}
          role="button"
          onClick={() => {
            haptic.select();
            setPriority((p) => PRIORITIES[(PRIORITIES.indexOf(p) + 1) % PRIORITIES.length]);
          }}
        />
        <DefaultChip
          icon="calendar-today-outline-rounded"
          label={formatShort(due)}
          role="button"
          onClick={() => {
            haptic.select();
            setDueStep((n) => (n + 1) % DUE_CYCLE.length);
          }}
        />
        <TagSelect value={tag} onChange={setTag} size="sm" draftTitle={title} placement="up" />
        <AnimatePresence>
          {title.trim() && (
            <motion.button
              type="button"
              className="dc tap qc-more"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              onClick={more}
            >
              More details
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
