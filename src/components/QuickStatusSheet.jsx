import { CheckCircle2, Circle, Clock, Lock, Pencil, Trash2, X } from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'Pending', icon: Circle, color: 'text-[#7D6FB3]', activeBg: 'border-[#7D6FB3] bg-[#EFEBF8]' },
  { value: 'In Progress', icon: Clock, color: 'text-[#4483C9]', activeBg: 'border-[#4483C9] bg-[#E7F0FB]' },
  { value: 'Done', icon: CheckCircle2, color: 'text-[#3DA36E]', activeBg: 'border-[#3DA36E] bg-[#E6F4EC]' },
];

export default function QuickStatusSheet({ task, onClose, onSelectStatus, onEdit, onDelete }) {
  if (!task) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2D231E]/40 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-t-[28px] border border-[#EAE2DC] bg-[#FAF6F2] p-5 shadow-xl sm:rounded-[28px]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#DFCFC6] sm:hidden" />

        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#2D231E]">{task.title}</h3>
            <p className="mt-0.5 text-xs text-[#7A6E68]">
              {task.priority} · Set status — one tap, saves instantly
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#7A6E68] hover:text-[#2D231E]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {STATUS_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = task.status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onSelectStatus(task._id, opt.value);
                  onClose();
                }}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-xs font-semibold transition ${
                  active
                    ? `${opt.activeBg} text-[#2D231E]`
                    : 'border-[#EAE2DC] bg-white text-[#7A6E68] hover:text-[#2D231E]'
                }`}
              >
                <Icon className={`h-5 w-5 ${opt.color}`} />
                <span>{opt.value}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 divide-y divide-[#EAE2DC] overflow-hidden rounded-2xl border border-[#EAE2DC] bg-white">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(task);
            }}
            className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-sm font-medium text-[#2D231E] hover:bg-[#FAF6F2]"
          >
            <Pencil className="h-4 w-4 text-[#7A6E68]" />
            <span>Edit details</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete(task._id);
            }}
            className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-sm font-medium text-[#B53D3D] hover:bg-[#FBEAEA]"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete task</span>
          </button>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1 text-[11px] text-[#A49892]">
          <Lock className="h-3 w-3" />
          <span>Only you can edit or delete your tasks</span>
        </p>
      </div>
    </div>
  );
}

