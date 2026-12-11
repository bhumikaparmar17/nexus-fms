import { useState } from 'react';
import { History, ImageOff } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/mediaResolver';

const EVENT_BADGES = {
  CREATED: { icon: '🆕', label: 'Created', cls: 'bg-slate-100 text-slate-800 border-slate-200' },
  STAGE_CHANGE: { icon: '🔀', label: 'Stage Change', cls: 'bg-sky-50 text-sky-900 border-sky-200' },
  BOOKING: { icon: '🗓️', label: 'Resident Booked', cls: 'bg-indigo-50 text-indigo-900 border-indigo-200' },
  DISPATCH: { icon: '📅', label: 'Dispatched', cls: 'bg-blue-50 text-blue-900 border-blue-200' },
  RESCHEDULE: { icon: '🔄', label: 'Rescheduled', cls: 'bg-amber-50 text-amber-900 border-amber-200' },
  REASSIGNMENT: { icon: '👷', label: 'Reassigned', cls: 'bg-purple-50 text-purple-900 border-purple-200' },
  CANCELLATION: { icon: '⚠️', label: 'Rescheduled / Cancelled', cls: 'bg-rose-50 text-rose-900 border-rose-200' },
  COMPLETION_VISIT: { icon: '✅', label: 'Technician Visit & Report', cls: 'bg-emerald-50 text-emerald-900 border-emerald-200' },
  COMPLETION_EDIT: { icon: '✏️', label: 'Report Edited', cls: 'bg-amber-50 text-amber-900 border-amber-200' },
  PHOTO_UPLOAD: { icon: '📷', label: 'Photos Uploaded', cls: 'bg-teal-50 text-teal-900 border-teal-200' },
  CUSTOMER_EVIDENCE: { icon: '🏠', label: 'Resident / Intake Photos', cls: 'bg-indigo-50 text-indigo-900 border-indigo-200' },
};

/**
 * Shared full-lifecycle history timeline showing every stage change, reschedule,
 * technician visit report, and associated photos chronologically.
 */
export default function JobHistoryTimeline({ timeline = [], title = 'Stage, Reschedule & Visit History (with Photos)' }) {
  const [failedImages, setFailedImages] = useState({});
  if (!Array.isArray(timeline) || timeline.length === 0) return null;

  return (
    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 shadow-2xs">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
          <History size={14} className="text-blue-700" /> {title}
        </h4>
        <span className="text-[10px] font-bold text-slate-500">
          {timeline.length} Event{timeline.length === 1 ? '' : 's'} Logged
        </span>
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {timeline.map((item, idx) => {
          const badge = EVENT_BADGES[item.eventType] || {
            icon: '⚡',
            label: item.eventType || 'Update',
            cls: 'bg-white text-slate-800 border-slate-200',
          };
          return (
            <div
              key={item.id || `tl-${idx}`}
              className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 space-y-1.5 shadow-2xs"
            >
              <div className="flex items-center justify-between flex-wrap gap-1.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm shrink-0">{badge.icon}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${badge.cls}`}>
                    {badge.label}
                  </span>
                  <span className="font-bold text-[11px] text-slate-900">{item.title}</span>
                </div>
                {item.timestamp && (
                  <span className="text-[10px] text-slate-500 font-medium">
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                )}
              </div>

              {(item.previousDate || item.newDate) && (
                <p className="text-[10px] text-slate-600 font-medium">
                  {item.previousDate && `From: ${item.previousDate}${item.previousTime ? ` (${item.previousTime})` : ''} `}
                  {item.newDate && `➔ To: ${item.newDate}${item.newTime ? ` (${item.newTime})` : ''}`}
                </p>
              )}

              {item.reason && (
                <p className="text-[11px] text-slate-700 italic font-medium">
                  Reason: &ldquo;{item.reason}&rdquo;
                </p>
              )}

              {item.notes && (
                <p className="text-[11px] text-slate-600">{item.notes}</p>
              )}

              {item.reportSummary && (
                <div className="p-2 rounded-lg bg-emerald-50/60 border border-emerald-200 text-[11px] text-slate-800 whitespace-pre-wrap">
                  <span className="font-bold text-emerald-950 block text-[10px] mb-0.5">Work Report:</span>
                  {item.reportSummary}
                </div>
              )}

              {Array.isArray(item.photos) && item.photos.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 pt-1">
                  {item.photos.map((photo, pIdx) => {
                    const imgUrl = resolveMediaUrl(photo.filePath || photo.file_path || '');
                    const label = photo.fileName || photo.file_name || `Photo ${pIdx + 1}`;
                    const photoKey = `${item.id || idx}-${photo.id || pIdx}`;
                    const isFailed = Boolean(failedImages[photoKey]);
                    return (
                      <a
                        key={`tlp-${photo.id || pIdx}`}
                        href={imgUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100 aspect-square block hover:shadow-md transition-all"
                        title={isFailed ? `Unavailable image: ${label}` : `${photo.mediaType || 'PHOTO'}: ${label}`}
                      >
                        {(photo.mediaType === 'VIDEO' || photo.media_type === 'VIDEO') ? (
                          <video src={imgUrl} className="w-full h-full object-cover" />
                        ) : isFailed ? (
                          <div className="w-full h-full flex flex-col items-center justify-center p-1 text-center bg-slate-100 text-slate-500">
                            <ImageOff size={14} className="text-rose-400 mb-0.5" />
                            <span className="text-[8px] font-bold leading-tight">Photo unavailable</span>
                          </div>
                        ) : (
                          <img
                            src={imgUrl}
                            alt={label}
                            loading="lazy"
                            className="w-full h-full object-cover"
                            onError={() => setFailedImages(prev => ({ ...prev, [photoKey]: true }))}
                          />
                        )}
                        {photo.mediaType && !isFailed && (
                          <span className="absolute top-0.5 left-0.5 px-1 py-0.2 bg-black/60 text-white text-[8px] font-bold rounded">
                            {photo.mediaType}
                          </span>
                        )}
                      </a>
                    );
                  })}
                </div>
              )}

              <p className="text-[9px] text-slate-400">
                By: {item.actorName || 'Admin'} ({item.actorRole || 'STAFF'}){item.stage ? ` • Stage: ${item.stage}` : ''}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
