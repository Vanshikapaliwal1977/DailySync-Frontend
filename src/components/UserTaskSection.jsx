import { Calendar, ChevronDown, Pencil, Trash2 } from 'lucide-react';

const STATUS_PILL = {
  Pending: 'bg-[#EFEBF8] text-[#5B4D8A]',
  'In Progress': 'bg-[#E7F0FB] text-[#2F649F]',
  Done: 'bg-[#E6F4EC] text-[#2D7A53]',
};

const STATUS_DOT = {
  Pending: 'bg-[#7D6FB3]',
  'In Progress': 'bg-[#4483C9]',
  Done: 'bg-[#3DA36E]',
};

const PRIORITY_BADGE = {
  High: 'text-[#B53D3D] font-semibold',
  Medium: 'text-[#7A6E68] font-medium',
  Low: 'text-[#A49892] font-medium',
};

const formatDueDate = (value) => {
  if (!value) return 'No due date';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'No due date';
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
};

export const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';

export default function UserTaskSection({
  member,
  isCurrentUser,
  tasks,
  onEditTask,
  onDeleteTask,
  onOpenQuickStatus,
}) {
  return (
    <section className="rounded-[24px] border border-[#EAE2DC] bg-white p-4 shadow-[0_2px_12px_rgba(45,35,30,0.03)] sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
              isCurrentUser
                ? 'bg-[#2D231E] text-white'
                : 'bg-[#F3E6DF] text-[#2D231E]'
            }`}
          >
            {getInitials(member.name)}
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#2D231E]">
              {member.name}
              {isCurrentUser && (
                <span className="ml-1.5 rounded-full bg-[#F3E6DF] px-2 py-0.5 text-[10px] font-semibold text-[#A84D2E]">
                  You
                </span>
              )}
            </h2>
            <p className="text-[11px] text-[#7A6E68]">
              {tasks.length} task{tasks.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="rounded-2xl bg-[#FAF6F2] px-4 py-4 text-center text-xs text-[#7A6E68]">
          {isCurrentUser
            ? 'You have no tasks yet. Tap + Add Task to create one.'
            : `No tasks posted by ${member.name} yet.`}
        </div>
      ) : (
        <ul className="space-y-2.5">
          {tasks.map((task) => {
            const isDone = task.status === 'Done';
            return (
              <li
                key={task._id}
                className="rounded-2xl border border-[#F0E9E4] bg-[#FAF6F2]/70 p-3.5 transition hover:border-[#DFCFC6]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p
                        className={`text-sm font-semibold ${
                          isDone ? 'text-[#A49892] line-through' : 'text-[#2D231E]'
                        }`}
                      >
                        {task.title}
                      </p>

                      {isCurrentUser ? (
                        <button
                          type="button"
                          onClick={() => onOpenQuickStatus(task)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition hover:opacity-85 ${
                            STATUS_PILL[task.status] || STATUS_PILL.Pending
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              STATUS_DOT[task.status] || STATUS_DOT.Pending
                            }`}
                          />
                          <span>{task.status}</span>
                          <ChevronDown className="h-3 w-3 opacity-70" />
                        </button>
                      ) : (
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            STATUS_PILL[task.status] || STATUS_PILL.Pending
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              STATUS_DOT[task.status] || STATUS_DOT.Pending
                            }`}
                          />
                          <span>{task.status}</span>
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="mt-1 text-xs whitespace-pre-line text-[#7A6E68]">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {task.tag?.name && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#2D231E] ring-1 ring-[#EAE2DC]">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: task.tag.color || '#5B6B7C' }}
                            />
                            <span>{task.tag.name}</span>
                          </span>
                        )}

                        <span className={`text-[11px] ${PRIORITY_BADGE[task.priority] || PRIORITY_BADGE.Medium}`}>
                          {task.priority}
                        </span>

                        <span className="text-[#D4C8C0]">·</span>

                        <span className="inline-flex items-center gap-1 text-[11px] text-[#7A6E68]">
                          <Calendar className="h-3 w-3 text-[#C86A4A]" />
                          <span>Due {formatDueDate(task.dueDate)}</span>
                        </span>
                      </div>

                      {isCurrentUser && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="rounded-lg p-1.5 text-[#7A6E68] transition hover:bg-white hover:text-[#2D231E]"
                            aria-label="Edit task"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task._id)}
                            className="rounded-lg p-1.5 text-[#7A6E68] transition hover:bg-[#FBEAEA] hover:text-[#B53D3D]"
                            aria-label="Delete task"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
