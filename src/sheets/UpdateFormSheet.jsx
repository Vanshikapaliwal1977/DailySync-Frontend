import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Sheet, { SheetHeader } from '../components/Sheet';
import { Button, ChoicePill, Icon, IconButton } from '../components/ui';
import TagSelect from '../components/TagMenu';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../services/api';
import {
  addDays,
  defaultDue,
  DUE_PRESETS,
  dueAsLocal,
  dueToApi,
  formatDay,
  fromInputDate,
  isSameDay,
  relativeDays,
  startOfDay,
  toInputDate,
} from '../lib/dates';
import { STATUS_API, STATUS_LABEL, STATUSES, statusKey, tagColorKey } from '../lib/tasks';
import { haptic } from '../lib/haptics';

/**
 * "19 Add Details": the full add form. Also edits an existing update
 * (pass `task`). `draft` pre-fills from the quick composer.
 */
export default function UpdateFormSheet({ open, onClose, task, draft = {}, onSaved }) {
  const { active, createTask, updateTask } = useData();
  const toast = useToast();
  const editing = Boolean(task);
  const titleRef = useRef(null);

  const [title, setTitle] = useState(task?.title ?? draft.title ?? '');
  const [note, setNote] = useState(task?.description ?? draft.description ?? '');
  const [status, setStatus] = useState(task ? statusKey(task) : draft.status || 'pending');
  const [priority, setPriority] = useState(task?.priority ?? draft.priority ?? 'Medium');
  const [due, setDue] = useState(() =>
    task?.dueDate ? dueAsLocal(task.dueDate) : draft.dueDate ? startOfDay(draft.dueDate) : defaultDue()
  );
  const [tag, setTag] = useState(() => {
    const t = task?.tag?.name ? task.tag : draft.tag;
    return t?.name ? { name: t.name, color: tagColorKey(t.color) } : null;
  });
  const [saving, setSaving] = useState(false);
  const [shake, setShake] = useState(0);

  useEffect(() => {
    if (open && !editing && !title) setTimeout(() => titleRef.current?.focus(), 350);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const today = startOfDay();
  const presetKey = DUE_PRESETS.find((p) => isSameDay(addDays(today, p.days), due))?.key;

  const submit = async () => {
    const clean = title.trim();
    if (!clean) {
      setShake((n) => n + 1);
      haptic.warn();
      titleRef.current?.focus();
      return;
    }
    setSaving(true);
    const payload = {
      title: clean,
      description: note.trim(),
      status: STATUS_API[status],
      priority,
      dueDate: dueToApi(due),
      tag: tag ? { name: tag.name, color: tag.color } : null,
    };
    try {
      if (editing) {
        await updateTask(task._id, payload);
        toast.show('Changes saved');
      } else {
        await createTask(payload);
        haptic.success();
        toast.show('Update posted');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast.show({ tone: 'error', message: errorMessage(err, 'Could not save update') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} label={editing ? 'Edit update' : 'Add update'} fullHeight className="form-sheet">
      <form
        className="form-stack"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <SheetHeader
          title={editing ? 'Edit update' : 'Add update'}
          subtitle={`${formatDay(new Date())} · ${active?.name ?? ''}`}
          action={<IconButton icon="close-rounded" label="Close" onClick={onClose} />}
        />

        <div className="fgroup">
          <label className="lbl" htmlFor="uf-title">
            What are you working on?
          </label>
          <motion.input
            key={shake}
            id="uf-title"
            ref={titleRef}
            className="input input-strong"
            value={title}
            maxLength={200}
            placeholder="e.g. Billing settings audit"
            onChange={(e) => setTitle(e.target.value)}
            animate={shake ? { x: [0, -8, 8, -6, 6, 0] } : undefined}
            transition={{ duration: 0.4 }}
          />
        </div>

        <div className="fgroup">
          <label className="lbl" htmlFor="uf-note">
            Note <small>Optional</small>
          </label>
          <input
            id="uf-note"
            className="input input-note"
            value={note}
            maxLength={1000}
            placeholder="Add a note"
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div className="fgroup">
          <span className="lbl">Status</span>
          <div className="pill-row">
            {STATUSES.map((k) => (
              <ChoicePill key={k} kind={k} label={STATUS_LABEL[k]} selected={status === k} onClick={() => setStatus(k)} />
            ))}
          </div>
        </div>

        <div className="fgroup">
          <span className="lbl">
            Priority <small>Default: Medium</small>
          </span>
          <div className="pill-row">
            {['Low', 'Medium', 'High'].map((p) => (
              <ChoicePill
                key={p}
                kind={p.toLowerCase()}
                label={p}
                selected={priority === p}
                onClick={() => setPriority(p)}
              />
            ))}
          </div>
        </div>

        <div className="tag-row">
          <Icon name="sell-outline-rounded" style={{ color: 'var(--color-ink-70)', width: 18, height: 18 }} />
          <b>Tag</b>
          <span className="only-you">
            <Icon name="lock-outline-rounded" />
            Only you
          </span>
          <span style={{ flex: 1 }} />
          <TagSelect
            value={tag}
            onChange={setTag}
            size="md"
            draftTitle={title.trim() || 'Your update'}
            draftMeta={`${priority} · Due ${formatDay(due).split(', ')[1]}`}
          />
        </div>

        <div className="fgroup">
          <span className="lbl">
            Due date <small>Default: 2 days from now</small>
          </span>
          <label className="due-row tap">
            <span className="due-ic">
              <Icon name="calendar-today-outline-rounded" />
            </span>
            <b>{formatDay(due)}</b>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={relativeDays(due)}
                className="due-rel"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
              >
                {relativeDays(due)}
              </motion.span>
            </AnimatePresence>
            <span style={{ flex: 1 }} />
            <Icon name="chevron-right-rounded" style={{ color: 'var(--color-ink-70)', width: 18, height: 18 }} />
            <input
              type="date"
              className="dc-native"
              aria-label="Pick due date"
              value={toInputDate(due)}
              onChange={(e) => e.target.value && setDue(fromInputDate(e.target.value))}
            />
          </label>
          <div className="pill-row hscroll" style={{ gap: 8 }}>
            {DUE_PRESETS.map((p) => (
              <ChoicePill
                key={p.key}
                kind="date"
                label={p.label}
                selected={presetKey === p.key}
                onClick={() => setDue(addDays(today, p.days))}
              />
            ))}
          </div>
        </div>

        <span style={{ flex: 1, minHeight: 8 }} />
        <Button type="submit" loading={saving} disabled={saving} onClick={() => {}}>
          {editing ? 'Save changes' : 'Post update'}
        </Button>
      </form>
    </Sheet>
  );
}
