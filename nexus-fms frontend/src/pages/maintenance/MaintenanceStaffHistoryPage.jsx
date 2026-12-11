import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2, Search, Calendar, MapPin, User, FileText,
  Pencil, X, Loader2, Upload, Plus, Trash2, Camera, AlertCircle
} from 'lucide-react';
import { staffPortalService } from '../../services/staffPortalService';
import { jobService } from '../../services/jobService';
import { useAuth } from '../../hooks/useAuth';
import { staggerContainer, staggerItem } from '../../utils/motionVariants';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import JobHistoryTimeline from '../../components/maintenance/JobHistoryTimeline';
import { resolveMediaUrl as getMediaUrl } from '../../utils/mediaResolver';

export default function MaintenanceStaffHistoryPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Edit modal state
  const [editJob, setEditJob] = useState(null);
  const [editReport, setEditReport] = useState('');
  const [editTargetCompletionId, setEditTargetCompletionId] = useState(null);
  const [editJobTimeline, setEditJobTimeline] = useState([]);
  const [failedPhotos, setFailedPhotos] = useState({});
  const [editMaterials, setEditMaterials] = useState([]);
  const [editBeforePhotos, setEditBeforePhotos] = useState([]);
  const [editAfterPhotos, setEditAfterPhotos] = useState([]);
  const [editReceipts, setEditReceipts] = useState([]);
  const [existingPhotos, setExistingPhotos] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Hidden input refs
  const editBeforeCameraRef = useRef(null);
  const editBeforeFileRef = useRef(null);
  const editAfterCameraRef = useRef(null);
  const editAfterFileRef = useRef(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await staffPortalService.getMyJobs();
      const list = Array.isArray(res) ? res : res?.data || [];
      // Only completed or invoiced jobs
      const completed = list.filter(
        j => ['Completed Jobs', 'Invoiced', 'Invoice'].includes(j.section)
      );
      setJobs(completed);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = jobs.filter(j =>
    (j.title || '').toLowerCase().includes(search.toLowerCase()) ||
    (j.tenantName || '').toLowerCase().includes(search.toLowerCase()) ||
    (j.address || '').toLowerCase().includes(search.toLowerCase())
  );

  const [inventoryItems, setInventoryItems] = useState([]);

  const openEdit = async (job) => {
    setEditJob(job);
    setEditReport('');
    setEditTargetCompletionId(null);
    setEditJobTimeline([]);
    setEditMaterials([]);
    setEditBeforePhotos([]);
    setEditAfterPhotos([]);
    setEditReceipts([]);
    setExistingPhotos([]);

    // Pre-populate with existing completion evidence + full visit/reschedule timeline
    try {
      const [evidenceRes, invRes, histRes] = await Promise.all([
        staffPortalService.getCompletionEvidence(job.id).catch(() => null),
        staffPortalService.getInventoryItems().catch(() => null),
        jobService.getJobHistory(job.id).catch(() => null),
      ]);

      const timeline = histRes?.timeline || histRes?.data?.timeline || [];
      setEditJobTimeline(timeline);

      if (evidenceRes?.data) {
        const ev = evidenceRes.data;
        const allReports = Array.isArray(ev.reports) ? ev.reports : (ev.report ? [ev.report] : []);
        // Pick THIS technician's own report when editing so another technician's report is never overwritten
        const myName = (user?.name || '').toLowerCase().trim();
        const ownReport = myName
          ? allReports.find(r => (r.staffName || '').toLowerCase().trim() === myName)
          : null;
        const targetRep = ownReport || ev.report || allReports[0] || null;
        if (targetRep?.completionId || targetRep?.id) {
          setEditTargetCompletionId(targetRep.completionId || targetRep.id);
        }
        if (targetRep?.workReportSummary) {
          setEditReport(targetRep.workReportSummary);
        }
        if (Array.isArray(ev.photos)) {
          setExistingPhotos(ev.photos);
        }
        if (Array.isArray(ev.materials)) {
          setEditMaterials(ev.materials.map(m => ({
            id: m.id,
            inventory_item_id: m.inventoryItemId,
            material_name: m.materialName,
            quantity: m.quantity,
            unit_cost: m.unitCost || 0,
          })));
        }
      }

      const invList = Array.isArray(invRes) ? invRes : invRes?.data || [];
      setInventoryItems(invList);
    } catch (err) {
      console.warn('Could not load existing evidence:', err);
    }
  };

  const handleDeleteMedia = async (mediaId) => {
    if (!window.confirm('Are you sure you want to delete this photo/receipt?')) return;
    try {
      await staffPortalService.deleteCompletionMedia(mediaId);
      setExistingPhotos(prev => prev.filter(p => p.id !== mediaId));
    } catch (err) {
      alert(`Delete Error: ${err.message}`);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editJob) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      if (editTargetCompletionId) formData.append('completionId', String(editTargetCompletionId));
      if (editReport.trim()) formData.append('completion_report', editReport.trim());
      if (editMaterials.length > 0) formData.append('materials', JSON.stringify(editMaterials));
      editBeforePhotos.forEach(f => formData.append('beforePhotos', f));
      editAfterPhotos.forEach(f => formData.append('afterPhotos', f));
      editReceipts.forEach(f => formData.append('receipts', f));

      await staffPortalService.updateCompletionEvidence(editJob.id, formData);
      alert('✓ Completion evidence updated successfully.');
      setEditJob(null);
      await loadData();
    } catch (err) {
      alert(`⚠️ Update Failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-[#00204a] tracking-tight flex items-center gap-2">
            <CheckCircle2 size={24} className="text-emerald-600" /> Completed Repairs &amp; Sign-off History
          </h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Your completed work orders — click Edit Evidence to update a report or add photos</p>
        </div>
        <span className="text-xs font-extrabold text-emerald-800 bg-emerald-50 px-3.5 py-1.5 rounded-xl border border-emerald-300 w-fit shadow-2xs">
          Total Completed: {jobs.length} Repairs
        </span>
      </div>

      {/* Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search job title, resident, or address..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white font-medium"
          />
        </div>
      </div>

      {/* History List */}
      {loading ? (
        <LoadingSpinner message="Loading completed jobs history..." />
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center space-y-2">
          <CheckCircle2 size={40} className="mx-auto text-slate-400" />
          <h3 className="text-base font-bold text-[#00204a]">No Completed History Found</h3>
          <p className="text-xs text-slate-500 font-medium">Completed jobs will appear here once marked finished.</p>
        </div>
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="space-y-4">
          {filtered.map(job => (
            <motion.div
              key={job.id}
              variants={staggerItem}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 hover:border-emerald-300 transition-all"
            >
              {/* Header row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-300">
                      COMPLETED
                    </span>
                    <span className="text-xs font-mono text-slate-400">#{job.jobNumber || job.id}</span>
                  </div>
                  <h3 className="text-base font-black text-[#00204a] mt-1">{job.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 w-fit">
                    <Calendar size={14} className="text-slate-400" /> {job.scheduledDate || job.createdAt || 'N/A'}
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(job)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
                  >
                    <Pencil size={13} /> Edit Evidence
                  </button>
                </div>
              </div>

              {/* Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50/80 p-3.5 rounded-xl border border-slate-100">
                <div className="space-y-1">
                  <p className="text-slate-500 font-semibold text-[11px]">Resident &amp; Contact:</p>
                  <p className="font-bold text-slate-900 flex items-center gap-1.5">
                    <User size={13} className="text-slate-400" /> {job.tenantName || '—'}
                  </p>
                  {job.contactPhone && <p className="text-slate-600 pl-5">{job.contactPhone}</p>}
                </div>
                <div className="space-y-1">
                  <p className="text-slate-500 font-semibold text-[11px]">Property Location:</p>
                  <p className="text-slate-700 font-medium flex items-center gap-1.5">
                    <MapPin size={13} className="text-slate-400" /> {job.address || '—'}
                  </p>
                </div>
              </div>

              {/* Description */}
              {job.description && (
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                    <FileText size={13} className="text-slate-400" /> Original Job Request / Description:
                  </p>
                  <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 leading-relaxed">{job.description}</p>
                </div>
              )}

              {/* All Historical Technician Visit Reports & Photos */}
              {Array.isArray(job.completionReports) && job.completionReports.length > 0 ? (
                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 size={13} className="text-emerald-700" />
                      Visit Reports ({job.completionReports.length})
                    </span>
                  </div>
                  <div className="space-y-2">
                    {job.completionReports.map((rep, rIdx) => (
                      <div key={`hist-rep-${rep.id || rIdx}`} className="bg-white p-2.5 rounded-lg border border-emerald-100 space-y-2">
                        <div className="flex items-center justify-between flex-wrap gap-1.5 text-[11px]">
                          <span className="font-extrabold text-slate-900">
                            👷 {job.completionReports.length > 1 ? `Visit #${job.completionReports.length - rIdx} — ` : ''}{rep.staffName || 'Technician'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold text-[10px]">
                              {rep.completionStatus || 'COMPLETED'}
                            </span>
                            {rep.completedAt && (
                              <span className="text-[10px] font-semibold text-slate-500">
                                {new Date(rep.completedAt).toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                        {rep.workReportSummary && (
                          <p className="text-xs text-slate-800 font-medium leading-relaxed bg-slate-50 p-2 rounded-lg border border-slate-100 whitespace-pre-wrap">
                            {rep.workReportSummary}
                          </p>
                        )}
                        {Array.isArray(rep.photos) && rep.photos.length > 0 && (
                          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 pt-1">
                            {rep.photos.map((photo, pIdx) => {
                              const imgUrl = getMediaUrl(photo.filePath || photo.file_path || '');
                              const pKey = `card-${job.id}-${rep.id || rIdx}-${photo.id || pIdx}`;
                              const isBroken = Boolean(failedPhotos[pKey]);
                              return (
                                <a
                                  key={pKey}
                                  href={imgUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100 aspect-square block hover:shadow-md transition-all"
                                  title={isBroken ? 'Legacy photo unavailable' : (photo.fileName || 'Visit Photo')}
                                >
                                  {isBroken ? (
                                    <div className="w-full h-full flex flex-col items-center justify-center p-1 text-center text-slate-500">
                                      <AlertCircle size={14} className="text-rose-400 mb-0.5" />
                                      <span className="text-[8px] font-bold">Unavailable</span>
                                    </div>
                                  ) : (
                                    <img
                                      src={imgUrl}
                                      alt={photo.fileName || 'Visit Photo'}
                                      loading="lazy"
                                      className="w-full h-full object-cover"
                                      onError={() => setFailedPhotos(prev => ({ ...prev, [pKey]: true }))}
                                    />
                                  )}
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (job.workReportSummary || job.completionReport?.workReportSummary) && (
                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 size={13} className="text-emerald-700" /> Work Completed by Technician:
                    </span>
                    {(job.completedAt || job.completionReport?.completedAt) && (
                      <span className="text-[10px] font-semibold text-emerald-800">
                        Signed off: {new Date(job.completedAt || job.completionReport.completedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-800 font-medium leading-relaxed bg-white p-2.5 rounded-lg border border-emerald-100 whitespace-pre-wrap">
                    {job.workReportSummary || job.completionReport?.workReportSummary}
                  </p>
                </div>
              )}

              {/* Reschedule Notice (if this job was previously rescheduled) */}
              {job.cancellationReason && (
                <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl text-[11px] text-amber-950 space-y-0.5">
                  <div className="flex items-center gap-1 font-bold text-amber-950">
                    <AlertCircle size={12} className="text-amber-700 shrink-0" />
                    <span>Previous Reschedule History ({job.cancellationType === 'TENANT_CANCELLED' ? 'Tenant' : 'Office'}):</span>
                  </div>
                  <p className="italic text-amber-950 text-xs">
                    &ldquo;{job.cancellationReason}&rdquo;
                  </p>
                  {job.previousAppointmentDate && (
                    <p className="text-[10px] text-amber-800">
                      Was scheduled for: {job.previousAppointmentDate} ({job.previousAppointmentTime || 'slot'})
                    </p>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* ── EDIT EVIDENCE MODAL ─────────────────────────────────────────────── */}
      {editJob && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full shadow-2xl flex flex-col max-h-[90vh] sm:max-h-[85vh] text-slate-800"
          >
            <div className="flex items-start justify-between border-b border-slate-100 p-5 shrink-0">
              <div>
                <h3 className="text-lg font-black text-[#00204a] flex items-center gap-2">
                  <Pencil size={18} className="text-amber-500" /> Edit Completion Evidence
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">
                  Job #{editJob.jobNumber || editJob.id} — {editJob.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditJob(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 overflow-y-auto space-y-5 flex-1">
                {editJobTimeline.length > 0 && (
                  <JobHistoryTimeline timeline={editJobTimeline} title="Full Visit, Reschedule & Photo History" />
                )}

                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 font-semibold">
                  ⚠ Editing materials will adjust warehouse inventory (delta reconciliation). Only add/remove what changed.
                </p>

                {/* Work Report */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                    <FileText size={14} className="text-sky-600" /> Updated Work Report (leave blank to keep existing)
                  </label>
                  <textarea
                    rows={3}
                    value={editReport}
                    onChange={e => setEditReport(e.target.value)}
                    placeholder="Enter updated technician notes..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a]"
                  />
                </div>

                {/* Photos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-800">Before Photos</label>
                      {editBeforePhotos.length > 0 && (
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded-full">
                          {editBeforePhotos.length} new
                        </span>
                      )}
                    </div>
                    {/* Existing Before Photos List */}
                    {existingPhotos.filter(p => p.mediaType === 'BEFORE').length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2">
                        {existingPhotos.filter(p => p.mediaType === 'BEFORE').map(photo => (
                          <div key={photo.id} className="relative w-14 h-14 border rounded-lg overflow-hidden group">
                            <img src={getMediaUrl(photo.filePath)} alt="Before" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => handleDeleteMedia(photo.id)}
                              className="absolute top-0.5 right-0.5 bg-red-600 text-white p-0.5 rounded-full hover:bg-red-700 cursor-pointer"
                              title="Delete existing photo"
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <input
                      ref={editBeforeCameraRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={e => {
                        if (e.target.files?.length) {
                          setEditBeforePhotos(prev => [...prev, ...Array.from(e.target.files)]);
                          e.target.value = '';
                        }
                      }}
                    />
                    <input
                      ref={editBeforeFileRef}
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        if (e.target.files?.length) {
                          setEditBeforePhotos(prev => [...prev, ...Array.from(e.target.files)]);
                          e.target.value = '';
                        }
                      }}
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => editBeforeCameraRef.current?.click()}
                        className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                      >
                        <Camera size={13} className="text-sky-600" />
                        Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => editBeforeFileRef.current?.click()}
                        className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                      >
                        <Upload size={13} className="text-slate-500" />
                        Files
                      </button>
                    </div>

                    {/* New Upload Previews */}
                    {editBeforePhotos.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {editBeforePhotos.map((file, idx) => (
                          <div key={idx} className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-300 bg-slate-100 shrink-0 group">
                            <img src={URL.createObjectURL(file)} alt={`New Before ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setEditBeforePhotos(prev => prev.filter((_, i) => i !== idx))}
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] shadow-xs hover:bg-red-700 cursor-pointer"
                            >
                              <X size={9} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-800">After Photos</label>
                      {editAfterPhotos.length > 0 && (
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                          {editAfterPhotos.length} new
                        </span>
                      )}
                    </div>
                    {/* Existing After Photos List */}
                    {existingPhotos.filter(p => p.mediaType === 'AFTER').length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2">
                        {existingPhotos.filter(p => p.mediaType === 'AFTER').map(photo => (
                          <div key={photo.id} className="relative w-14 h-14 border rounded-lg overflow-hidden group">
                            <img src={getMediaUrl(photo.filePath)} alt="After" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => handleDeleteMedia(photo.id)}
                              className="absolute top-0.5 right-0.5 bg-red-600 text-white p-0.5 rounded-full hover:bg-red-700 cursor-pointer"
                              title="Delete existing photo"
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <input
                      ref={editAfterCameraRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={e => {
                        if (e.target.files?.length) {
                          setEditAfterPhotos(prev => [...prev, ...Array.from(e.target.files)]);
                          e.target.value = '';
                        }
                      }}
                    />
                    <input
                      ref={editAfterFileRef}
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        if (e.target.files?.length) {
                          setEditAfterPhotos(prev => [...prev, ...Array.from(e.target.files)]);
                          e.target.value = '';
                        }
                      }}
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => editAfterCameraRef.current?.click()}
                        className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                      >
                        <Camera size={13} className="text-emerald-600" />
                        Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => editAfterFileRef.current?.click()}
                        className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                      >
                        <Upload size={13} className="text-slate-500" />
                        Files
                      </button>
                    </div>

                    {/* New Upload Previews */}
                    {editAfterPhotos.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {editAfterPhotos.map((file, idx) => (
                          <div key={idx} className="relative w-12 h-12 rounded-lg overflow-hidden border border-emerald-400 bg-slate-100 shrink-0 group">
                            <img src={URL.createObjectURL(file)} alt={`New After ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setEditAfterPhotos(prev => prev.filter((_, i) => i !== idx))}
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] shadow-xs hover:bg-red-700 cursor-pointer"
                            >
                              <X size={9} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Materials */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800">Updated Materials List (replaces existing)</label>
                    <button
                      type="button"
                      onClick={() => setEditMaterials([...editMaterials, { material_name: '', quantity: 1, unit_cost: 0 }])}
                      className="flex items-center gap-1 text-[10px] bg-amber-100 text-amber-800 px-2.5 py-1 rounded-lg hover:bg-amber-200 cursor-pointer transition-colors"
                    >
                      <Plus size={12} /> Add Material
                    </button>
                  </div>
                  {editMaterials.length === 0 && (
                    <p className="text-[11px] text-slate-400 italic">Leave empty to keep existing materials unchanged.</p>
                  )}
                  {editMaterials.map((m, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-2">
                      <select
                        value={m.inventory_item_id ?? ''}
                        onChange={e => {
                          const nm = [...editMaterials];
                          const selected = inventoryItems.find(i => String(i.id) === e.target.value);
                          nm[idx].inventory_item_id = selected ? selected.id : null;
                          if (selected) nm[idx].material_name = selected.itemName || selected.item_name || selected.name || '';
                          setEditMaterials(nm);
                        }}
                        className="flex-1 min-w-[120px] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 focus:outline-none cursor-pointer"
                      >
                        <option value="">— Custom/No inventory link —</option>
                        {inventoryItems.map(item => (
                          <option key={item.id} value={item.id}>
                            {item.itemName || item.item_name} ({item.unit})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Material Name"
                        value={m.material_name}
                        onChange={e => { const nm = [...editMaterials]; nm[idx].material_name = e.target.value; setEditMaterials(nm); }}
                        className="flex-1 min-w-[100px] bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs"
                        required
                      />
                      <input
                        type="number"
                        placeholder="Qty"
                        value={m.quantity}
                        min="0.1"
                        step="0.1"
                        onChange={e => { const nm = [...editMaterials]; nm[idx].quantity = e.target.value; setEditMaterials(nm); }}
                        className="w-16 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs"
                        required
                      />
                      <input
                        type="number"
                        placeholder="Cost (£)"
                        value={m.unit_cost}
                        min="0"
                        step="0.01"
                        onChange={e => { const nm = [...editMaterials]; nm[idx].unit_cost = e.target.value; setEditMaterials(nm); }}
                        className="w-20 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setEditMaterials(editMaterials.filter((_, i) => i !== idx))}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Receipts */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <label className="block text-xs font-bold text-slate-800 mb-2">Receipts</label>
                  {/* Existing Receipts List */}
                  {existingPhotos.filter(p => p.mediaType === 'RECEIPT').length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {existingPhotos.filter(p => p.mediaType === 'RECEIPT').map(receipt => (
                        <div key={receipt.id} className="relative w-16 h-16 border rounded-lg overflow-hidden group flex items-center justify-center bg-slate-100">
                          {receipt.filePath.endsWith('.pdf') ? (
                            <FileText size={24} className="text-slate-500" />
                          ) : (
                            <img src={getMediaUrl(receipt.filePath)} alt="Receipt" className="w-full h-full object-cover" />
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteMedia(receipt.id)}
                            className="absolute top-0.5 right-0.5 bg-red-600 text-white p-0.5 rounded-full hover:bg-red-700 cursor-pointer"
                          >
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <input type="file" multiple accept="image/*,.pdf" onChange={e => setEditReceipts(Array.from(e.target.files))} className="text-xs" />
                  {editReceipts.length > 0 && <p className="text-[10px] text-slate-500 mt-1">{editReceipts.length} receipt(s) chosen</p>}
                </div>
              </div>

              <div className="p-5 bg-slate-50 border-t border-slate-100 rounded-b-2xl flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditJob(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 bg-slate-100 border border-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl font-bold text-white text-xs bg-amber-500 hover:bg-amber-600 shadow-lg transition-all cursor-pointer flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting
                    ? <><Loader2 size={15} className="animate-spin" /> Saving...</>
                    : <><Upload size={15} /> Save Evidence</>
                  }
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
