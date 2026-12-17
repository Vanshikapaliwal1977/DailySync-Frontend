import { useEffect, useState } from 'react';
import { Calendar, Loader2, Tag, X } from 'lucide-react';

const PRIORITIES = ['Low', 'Medium', 'High'];
const STATUSES = ['Pending', 'In Progress', 'Done'];

const PRESET_TAGS = [
  { name: 'Acme', color: '#C25970' },
  { name: 'Design system', color: '#398A88' },
  { name: 'Bugs', color: '#B4832C' },
  { name: 'Learning', color: '#7D5BA6' },
  { name: 'Billing', color: '#5B6B7C' },
];

const addDaysInput = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toDateInputValue = (value) => {
  if (!value) return addDaysInput(2);
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return addDaysInput(2);
  return parsed.toISOString().slice(0, 10);
};

export default function TaskFormModal({ isOpen, initialTask, onClose, onSubmit }) {
  const isEditing = Boolean(initialTask);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState(() => addDaysInput(2));
  const [status, setStatus] = useState('Pending');
  const [tag, setTag] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setPriority(initialTask.priority || 'Medium');
      setDueDate(toDateInputValue(initialTask.dueDate));
      setStatus(initialTask.status || 'Pending');
      setTag(initialTask.tag?.name ? initialTask.tag : null);
    } else {
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setDueDate(addDaysInput(2));
      setStatus('Pending');
      setTag(null);
    }
    setError('');
  }, [isOpen, initialTask]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Task title is required.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onSubmit({
        title: trimmedTitle,
        description: description.trim(),
        priority,
        dueDate,
        status,
        tag: tag || { name: '', color: '' },
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save task.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickDates = [
    { label: 'Today', value: addDaysInput(0) },
    { label: 'Tomorrow', value: addDaysInput(1) },
    { label: '+2 days', value: addDaysInput(2) },
    { label: 'Next week', value: addDaysInput(7) },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2D231E]/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[28px] border border-[#EAE2DC] bg-[#FAF6F2] p-5 shadow-xl sm:rounded-[28px] sm:p-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#DFCFC6] sm:hidden" />

        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 id="task-modal-title" className="text-lg font-bold text-[#2D231E]">
              {isEditing ? 'Edit task' : 'Add task'}
            </h2>
            <p className="text-xs text-[#7A6E68]">
              {new Date().toLocaleDateString(undefined, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#7A6E68] shadow-xs hover:text-[#2D231E]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-[#F2C6C6] bg-[#FBEAEA] px-3.5 py-2.5 text-sm text-[#B53D3D]"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="task-title"
              className="mb-1.5 block text-xs font-semibold text-[#2D231E]"
            >
              Task Title <span className="text-[#C86A4A]">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to get done?"
              className="w-full rounded-2xl border border-[#EAE2DC] bg-white px-4 py-3 text-sm font-medium text-[#2D231E] placeholder-[#A49892] focus:border-[#2D231E] focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="task-description"
                className="text-xs font-semibold text-[#2D231E]"
              >
                Description
              </label>
              <span className="text-[11px] text-[#A49892]">Optional</span>
            </div>
            <textarea
              id="task-description"
              rows={2}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context, links, or notes..."
              className="w-full rounded-2xl border border-[#EAE2DC] bg-white px-4 py-2.5 text-sm text-[#2D231E] placeholder-[#A49892] focus:border-[#2D231E] focus:outline-none"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#2D231E]">Status</span>
            <div className="grid grid-cols-3 gap-2">
              {STATUSES.map((option) => {
                const active = status === option;
                const dotColor =
                  option === 'Done'
                    ? 'bg-[#3DA36E]'
                    : option === 'In Progress'
                      ? 'bg-[#4483C9]'
                      : 'bg-[#7D6FB3]';
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setStatus(option)}
                    className={`flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-[#2D231E] bg-white text-[#2D231E] shadow-xs'
                        : 'border-[#EAE2DC] bg-white/70 text-[#7A6E68] hover:bg-white'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#2D231E]">Priority</span>
              <span className="text-[11px] text-[#A49892]">Default: Medium</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITIES.map((option) => {
                const active = priority === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setPriority(option)}
                    className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-[#2D231E] bg-[#2D231E] text-white'
                        : 'border-[#EAE2DC] bg-white text-[#7A6E68] hover:text-[#2D231E]'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D231E]">
                <Tag className="h-3.5 w-3.5 text-[#7A6E68]" />
                <span>Tag</span>
              </span>
              <span className="text-[11px] text-[#A49892]">Optional</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_TAGS.map((preset) => {
                const active = tag?.name === preset.name;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setTag(active ? null : preset)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-[#2D231E] bg-white text-[#2D231E] shadow-xs'
                        : 'border-[#EAE2DC] bg-white/80 text-[#7A6E68] hover:bg-white'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: preset.color }}
                    />
                    <span>{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="task-due-date"
                className="text-xs font-semibold text-[#2D231E]"
              >
                Due date
              </label>
              <span className="text-[11px] text-[#A49892]">Default: 2 days from now</span>
            </div>
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C86A4A]" />
              <input
                id="task-due-date"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-2xl border border-[#EAE2DC] bg-white py-2.5 pr-4 pl-10 text-sm font-medium text-[#2D231E] focus:border-[#2D231E] focus:outline-none"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickDates.map((item) => {
                const active = dueDate === item.value;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setDueDate(item.value)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#DF8A64] bg-[#F6E3DA] text-[#A84D2E]'
                        : 'border-[#EAE2DC] bg-white text-[#7A6E68] hover:text-[#2D231E]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#2D231E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3A2D27] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create task'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
