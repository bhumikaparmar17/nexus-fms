import { Plus, X, CheckSquare, Square } from 'lucide-react';

export function initTaskBoxesFromJob(job) {
  if (job?.jobTasks && Array.isArray(job.jobTasks) && job.jobTasks.length > 0) {
    return job.jobTasks.map((t, idx) => ({
      id: t.id || `task_${idx + 1}`,
      text: t.text || '',
      completed: Boolean(t.completed),
      completedAt: t.completedAt || null,
      completedBy: t.completedBy || null,
    }));
  }
  const desc = (job?.description || '').trim();
  if (desc) {
    const lines = desc.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length > 0) {
      return lines.map((line, idx) => ({
        id: `task_${idx + 1}`,
        text: line,
        completed: false,
        completedAt: null,
        completedBy: null,
      }));
    }
  }
  return [{ id: `task_${Date.now()}_1`, text: '', completed: false }];
}

export function normalizeTaskBoxesForSubmit(tasks) {
  return (Array.isArray(tasks) ? tasks : [])
    .map((t, idx) => ({
      id: t.id || `task_${idx + 1}`,
      text: String(t.text || '').trim(),
      completed: Boolean(t.completed),
      completedAt: t.completed ? (t.completedAt || null) : null,
      completedBy: t.completed ? (t.completedBy || null) : null,
    }))
    .filter((t) => t.text.length > 0);
}

export function tasksToDescriptionText(tasks) {
  return normalizeTaskBoxesForSubmit(tasks)
    .map((t) => t.text)
    .join('\n');
}

export default function JobTasksEditor({
  tasks = [],
  onChange,
  label = 'Job Description (Individual Task Boxes) *',
  placeholder = 'Write a specific job/task...',
}) {
  const safeTasks = tasks.length > 0 ? tasks : [{ id: `task_${Date.now()}_1`, text: '', completed: false }];

  const handleTextChange = (idx, value) => {
    const updated = safeTasks.map((item, i) => (i === idx ? { ...item, text: value } : item));
    onChange(updated);
  };

  const handleAddBox = () => {
    onChange([
      ...safeTasks,
      { id: `task_${Date.now()}_${safeTasks.length + 1}`, text: '', completed: false },
    ]);
  };

  const handleRemoveBox = (idx) => {
    if (safeTasks.length <= 1) {
      onChange([{ ...safeTasks[0], text: '', completed: false }]);
      return;
    }
    onChange(safeTasks.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold text-slate-800">{label}</label>
        <button
          type="button"
          onClick={handleAddBox}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-extrabold transition-colors cursor-pointer"
        >
          <Plus size={12} /> Add Job Box
        </button>
      </div>

      <div className="space-y-2">
        {safeTasks.map((task, idx) => (
          <div key={task.id || idx} className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0 border ${
                task.completed
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
              title={task.completed ? 'Completed by contractor' : `Box ${idx + 1}`}
            >
              {task.completed ? <CheckSquare size={12} /> : idx + 1}
            </span>
            <input
              type="text"
              value={task.text}
              onChange={(e) => handleTextChange(idx, e.target.value)}
              placeholder={`Job ${idx + 1}: ${placeholder}`}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white font-medium"
            />
            {safeTasks.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveBox(idx)}
                className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer shrink-0"
                title="Remove box"
              >
                <X size={13} />
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="text-[10px] text-slate-500 font-medium">
        Each box becomes a tickable item for the contractor on site.
      </p>
    </div>
  );
}
