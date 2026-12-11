import { MessageSquare, Clock, User } from 'lucide-react';

function formatNoteTimestamp(iso) {
  if (!iso) return 'Earlier note';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRoleLabel(role) {
  if (!role) return '';
  if (role === 'OFFICE_ADMIN' || role === 'SUPER_ADMIN') return 'Admin';
  if (role === 'OFFICE_TEAM') return 'Office Team';
  if (role === 'MAINTENANCE_STAFF') return 'Technician';
  return role;
}

export default function StaffNotesHistoryList({ notes = [], fallbackText = '' }) {
  const list = Array.isArray(notes) && notes.length > 0
    ? notes
    : fallbackText && String(fallbackText).trim()
      ? [{ id: 'legacy', text: String(fallbackText).trim(), authorName: 'Previous Note', authorRole: null, createdAt: null, legacy: true }]
      : [];

  if (list.length === 0) {
    return (
      <p className="text-[11px] text-slate-400 italic">
        No staff notes yet. Add a note below — previous notes are always preserved with author &amp; timestamp.
      </p>
    );
  }

  return (
    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
      {list.map((note, idx) => {
        const roleLabel = formatRoleLabel(note.authorRole);
        return (
          <div
            key={note.id || idx}
            className="bg-white border border-slate-200/90 rounded-lg p-2.5 text-xs shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
              <span className="inline-flex items-center gap-1 font-bold text-slate-800 text-[11px]">
                <User size={11} className="text-slate-400" />
                {note.authorName || 'Staff'}
                {roleLabel && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[9px] uppercase tracking-wider">
                    {roleLabel}
                  </span>
                )}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
                <Clock size={10} />
                {formatNoteTimestamp(note.createdAt)}
              </span>
            </div>
            <p className="text-slate-700 whitespace-pre-wrap leading-snug font-medium">
              {note.text}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function StaffNotesHeader({ count = 0 }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
      <MessageSquare size={12} className="text-sky-600" />
      <span>Staff Notes History ({count})</span>
    </span>
  );
}
