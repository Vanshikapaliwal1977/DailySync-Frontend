import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../services/api';
import TagSelect from '../components/TagMenu';
import { Avatar, Button, DefaultChip, Icon, Toggle } from '../components/ui';
import { defaultDue, dueToApi, formatShort, fromInputDate, toInputDate } from '../lib/dates';
import { sameId } from '../lib/people';
import { PRIORITIES, STATUS_API, STATUS_LABEL } from '../lib/tasks';
import { haptic } from '../lib/haptics';

const STATUS_ICON = {
  pending: ['radio-button-unchecked', 'var(--color-pending)'],
  progress: ['clock-loader-40', 'var(--color-progress)'],
  done: ['check-circle-outline-rounded', 'var(--color-done)'],
};
const PRIORITY_COLOR = { Low: 'var(--color-ink-45)', Medium: 'var(--color-priority-medium)', High: 'var(--color-danger)' };
const KEEP_KEY = 'dailysync_keep_open';

/** "18 Quick Add" */
export default function QuickAddPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { active, myTasks, createTask, updateTask } = useData();
  const { openUpdateForm } = useSheets();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('pending');
  const [priority, setPriority] = useState('Medium');
  const [due, setDue] = useState(defaultDue);
  const [tag, setTag] = useState(null);
  const [keep, setKeep] = useState(() => localStorage.getItem(KEEP_KEY) === '1');
  const [saving, setSaving] = useState(false);
  const [shake, setShake] = useState(0);
  const [posted, setPosted] = useState(0);
  const titleRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => titleRef.current?.focus(), 250);
    return () => clearTimeout(t);
  }, []);

  const inProgress = useMemo(() => myTasks.filter((t) => t.status === 'In Progress').slice(0, 6), [myTasks]);
  const teammates = useMemo(() => (active?.members || []).filter((m) => !sameId(m, user?._id)), [active, user]);

  const close = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));

  const post = async () => {
    const clean = title.trim();
    if (!clean) {
      haptic.warn();
      setShake((n) => n + 1);
      titleRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      await createTask({
        title: clean,
        description: note.trim(),
        status: STATUS_API[status],
        priority,
        dueDate: dueToApi(due),
        tag: tag ? { name: tag.name, color: tag.color } : null,
      });
      haptic.success();
      if (keep) {
        setTitle('');
        setNote('');
        setPosted((n) => n + 1);
        toast.show({ message: 'Posted — add the next one', icon: 'check-circle-rounded' });
        titleRef.current?.focus();
      } else {
        toast.show({ message: 'Update posted', icon: 'check-circle-rounded' });
        close();
      }
    } catch (err) {
      toast.show({ tone: 'error', message: errorMessage(err, 'Could not post that') });
    } finally {
      setSaving(false);
    }
  };

  const markDone = async (t) => {
    haptic.success();
    try {
      await updateTask(t._id, { status: 'Done' });
      toast.show({ message: `“${t.title}” marked done`, icon: 'celebration-outline-rounded' });
    } catch (err) {
      toast.show({ tone: 'error', message: errorMessage(err, 'Could not update that') });
    }
  };

  return (
    <motion.div
      className="qa"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 40 }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
    >
      <header className="qa-head">
        <button type="button" className="qa-link tap" onClick={close}>
          Cancel
        </button>
        <b>New update</b>
        <button
          type="button"
          className="qa-link qa-accent tap"
          onClick={() => {
            openUpdateForm({ draft: { title, description: note, status, priority, dueDate: due, tag }, onSaved: close });
          }}
        >
          More details
        </button>
      </header>

      <div className="qa-body">
        <motion.div
          key={shake}
          className="qa-card"
          animate={shake ? { x: [0, -8, 8, -4, 4, 0] } : {}}
          transition={{ duration: 0.4 }}
        >
          <input
            ref={titleRef}
            className="qa-title"
            value={title}
            maxLength={120}
            placeholder="What are you working on?"
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && post()}
            enterKeyHint="send"
          />
          <textarea
            className="qa-note"
            rows={2}
            value={note}
            placeholder="Add a note (optional)"
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="qa-defs">
            <DefaultChip picker icon={STATUS_ICON[status][0]} iconColor={STATUS_ICON[status][1]} label={STATUS_LABEL[status]}>
              <select className="dc-native" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
                {Object.keys(STATUS_ICON).map((k) => (
                  <option key={k} value={k}>
                    {STATUS_LABEL[k]}
                  </option>
                ))}
              </select>
            </DefaultChip>
            <DefaultChip picker icon="flag-rounded" iconColor={PRIORITY_COLOR[priority]} label={priority}>
              <select className="dc-native" aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
                {PRIORITIES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </DefaultChip>
            <DefaultChip picker icon="calendar-today-outline-rounded" label={formatShort(due)}>
              <input
                type="date"
                className="dc-native"
                aria-label="Due date"
                value={toInputDate(due)}
                onChange={(e) => e.target.value && setDue(fromInputDate(e.target.value))}
              />
            </DefaultChip>
            <TagSelect value={tag} onChange={setTag} size="sm" draftTitle={title} />
          </div>
        </motion.div>

        <AnimatePresence>
          {inProgress.length > 0 && (
            <motion.div className="qa-sec" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <p className="qa-lbl">In progress — tap one to mark it done</p>
              <div className="qa-chips">
                <AnimatePresence>
                  {inProgress.map((t) => (
                    <motion.button
                      key={t._id}
                      type="button"
                      className="qa-chip"
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.2 } }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => markDone(t)}
                    >
                      <Icon name="check-circle-outline-rounded" />
                      <span>{t.title}</span>
                    </motion.button>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="qa-opts">
          <div className="qa-opt row-divider">
            <Icon name="library-add-outline-rounded" />
            <span>
              Keep open for the next one
              {posted > 0 && <small> · {posted} posted</small>}
            </span>
            <Toggle
              on={keep}
              label="Keep open for the next one"
              onChange={(v) => {
                setKeep(v);
                localStorage.setItem(KEEP_KEY, v ? '1' : '0');
              }}
            />
          </div>
          <div className="qa-opt qa-vis">
            {teammates.length > 0 && (
              <span className="av-stack">
                {teammates.slice(0, 3).map((m) => (
                  <Avatar key={m._id} name={m.name} seed={m._id} size="xs" ring="white" />
                ))}
              </span>
            )}
            <span>
              {teammates.length
                ? `Visible to your ${teammates.length} teammate${teammates.length === 1 ? '' : 's'}`
                : `Visible to everyone in ${active?.name ?? 'your workspace'}`}
            </span>
          </div>
        </div>
      </div>

      <div className="qa-foot">
        <Button icon="arrow-upward-rounded" loading={saving} disabled={saving} onClick={post}>
          Post update
        </Button>
      </div>
    </motion.div>
  );
}
