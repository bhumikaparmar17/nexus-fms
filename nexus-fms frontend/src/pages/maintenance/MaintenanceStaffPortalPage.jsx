import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wrench, User, MapPin, Phone, Calendar, Clock, CheckCircle2,
  AlertCircle, Sparkles, ExternalLink, Play, Check, ChevronRight,
  Image as ImageIcon, RefreshCw, FileText, Bell, X, ShieldCheck, Eye, Loader2, Upload, Camera, Trash2, Download,
  Users, History
} from 'lucide-react';
import { staffPortalService } from '../../services/staffPortalService';
import { staffService } from '../../services/staffService';
import { jobService } from '../../services/jobService';
import { useAuth } from '../../hooks/useAuth';
import { staggerContainer, staggerItem } from '../../utils/motionVariants';
import { resolveMediaUrl } from '../../utils/mediaResolver';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StaffNotesHistoryList, { StaffNotesHeader } from '../../components/common/StaffNotesHistoryList';

function FileThumbnailPreview({ file, onRemove }) {
  const [preview, setPreview] = useState('');

  useEffect(() => {
    if (!file) return;
    let url = '';
    if (file instanceof Blob || file instanceof File) {
      url = URL.createObjectURL(file);
      setPreview(url);
    }
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <div className="relative group flex items-center gap-2.5 p-2 bg-white border border-slate-200 rounded-xl shadow-2xs hover:border-slate-300 transition-all">
      {preview ? (
        <img src={preview} alt={file.name || 'Photo'} className="w-12 h-12 object-cover rounded-lg border border-slate-100 shrink-0" />
      ) : (
        <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center shrink-0 text-slate-400">
          <ImageIcon size={18} />
        </div>
      )}
      <div className="min-w-0 flex-1 pr-6">
        <p className="text-xs font-bold text-slate-800 truncate" title={file.name}>{file.name}</p>
        <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
          {file.size ? (file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${(file.size / 1024).toFixed(0)} KB`) : ''}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-2 right-2 w-5 h-5 rounded-full bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center cursor-pointer transition-colors"
        title="Remove photo"
      >
        <X size={12} />
      </button>
    </div>
  );
}

export default function MaintenanceStaffPortalPage() {
  const { user } = useAuth();
  const isTechnicianUser =
    user?.role === 'MAINTENANCE_STAFF' ||
    user?.roleKey === 'maintenance-staff' ||
    user?.roleKey === 'operations-staff';

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completeError, setCompleteError] = useState('');
  const [portalStaffNoteDraft, setPortalStaffNoteDraft] = useState('');
  const [savingPortalNote, setSavingPortalNote] = useState(false);
  const [activeJobId, setActiveJobId] = useState(null);
  const [inspectJob, setInspectJob] = useState(null);
  const [completeJobTarget, setCompleteJobTarget] = useState(null);
  const [reportText, setReportText] = useState('');
  const [beforePhotos, setBeforePhotos] = useState([]);
  const [afterPhotos, setAfterPhotos] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [materialsUsed, setMaterialsUsed] = useState(null); // null = unanswered, true = YES, false = NO
  const [inventoryItems, setInventoryItems] = useState([]);
  const [actualHours, setActualHours] = useState('1.5');
  const [dutyStatus, setDutyStatus] = useState('AVAILABLE');

  // Cancellation State
  const [cancelJobTarget, setCancelJobTarget] = useState(null);
  const [cancelType, setCancelType] = useState('TENANT_CANCELLED');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelNotes, setCancelNotes] = useState('');
  const [cancelProof, setCancelProof] = useState(null);

  // Deep linking support (e.g. from SMS: /jobs/:id -> /maintenance/my-tasks?jobId=:id)
  const [searchParams] = useSearchParams();
  const deepLinkedJobId = searchParams.get('jobId') || searchParams.get('id');
  const hasAutoOpenedRef = useRef(false);

  const loadStaffPortalData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffPortalService.getMyJobs();
      const list = Array.isArray(res) ? res : res?.data || [];
      setJobs(list);

      // Fetch live dutyStatus
      if (user?.id) {
        const staffRes = await staffService.getStaffById(user.id);
        if (staffRes?.data?.dutyStatus) {
          setDutyStatus(staffRes.data.dutyStatus);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load assigned work orders.');
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadStaffPortalData();
  }, [loadStaffPortalData]);

  const openCompleteModal = useCallback(async (job) => {
    setCompleteError('');
    setCompleteJobTarget(job);
    setReportText(job.workReport || '');
    setBeforePhotos([]);
    setAfterPhotos([]);
    setReceipts([]);
    setMaterials([]);
    setMaterialsUsed(null);

    // Always fetch fresh full job details (residentPhotos, prior technician completionPhotos, completionReports, and reschedule history)
    try {
      const singleRes = await staffPortalService.getMyJobById(job.id);
      if (singleRes?.data) {
        setCompleteJobTarget(singleRes.data);
      }
    } catch (err) {
      console.warn('Could not fetch single job details:', err);
    }

    // Load inventory items for the materials picker
    try {
      const invRes = await staffPortalService.getInventoryItems();
      const list = Array.isArray(invRes) ? invRes : invRes?.data || [];
      setInventoryItems(list);
    } catch {
      setInventoryItems([]);
    }
  }, []);

  // Auto-open modal if deep-linked via SMS URL (e.g. ?jobId=104)
  useEffect(() => {
    if (!deepLinkedJobId || hasAutoOpenedRef.current || loading) return;

    const target = jobs.find(
      (j) => String(j.id) === String(deepLinkedJobId) || String(j.workOrderId) === String(deepLinkedJobId)
    );

    if (target) {
      hasAutoOpenedRef.current = true;
      openCompleteModal(target);
    } else if (jobs.length > 0) {
      // If not in active array, attempt direct fetch
      hasAutoOpenedRef.current = true;
      staffPortalService
        .getMyJobById(deepLinkedJobId)
        .then((res) => {
          if (res?.data) {
            openCompleteModal(res.data);
          }
        })
        .catch((err) => {
          console.warn('Could not auto-open deep linked job:', err);
        });
    }
  }, [deepLinkedJobId, jobs, loading, openCompleteModal]);


  const handleAppendPortalStaffNote = async () => {
    if (!completeJobTarget || !portalStaffNoteDraft.trim() || savingPortalNote) return;
    setSavingPortalNote(true);
    try {
      const res = await jobService.updateJobStatus(completeJobTarget.id, {
        appendStaffNote: portalStaffNoteDraft.trim(),
      });
      const updated = res?.data;
      if (updated?.staffNotesHistory) {
        setCompleteJobTarget((prev) => prev ? {
          ...prev,
          staffNotesHistory: updated.staffNotesHistory,
          staffNotes: updated.staffNotes ?? prev.staffNotes,
        } : prev);
        setJobs((prev) => prev.map((j) => (j.id === completeJobTarget.id ? {
          ...j,
          staffNotesHistory: updated.staffNotesHistory,
          staffNotes: updated.staffNotes ?? j.staffNotes,
        } : j)));
      }
      setPortalStaffNoteDraft('');
    } catch (err) {
      alert(`Failed to add staff note: ${err?.response?.data?.message || err?.message || 'Please try again'}`);
    } finally {
      setSavingPortalNote(false);
    }
  };

  const handleToggleTaskCheckbox = async (job, taskId) => {
    if (!job || !Array.isArray(job.jobTasks)) return;
    const prevTasks = job.jobTasks;
    const updatedTasks = prevTasks.map((t) =>
      String(t.id) === String(taskId)
        ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null }
        : t
    );
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, jobTasks: updatedTasks } : j)));
    setCompleteJobTarget((prev) => (prev && prev.id === job.id ? { ...prev, jobTasks: updatedTasks } : prev));
    setInspectJob((prev) => (prev && prev.id === job.id ? { ...prev, jobTasks: updatedTasks } : prev));
    try {
      await jobService.updateJobTasks(job.id, updatedTasks);
    } catch (err) {
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, jobTasks: prevTasks } : j)));
      setCompleteJobTarget((prev) => (prev && prev.id === job.id ? { ...prev, jobTasks: prevTasks } : prev));
      setInspectJob((prev) => (prev && prev.id === job.id ? { ...prev, jobTasks: prevTasks } : prev));
      alert(`Failed to update task: ${err.message || 'Please try again'}`);
    }
  };

  const handlePhotoUpload = async (jobId, event) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('photos', files[i]);
    }

    setUploading(true);
    try {
      const uploadRes = await staffPortalService.uploadProofPhotos(jobId, formData);
      alert(`✓ ${uploadRes.count || 1} Proof photo(s) uploaded successfully to server!`);
      await loadStaffPortalData();
      if (inspectJob && inspectJob.id === jobId) {
        const updatedRes = await staffPortalService.getMyJobById(jobId);
        if (updatedRes?.data) setInspectJob(updatedRes.data);
      }
    } catch (err) {
      alert(`Upload Error: ${err.message}`);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const openCancelModal = (job) => {
    setCancelJobTarget(job);
    setCancelType('TENANT_CANCELLED');
    setCancelReason('');
    setCancelNotes('');
    setCancelProof(null);
  };

  // Compress image files > 600KB before uploading to avoid mobile network timeouts / payload limits
  const compressImageIfNeeded = async (file, maxDimension = 1600, quality = 0.82) => {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      return file; // If PDF or non-image, pass through unmodified
    }
    // If smaller than 600KB, no need to compress
    if (file.size < 600 * 1024) {
      return file;
    }
    return new Promise((resolve) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob && blob.size < file.size) {
              const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
              resolve(new File([blob], cleanName, { type: 'image/jpeg' }));
            } else {
              resolve(file);
            }
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  };

  const handleDownloadAllPhotos = async (photos) => {
    if (!photos || photos.length === 0) return;
    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      const rawUrl = photo.filePath || photo.file_path || (typeof photo === 'string' ? photo : '');
      if (!rawUrl) continue;
      const fullUrl = resolveMediaUrl(rawUrl);
      const filename = photo.fileName || photo.file_name || `photo_${i + 1}.jpg`;
      try {
        const response = await fetch(fullUrl, { mode: 'cors' });
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(blobUrl);
      } catch (e) {
        window.open(fullUrl, '_blank');
      }
      await new Promise(r => setTimeout(r, 250));
    }
  };

  const handleCancelJob = async () => {
    // Type-specific frontend validation matching the backend rule
    if (cancelType === 'TENANT_CANCELLED') {
      if (!cancelReason.trim() && !cancelProof) {
        alert('Tenant cancellation: please provide either a written reason or a proof screenshot (or both).');
        return;
      }
    } else if (cancelType === 'TECHNICIAN_CANCELLED') {
      if (!cancelReason.trim()) {
        alert('Technician cancellation: a written reason is always required. Proof upload does not replace this.');
        return;
      }
    } else {
      alert('Please select a cancellation type.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('cancellationType', cancelType);
      if (cancelReason.trim()) formData.append('reason', cancelReason.trim());
      if (cancelNotes) formData.append('notes', cancelNotes.trim());
      if (cancelProof) {
        const compressedProof = await compressImageIfNeeded(cancelProof);
        formData.append('proof', compressedProof);
      }

      await staffPortalService.cancelJob(cancelJobTarget.id, formData);
      alert('✓ Job cancelled/rescheduled successfully.');
      setCancelJobTarget(null);
      await loadStaffPortalData();
    } catch (err) {
      alert(`⚠️ Cancellation Failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  
  const handleRescheduleDueToTenant = async () => {
    if (!completeJobTarget) return;
    const reason = window.prompt(
      'Reschedule Due to Tenant:\nPlease enter reason (e.g. Tenant not home / requested reschedule):',
      'Tenant not home / requested reschedule'
    );
    if (reason === null) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('cancellationType', 'TENANT_CANCELLED');
      formData.append('reason', reason.trim() || 'Tenant not home / requested reschedule');
      formData.append('notes', 'Contractor reported tenant reschedule on arrival via Complete modal');

      await staffPortalService.cancelJob(completeJobTarget.id, formData);
      alert('✓ Job moved back to Jobs Waiting Booking. SMS sent to tenant to reschedule.');
      setCompleteJobTarget(null);
      await loadStaffPortalData();
    } catch (err) {
      alert(`⚠️ Reschedule Failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteJob = async (e) => {
    e.preventDefault();
    setCompleteError('');
    if (!reportText.trim()) {
      setCompleteError('Please enter technician work completion notes in SECTION 1 before completing.');
      return;
    }

    if (!afterPhotos || afterPhotos.length === 0) {
      setCompleteError('At least one after-photo is required to complete the job. Please upload an after-photo in SECTION 3.');
      return;
    }
    if (materialsUsed === null) {
      setCompleteError('Please answer whether any materials were used (Yes or No) in SECTION 4.');
      return;
    }
    if (materialsUsed === true && materials.length === 0) {
      setCompleteError('You selected YES for materials — please add at least one material entry in SECTION 4.');
      return;
    }
    if (materialsUsed === true) {
      for (const m of materials) {
        if (!m.material_name || !m.material_name.trim()) { setCompleteError('All materials must have a description.'); return; }
        const rawCost = m.price !== undefined ? m.price : m.unit_cost;
        const p = (rawCost === '' || rawCost === null || rawCost === undefined) ? 0 : parseFloat(rawCost);
        if (isNaN(p) || p < 0) { setCompleteError('All materials must have a valid price (>= 0).'); return; }
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('completion_report', reportText.trim());
      // Format simplified materials into { material_name, quantity: 1, unit_cost: price, total_cost: price, inventory_item_id: null }
      const finalMaterials = materialsUsed === true
        ? materials.map(m => {
            const cost = parseFloat(m.price !== undefined ? m.price : m.unit_cost) || 0;
            return {
              material_name: m.material_name.trim(),
              quantity: 1,
              unit_cost: cost,
              total_cost: cost,
              inventory_item_id: null,
            };
          })
        : [];
      formData.append('materials', JSON.stringify(finalMaterials));
      formData.append('materials_used', materialsUsed ? 'YES' : 'NO');
      if (Array.isArray(completeJobTarget.jobTasks) && completeJobTarget.jobTasks.length > 0) {
        formData.append('job_tasks', JSON.stringify(completeJobTarget.jobTasks));
      }
      
      for (let i = 0; i < beforePhotos.length; i++) {
        const compressed = await compressImageIfNeeded(beforePhotos[i]);
        formData.append('beforePhotos', compressed);
      }
      for (let i = 0; i < afterPhotos.length; i++) {
        const compressed = await compressImageIfNeeded(afterPhotos[i]);
        formData.append('afterPhotos', compressed);
      }
      for (let i = 0; i < receipts.length; i++) {
        const compressed = await compressImageIfNeeded(receipts[i]);
        formData.append('receipts', compressed);
      }

      await staffPortalService.completeJobAtomic(completeJobTarget.id, formData);
      setCompleteJobTarget(null);
      await loadStaffPortalData();
    } catch (err) {
      setCompleteError(err.response?.data?.message || err.message || 'Failed to complete work order.');
    } finally {
      setSubmitting(false);
    }
  };


  const activeWorkOrders = jobs.filter(
    (j) => j.section === 'Jobs' || j.section === 'Quotes' || j.section === 'Jobs Waiting Booking'
  );

  const completedJobs = jobs.filter(
    (j) => j.section === 'Completed Jobs' || j.section === 'Completed Quotes' || j.section === 'Invoiced' || j.section === 'Invoice'
  );

  return (
    <div className="space-y-4 sm:space-y-6 w-full text-slate-800">
      {/* Technician Header & Duty Status Control */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#00204a] text-white flex items-center justify-center font-black text-lg shadow-md flex-shrink-0">
            {user?.name?.charAt(0) || 'T'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-[#00204a] tracking-tight truncate">{user?.name || 'Technician'}</h1>
              {dutyStatus === 'AVAILABLE' && (
                <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Available
                </span>
              )}
              {dutyStatus === 'BUSY' && (
                <span className="text-[11px] font-extrabold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> Busy
                </span>
              )}
              {dutyStatus === 'BREAK' && (
                <span className="text-[11px] font-extrabold text-sky-800 bg-sky-100 px-2.5 py-0.5 rounded-full border border-sky-200 flex items-center gap-1 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500" /> On Break
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 font-bold mt-0.5 truncate">Task Portal • {user?.email}</p>
          </div>
        </div>

        {/* Duty Status Dropdown */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl p-2 self-start sm:self-auto">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 uppercase tracking-wider px-1 sm:px-1.5 hidden xs:block">Status:</span>
          <select
            value={dutyStatus}
            onChange={async (e) => {
              const newStatus = e.target.value;
              setDutyStatus(newStatus);
              if (user?.id) {
                try {
                  await staffPortalService.updateDutyStatus(user.id, newStatus);
                } catch (err) {
                  console.error('Failed to update status:', err);
                  alert(`⚠️ Status update failed: ${err.message}`);
                }
              }
            }}
            className="px-2 sm:px-3 py-1.5 rounded-xl text-xs font-extrabold focus:outline-none cursor-pointer border bg-white text-slate-800 w-full sm:w-auto"
          >
            <option value="AVAILABLE">🟢 Available</option>
            <option value="BUSY">🟡 Busy on Repair</option>
            <option value="BREAK">☕ On Break</option>
          </select>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-semibold">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Active Assigned Jobs</p>
            <p className="text-2xl font-black text-[#00204a] mt-1">{activeWorkOrders.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#00204a] border border-sky-200 flex items-center justify-center font-bold">
            <Wrench size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Completed Repairs</p>
            <p className="text-2xl font-black text-emerald-800 mt-1">{completedJobs.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Shift Hours</p>
            <p className="text-sm font-black text-purple-900 mt-1">08:00 - 17:00</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-800 border border-purple-200 flex items-center justify-center font-bold">
            <Clock size={20} />
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <LoadingSpinner message="Loading your assigned work orders..." />
      ) : (
        /* Work Orders Cards */
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-black text-[#00204a] flex items-center gap-2">
              <Wrench size={18} className="text-emerald-600" /> My Assigned Work Orders ({activeWorkOrders.length})
            </h2>
            <span className="text-[11px] sm:text-xs text-slate-500 font-medium hidden sm:block">Tap a job to view, upload photos & complete</span>
          </div>

          {activeWorkOrders.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center space-y-2">
              <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
              <h3 className="text-base font-black text-[#00204a]">No Active Assigned Jobs</h3>
              <p className="text-xs text-slate-500 font-medium">Work orders assigned specifically to you will appear here.</p>
            </div>
          ) : (
            <>
              {/* Mobile Card Layout - Optimized for Contractors on Mobile */}
              <div className="flex flex-col gap-3.5 sm:hidden">
                {activeWorkOrders.map((job) => (
                  <div key={job.id} className="border border-slate-200 rounded-2xl p-4 bg-white shadow-xs space-y-3.5">
                    {/* Header: Title & Priority */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            #{job.jobNumber || job.id}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200 text-[9px]">
                            {job.section}
                          </span>
                          {job.priority === 'URGENT' && <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold border border-red-200 text-[9px]">🚨 URGENT</span>}
                          {job.priority === 'HIGH' && <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold border border-amber-200 text-[9px]">🔥 HIGH</span>}
                          {job.isTeamJob && <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-bold border border-purple-200 text-[9px]">👥 TEAM JOB</span>}
                        </div>
                        <p className="font-extrabold text-slate-900 text-sm leading-snug">{job.title}</p>
                      </div>
                    </div>

                    {/* Team Job & Colleague Notice */}
                    {job.coContractors && job.coContractors.length > 0 && (
                      <div className="p-2.5 bg-purple-50 border border-purple-200 rounded-xl flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-purple-900">
                          <Users size={14} className="text-purple-600 shrink-0" />
                          <span>Team Job · Attending with {job.coContractors.map(c => c.name).join(', ')}</span>
                        </div>
                        {job.coContractors[0]?.phone && (
                          <a
                            href={`tel:${job.coContractors[0].phone}`}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-100 hover:bg-purple-200 px-2 py-0.5 rounded border border-purple-300"
                          >
                            <Phone size={10} /> Call Colleague
                          </a>
                        )}
                      </div>
                    )}

                    {/* 1. Tenant Details (Highlighted & Bold) */}
                    <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Tenant Details</span>
                        {job.contactPhone && (
                          <a
                            href={`tel:${job.contactPhone}`}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 rounded-lg shadow-2xs transition-colors"
                          >
                            <Phone size={11} /> Call Tenant
                          </a>
                        )}
                      </div>
                      <div className="flex flex-col gap-1 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-900 font-bold text-sm">
                          <User size={14} className="text-indigo-600 shrink-0" />
                          <span>{job.tenantName || 'Tenant Name N/A'}</span>
                        </div>
                        {job.contactPhone ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-slate-800 font-bold">
                              <Phone size={13} className="text-slate-400 shrink-0" />
                              <a href={`tel:${job.contactPhone}`} className="text-indigo-900 underline hover:text-indigo-700 font-extrabold">
                                {job.contactPhone}
                              </a>
                            </div>
                            {Array.isArray(job.contactPhones) && job.contactPhones.length > 1 && (
                              <div className="flex flex-wrap gap-1.5 pl-4">
                                {job.contactPhones.slice(1).map((p, idx) => (
                                  <a
                                    key={idx}
                                    href={`tel:${p.phone}`}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-indigo-200 text-indigo-800 text-[10px] font-bold"
                                  >
                                    📞 {p.phone} {p.name ? `(${p.name})` : ''}
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">No contact phone available</span>
                        )}
                      </div>
                    </div>

                    {/* 2. Full Property Address (Highlighted, Bold & Google Maps Navigation) */}
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Property Address</span>
                        {job.address && (
                          <a
                            href={`https://maps.google.com/?q=${encodeURIComponent(job.address)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200"
                          >
                            <MapPin size={11} /> Map / Directions
                          </a>
                        )}
                      </div>
                      <div className="flex items-start gap-1.5 text-slate-900 font-extrabold text-xs leading-snug">
                        <MapPin size={14} className="text-rose-500 shrink-0 mt-0.5" />
                        <span>{job.address || 'Address pending'}</span>
                      </div>
                    </div>

                    {/* 3. Job Description / Tickable Task Boxes (Highlighted Box & Readable on Mobile) */}
                    {(job.description || (Array.isArray(job.jobTasks) && job.jobTasks.length > 0)) && (
                      <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">Job Description</span>
                          {Array.isArray(job.jobTasks) && job.jobTasks.length > 0 && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-white border border-amber-200 text-amber-900">
                              ☑ {job.jobTasks.filter((t) => t.completed).length}/{job.jobTasks.length} Done
                            </span>
                          )}
                        </div>
                        {Array.isArray(job.jobTasks) && job.jobTasks.length > 0 ? (
                          <div className="space-y-1.5">
                            {job.jobTasks.map((task, idx) => (
                              <button
                                key={task.id || idx}
                                type="button"
                                onClick={() => handleToggleTaskCheckbox(job, task.id)}
                                className={`w-full text-left flex items-start gap-2 p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                                  task.completed
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                    : 'bg-white border-amber-200 text-slate-800'
                                }`}
                              >
                                <span
                                  className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                    task.completed ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300 text-transparent'
                                  }`}
                                >
                                  <Check size={11} strokeWidth={3} />
                                </span>
                                <span className={`font-semibold leading-snug ${task.completed ? 'line-through text-emerald-800' : 'text-slate-800'}`}>
                                  {task.text}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-800 font-medium leading-relaxed whitespace-pre-wrap">
                            {job.description}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Scheduled Slot */}
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700 px-1 flex-wrap">
                      <Calendar size={13} className="text-slate-400" />
                      <span>{job.scheduledDate || 'Not Booked Yet'}</span>
                      <span className="text-slate-400">·</span>
                      <Clock size={13} className="text-slate-400" />
                      <span className="font-semibold text-slate-600">{job.scheduledTimeSlot || `${job.durationHours || 1.5}h`}</span>
                    </div>

                    {/* Parts Ordering Status Badge (Mobile) */}
                    {job.partOrderStatus && (
                      <div className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border inline-flex items-center gap-1.5 w-max ${
                        job.partOrderStatus === 'Item Ordered'
                          ? 'bg-amber-50 text-amber-900 border-amber-300'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      }`}>
                        <span>{job.partOrderStatus === 'Item Ordered' ? '📦 Item Ordered' : '✅ Item Delivered'}</span>
                        {job.partOrderItem && <span className="font-semibold opacity-90">— {job.partOrderItem}</span>}
                      </div>
                    )}

                    {/* Rescheduled Notice Banner (Mobile) */}
                    {job.cancellationReason && (
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-[11px] text-amber-950 shadow-2xs space-y-1">
                        <div className="flex items-center gap-1 font-black text-amber-950">
                          <AlertCircle size={13} className="text-amber-700 shrink-0" />
                          <span>Rescheduled ({job.cancellationType === 'TENANT_CANCELLED' ? 'Tenant-Side Reason' : 'Contractor / Office Issue'}):</span>
                        </div>
                        <p className="italic text-amber-950 font-semibold leading-tight">
                          &ldquo;{job.cancellationReason}&rdquo;
                        </p>
                        {job.previousAppointmentDate && (
                          <p className="text-[10px] text-amber-800 font-medium flex items-center gap-1">
                            <Calendar size={11} className="text-amber-700" />
                            <span>Was booked for: <strong>{job.previousAppointmentDate}</strong> ({job.previousAppointmentTime || 'time slot'})</span>
                          </p>
                        )}
                        {job.cancelledBy && (
                          <p className="text-[10px] text-amber-900 font-semibold">
                            Reported by: <strong>{job.cancelledBy}</strong>
                          </p>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => openCompleteModal(job)}
                        className="flex-1 py-2.5 rounded-xl font-bold text-white text-xs bg-[#00204a] hover:bg-[#001738] transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-2xs"
                      >
                        <Eye size={14} /> View & Complete
                      </button>
                      {!isTechnicianUser && (
                        <button
                          type="button"
                          onClick={() => openCancelModal(job)}
                          className="py-2.5 px-3 rounded-xl font-bold text-red-700 text-xs bg-red-50 hover:bg-red-100 border border-red-200 transition-all cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <AlertCircle size={14} /> Reschedule
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table Layout */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider bg-slate-50/50">
                      <th className="py-3 px-4">Job Title & Resident</th>
                      <th className="py-3 px-4">Address / Unit</th>
                      <th className="py-3 px-4">Scheduled Slot</th>
                      <th className="py-3 px-4">Stage Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {activeWorkOrders.map((job) => (
                      <tr key={job.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900 text-sm">{job.title}</p>
                          <p className="text-[11px] text-slate-500">
                            Resident: <span className="font-bold text-slate-800">{job.tenantName}</span>
                            {job.contactPhone && (
                              <> · <a href={`tel:${job.contactPhone}`} className="text-indigo-600 font-bold hover:underline">📞 {job.contactPhone}</a></>
                            )}
                            {Array.isArray(job.contactPhones) && job.contactPhones.slice(1).map((p, idx) => (
                              <span key={idx}>
                                {' · '}
                                <a href={`tel:${p.phone}`} className="text-indigo-600 font-bold hover:underline">
                                  📞 {p.phone}
                                </a>
                              </span>
                            ))}
                          </p>
                          {Array.isArray(job.jobTasks) && job.jobTasks.length > 0 && (
                            <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                              ☑ {job.jobTasks.filter((t) => t.completed).length}/{job.jobTasks.length} Tasks
                            </span>
                          )}
                          {job.coContractors && job.coContractors.length > 0 && (
                            <p className="text-[11px] text-purple-700 font-bold flex items-center gap-1 mt-1">
                              <Users size={12} className="shrink-0 text-purple-600" />
                              <span>Attending with: {job.coContractors.map(c => c.name).join(', ')}</span>
                              {job.coContractors[0]?.phone && (
                                <a href={`tel:${job.coContractors[0].phone}`} className="text-purple-600 hover:underline ml-1">
                                  (📞 {job.coContractors[0].phone})
                                </a>
                              )}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-slate-800">
                            <MapPin size={13} className="text-slate-400 shrink-0" />
                            <span>{job.address}</span>
                            {job.address && (
                              <a href={`https://maps.google.com/?q=${encodeURIComponent(job.address)}`} target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-600 hover:underline font-bold ml-1">
                                (Map)
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 min-w-[190px]">
                          <p className="font-bold text-slate-900">{job.scheduledDate || 'Not Booked Yet'}</p>
                          <p className="text-[10px] text-slate-500">{job.scheduledTimeSlot || `${job.durationHours || 1.5}h required`}</p>
                          {job.cancellationReason && (
                            <div className="mt-1.5 p-2 rounded-xl bg-amber-50 border border-amber-300 text-[10px] text-amber-950 shadow-2xs space-y-0.5">
                              <span className="font-extrabold flex items-center gap-1 text-amber-950">
                                <AlertCircle size={11} className="text-amber-700 shrink-0" />
                                <span>Rescheduled ({job.cancellationType === 'TENANT_CANCELLED' ? 'Tenant-Side Reason' : 'Contractor / Office Issue'}):</span>
                              </span>
                              <p className="italic text-amber-950 font-semibold leading-tight">
                                &ldquo;{job.cancellationReason}&rdquo;
                              </p>
                              {job.previousAppointmentDate && (
                                <p className="text-[9px] text-amber-800 font-medium">
                                  Was: <strong>{job.previousAppointmentDate}</strong> ({job.previousAppointmentTime || 'slot'})
                                </p>
                              )}
                              {job.cancelledBy && (
                                <p className="text-[9px] text-amber-900 font-semibold">
                                  Reported by: <strong>{job.cancelledBy}</strong>
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200 text-[10px] block w-max mb-1">{job.section}</span>
                          {job.priority === 'URGENT' && <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-700 font-bold border border-red-200 text-[10px] block w-max">🚨 URGENT</span>}
                          {job.priority === 'HIGH' && <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 font-bold border border-amber-200 text-[10px] block w-max">🔥 HIGH</span>}
                          {job.isTeamJob && <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 font-bold border border-purple-200 text-[10px] block w-max mt-1">👥 TEAM JOB</span>}
                          {job.partOrderStatus && (
                            <span
                              className={`px-2.5 py-1 rounded-full font-extrabold border text-[10px] block w-max mt-1 ${
                                job.partOrderStatus === 'Item Ordered'
                                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                                  : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              }`}
                              title={job.partOrderItem || job.partOrderStatus}
                            >
                              {job.partOrderStatus === 'Item Ordered' ? '📦 Item Ordered' : '✅ Item Delivered'}
                              {job.partOrderItem ? ` (${job.partOrderItem})` : ''}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button type="button" onClick={() => openCompleteModal(job)} className="px-3 py-1.5 rounded-xl font-bold text-white text-xs bg-[#00204a] hover:bg-[#001738] transition-all cursor-pointer inline-flex items-center gap-1">
                              <Eye size={14} /> View & Complete
                            </button>
                            {!isTechnicianUser && (
                              <button type="button" onClick={() => openCancelModal(job)} className="px-3 py-1.5 rounded-xl font-bold text-red-700 text-xs bg-red-50 hover:bg-red-100 border border-red-200 transition-all cursor-pointer inline-flex items-center gap-1">
                                <AlertCircle size={14} /> Reschedule / Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* COMPLETED JOBS */}
      {!loading && completedJobs.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <h2 className="text-sm sm:text-base font-black text-[#00204a] flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600" /> My Completed Jobs ({completedJobs.length})
          </h2>

          {/* Mobile Cards */}
          <div className="flex flex-col gap-3 sm:hidden">
            {completedJobs.map((job) => (
              <div key={job.id} className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 text-sm leading-tight">{job.title}</p>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-1">
                    <MapPin size={11} className="text-slate-400 shrink-0" />
                    <span className="truncate">{job.address}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">{job.scheduledDate || 'N/A'}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 text-[9px] shrink-0">✓ Done</span>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="py-3 px-4 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider bg-slate-100/50 rounded-tl-xl">Job</th>
                  <th className="py-3 px-4 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider bg-slate-100/50">Address</th>
                  <th className="py-3 px-4 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider bg-slate-100/50">Date</th>
                  <th className="py-3 px-4 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider bg-slate-100/50">Status</th>
                  <th className="py-3 px-4 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider bg-slate-100/50 rounded-tr-xl text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {completedJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-100/50 transition-colors">
                    <td className="py-3 px-4"><p className="font-bold text-slate-900 text-sm">{job.title}</p><p className="text-[11px] text-slate-500">#{job.id}</p></td>
                    <td className="py-3 px-4"><div className="flex items-center gap-1.5 text-slate-800 text-xs"><MapPin size={13} className="text-slate-400 shrink-0" /><span>{job.address}</span></div></td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-800">{job.scheduledDate || 'N/A'}</td>
                    <td className="py-3 px-4"><span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 text-[10px] block w-max">{job.section}</span></td>
                    <td className="py-3 px-4 text-right"><span className="text-[10px] text-slate-400 font-bold">Closed</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: Task Inspection, Proof Photo Upload & Work Sign-off */}
      {completeJobTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full shadow-2xl flex flex-col text-slate-800 max-h-[90vh] sm:max-h-[85vh]"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 p-5 shrink-0">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-900 bg-blue-100 px-2.5 py-0.5 rounded-full border border-blue-200">
                    {completeJobTarget.section}
                  </span>
                  {completeJobTarget.partOrderStatus && (
                    <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                      completeJobTarget.partOrderStatus === 'Item Ordered'
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    }`}>
                      {completeJobTarget.partOrderStatus === 'Item Ordered' ? '📦 Item Ordered' : '✅ Item Delivered'}
                      {completeJobTarget.partOrderItem ? ` — ${completeJobTarget.partOrderItem}` : ''}
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-black text-[#00204a] mt-1">{completeJobTarget.title}</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Job #{completeJobTarget.id} • Scheduled: {completeJobTarget.scheduledDate || 'Pending'} ({completeJobTarget.scheduledTimeSlot || `${completeJobTarget.durationHours || 1.5}h duration`})
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCompleteJobTarget(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCompleteJob} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 overflow-y-auto space-y-5 flex-1">
                {/* Staff Notes History (Append-Only with Author & Timestamp) */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                  <StaffNotesHeader count={Array.isArray(completeJobTarget.staffNotesHistory) ? completeJobTarget.staffNotesHistory.length : (completeJobTarget.staffNotes ? 1 : 0)} />
                  <StaffNotesHistoryList notes={completeJobTarget.staffNotesHistory} fallbackText={completeJobTarget.staffNotes} />
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={portalStaffNoteDraft}
                      onChange={(e) => setPortalStaffNoteDraft(e.target.value)}
                      placeholder="Add a staff note (saved with your name & time)..."
                      className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a]"
                    />
                    <button
                      type="button"
                      disabled={savingPortalNote || !portalStaffNoteDraft.trim()}
                      onClick={handleAppendPortalStaffNote}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                    >
                      {savingPortalNote ? 'Saving...' : '+ Add Note'}
                    </button>
                  </div>
                </div>

                {/* Reschedule Notice (if previously rescheduled) */}
                {completeJobTarget.cancellationReason && (
                  <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl space-y-1 text-amber-950 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-amber-950">
                        <AlertCircle size={15} className="text-amber-700 shrink-0" />
                        <span>Rescheduled Appointment Notice</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-black">
                        {completeJobTarget.cancellationType === 'TENANT_CANCELLED' ? 'TENANT-SIDE REASON' : 'CONTRACTOR / OFFICE ISSUE'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-amber-900 italic">
                      &ldquo;{completeJobTarget.cancellationReason}&rdquo;
                    </p>
                    {completeJobTarget.previousAppointmentDate && (
                      <p className="text-[11px] text-amber-800 font-medium">
                        Previous appointment was: <strong>{completeJobTarget.previousAppointmentDate}</strong> ({completeJobTarget.previousAppointmentTime || 'slot'})
                      </p>
                    )}
                    {completeJobTarget.cancelledBy && (
                      <p className="text-[11px] text-amber-900 font-semibold">
                        Reported by: <strong>{completeJobTarget.cancelledBy}</strong>
                      </p>
                    )}
                  </div>
                )}

                {/* Resident Info Box */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Resident Details:</p>
                      {completeJobTarget.contactPhone && (
                        <a
                          href={`tel:${completeJobTarget.contactPhone}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-2 py-0.5 rounded shadow-2xs"
                        >
                          <Phone size={10} /> Call Tenant
                        </a>
                      )}
                    </div>
                    <p className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                      <User size={14} className="text-indigo-600" /> {completeJobTarget.tenantName || 'Resident'}
                    </p>
                    {completeJobTarget.contactPhone && (
                      <p className="text-xs font-bold text-indigo-900">
                        📞 <a href={`tel:${completeJobTarget.contactPhone}`} className="underline">{completeJobTarget.contactPhone}</a>
                      </p>
                    )}
                    {Array.isArray(completeJobTarget.contactPhones) && completeJobTarget.contactPhones.length > 1 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {completeJobTarget.contactPhones.slice(1).map((p, idx) => (
                          <a
                            key={idx}
                            href={`tel:${p.phone}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-indigo-200 text-indigo-900 text-[11px] font-bold hover:bg-indigo-50"
                          >
                            <Phone size={10} /> {p.phone}
                            {p.name && <span className="text-slate-500 font-medium">({p.name})</span>}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Property Address:</p>
                      {completeJobTarget.address && (
                        <a
                          href={`https://maps.google.com/?q=${encodeURIComponent(completeJobTarget.address)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
                        >
                          <MapPin size={10} /> Open Map
                        </a>
                      )}
                    </div>
                    <p className="text-slate-900 font-extrabold flex items-start gap-1.5 leading-snug">
                      <MapPin size={14} className="text-rose-500 shrink-0 mt-0.5" />
                      {completeJobTarget.address}
                    </p>
                  </div>
                </div>

                {/* INTERACTIVE TICKABLE JOB DESCRIPTION TASKS */}
                {Array.isArray(completeJobTarget.jobTasks) && completeJobTarget.jobTasks.length > 0 && (
                  <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-black uppercase tracking-wider text-indigo-900">
                        Job Tasks Checklist (Tick Off As You Go)
                      </p>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-800 text-[11px] font-black">
                        {completeJobTarget.jobTasks.filter((t) => t.completed).length} / {completeJobTarget.jobTasks.length} Done
                      </span>
                    </div>
                    <div className="space-y-2">
                      {completeJobTarget.jobTasks.map((task, idx) => (
                        <button
                          key={task.id || idx}
                          type="button"
                          onClick={() => handleToggleTaskCheckbox(completeJobTarget, task.id)}
                          className={`w-full text-left flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                            task.completed
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                              : 'bg-white border-indigo-200 hover:border-indigo-400 text-slate-900'
                          }`}
                        >
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              task.completed
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white border-slate-300 text-transparent'
                            }`}
                          >
                            <Check size={13} strokeWidth={3} />
                          </span>
                          <span className={`text-xs font-bold leading-snug ${task.completed ? 'line-through text-emerald-800' : 'text-slate-800'}`}>
                            {task.text}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* RESIDENT EVIDENCE / BEFORE PHOTOS UPLOADED BY TENANT */}
                {((completeJobTarget.residentPhotos && completeJobTarget.residentPhotos.length > 0) || completeJobTarget.description) && (
                  <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-[#00204a] text-xs flex items-center gap-1.5">
                        <ImageIcon size={15} className="text-sky-600" />
                        Resident Issue Evidence & Photos ({completeJobTarget.residentPhotos?.length || 0})
                      </h4>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!completeJobTarget.residentPhotos || completeJobTarget.residentPhotos.length === 0}
                          onClick={() => handleDownloadAllPhotos(completeJobTarget.residentPhotos)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 transition-all shadow-2xs ${
                            completeJobTarget.residentPhotos && completeJobTarget.residentPhotos.length > 0
                              ? 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                              : 'bg-sky-100 text-sky-400 border border-sky-200 cursor-not-allowed'
                          }`}
                          title={completeJobTarget.residentPhotos && completeJobTarget.residentPhotos.length > 0 ? "Download all resident photos with 1 click" : "No resident photos"}
                        >
                          <Download size={12} />
                          <span>Download All ({completeJobTarget.residentPhotos?.length || 0})</span>
                        </button>
                        <span className="text-[10px] font-semibold text-slate-500 hidden sm:inline">Tap photo to enlarge</span>
                      </div>
                    </div>

                    {completeJobTarget.description && (
                      <div className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-sky-100 font-medium leading-relaxed">
                        <span className="font-bold text-slate-900 block text-[11px] text-sky-900 mb-0.5">Resident Description / Notes:</span>
                        {completeJobTarget.description}
                      </div>
                    )}

                    {completeJobTarget.residentPhotos && completeJobTarget.residentPhotos.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        {completeJobTarget.residentPhotos.map((photo) => {
                          const resolvedSrc = resolveMediaUrl(photo.filePath);
                          return (
                            <a
                              key={photo.id}
                              href={resolvedSrc}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group relative rounded-lg overflow-hidden border border-slate-200 bg-white aspect-square block shadow-2xs hover:shadow-md transition-all cursor-pointer"
                              title="Click to view original photo"
                            >
                              {photo.mediaType === 'VIDEO' ? (
                                <video src={resolvedSrc} controls className="w-full h-full object-cover" />
                              ) : (
                                <img
                                  src={resolvedSrc}
                                  alt={photo.fileName || 'Resident Evidence'}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  onError={(e) => {
                                    if (!e.target.dataset.tried) {
                                      e.target.dataset.tried = 'true';
                                      e.target.src = resolveMediaUrl(photo.filePath);
                                    }
                                  }}
                                />
                              )}
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[10px] font-bold">
                                View Full
                              </div>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* PREVIOUS TECHNICIAN VISITS, PHOTOS, REPORTS & RESCHEDULE HISTORY */}
                {((completeJobTarget.completionReports && completeJobTarget.completionReports.length > 0) ||
                  (completeJobTarget.completionPhotos && completeJobTarget.completionPhotos.length > 0) ||
                  (completeJobTarget.cancellationPhotos && completeJobTarget.cancellationPhotos.length > 0) ||
                  (completeJobTarget.appointmentHistory && completeJobTarget.appointmentHistory.length > 0)) && (
                  <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h4 className="font-extrabold text-[#00204a] text-xs flex items-center gap-1.5">
                        <History size={15} className="text-indigo-700" />
                        Previous Technician Work, Photos &amp; Job History
                      </h4>
                      {completeJobTarget.completionPhotos && completeJobTarget.completionPhotos.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleDownloadAllPhotos(completeJobTarget.completionPhotos)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow-2xs"
                        >
                          <Download size={12} />
                          <span>Download All Prior Photos ({completeJobTarget.completionPhotos.length})</span>
                        </button>
                      )}
                    </div>

                    {/* Per-Visit Reports & Visit Photos */}
                    {completeJobTarget.completionReports && completeJobTarget.completionReports.length > 0 && (
                      <div className="space-y-2.5">
                        {completeJobTarget.completionReports.map((rep, rIdx) => (
                          <div key={`prev-rep-${rep.id || rIdx}`} className="bg-white border border-indigo-200 rounded-xl p-3 space-y-2 shadow-2xs">
                            <div className="flex items-center justify-between flex-wrap gap-1.5 text-[11px]">
                              <span className="font-extrabold text-slate-900">
                                👷 Visit #{completeJobTarget.completionReports.length - rIdx}: {rep.staffName || 'Technician'}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold text-[10px]">
                                  {rep.completionStatus || 'COMPLETED'}
                                </span>
                                {rep.completedAt && (
                                  <span className="text-[10px] text-slate-500 font-semibold">
                                    {new Date(rep.completedAt).toLocaleString()}
                                  </span>
                                )}
                              </div>
                            </div>
                            {rep.workReportSummary && (
                              <p className="text-xs text-slate-800 bg-slate-50 p-2 rounded-lg border border-slate-100 whitespace-pre-wrap">
                                {rep.workReportSummary}
                              </p>
                            )}
                            {rep.photos && rep.photos.length > 0 && (
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                                {rep.photos.map((photo, pIdx) => {
                                  const resolvedSrc = resolveMediaUrl(photo.filePath);
                                  return (
                                    <a
                                      key={photo.id || pIdx}
                                      href={resolvedSrc}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="group relative rounded-lg overflow-hidden border border-slate-200 bg-white aspect-square block shadow-2xs hover:shadow-md transition-all cursor-pointer"
                                      title={`${photo.mediaType || 'PHOTO'} - ${photo.fileName || ''}`}
                                    >
                                      {photo.mediaType === 'VIDEO' ? (
                                        <video src={resolvedSrc} controls className="w-full h-full object-cover" />
                                      ) : (
                                        <img src={resolvedSrc} alt={photo.fileName || 'Visit Photo'} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                                      )}
                                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-bold">
                                        {photo.mediaType || 'PHOTO'}
                                      </span>
                                    </a>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Unlinked completion photos fallback if not grouped under completionReports */}
                    {(!completeJobTarget.completionReports || completeJobTarget.completionReports.length === 0) &&
                      completeJobTarget.completionPhotos && completeJobTarget.completionPhotos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {completeJobTarget.completionPhotos.map((photo, pIdx) => {
                            const resolvedSrc = resolveMediaUrl(photo.filePath);
                            return (
                              <a
                                key={photo.id || pIdx}
                                href={resolvedSrc}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group relative rounded-lg overflow-hidden border border-slate-200 bg-white aspect-square block shadow-2xs hover:shadow-md transition-all cursor-pointer"
                              >
                                <img src={resolvedSrc} alt={photo.fileName || 'Previous Photo'} className="w-full h-full object-cover" />
                              </a>
                            );
                          })}
                        </div>
                      )}

                    {/* Reschedule / Cancellation Proof Photos */}
                    {completeJobTarget.cancellationPhotos && completeJobTarget.cancellationPhotos.length > 0 && (
                      <div className="space-y-1.5 pt-1 border-t border-indigo-200/70">
                        <p className="text-[11px] font-bold text-amber-900">Reschedule / Cancellation Proof Photos ({completeJobTarget.cancellationPhotos.length}):</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {completeJobTarget.cancellationPhotos.map((photo, pIdx) => {
                            const resolvedSrc = resolveMediaUrl(photo.filePath);
                            return (
                              <a
                                key={`cp-${photo.id || pIdx}`}
                                href={resolvedSrc}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="relative rounded-lg overflow-hidden border border-amber-300 bg-white aspect-square block shadow-2xs hover:shadow-md"
                              >
                                <img src={resolvedSrc} alt={photo.fileName || 'Reschedule Proof'} className="w-full h-full object-cover" />
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Stage / Reschedule Log Summary */}
                    {completeJobTarget.appointmentHistory && completeJobTarget.appointmentHistory.length > 0 && (
                      <div className="space-y-1.5 pt-1 border-t border-indigo-200/70 max-h-40 overflow-y-auto">
                        <p className="text-[11px] font-bold text-indigo-950">Stage &amp; Reschedule Timeline ({completeJobTarget.appointmentHistory.length}):</p>
                        {completeJobTarget.appointmentHistory.map((ah, idx) => (
                          <div key={`sah-${ah.id || idx}`} className="bg-white/90 border border-indigo-100 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 flex items-center justify-between gap-2 flex-wrap">
                            <span>
                              <strong className="text-slate-900">{ah.actionType}</strong>: {ah.reason || ah.notes || ''}
                              {(ah.previousDate || ah.newDate) && ` (${ah.previousDate || '—'} → ${ah.newDate || '—'})`}
                              {ah.performedByName ? ` — ${ah.performedByName}` : ''}
                            </span>
                            {ah.timestamp && (
                              <span className="text-[10px] text-slate-400">{new Date(ah.timestamp).toLocaleString()}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* SECTION 1: Work Report */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                    <FileText size={14} className="text-sky-600" /> SECTION 1: Work Report (Required)
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={reportText}
                    onChange={(e) => setReportText(e.target.value)}
                    placeholder="Describe the work completed, issues found, and actions taken..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a]"
                  />
                </div>

                {/* SECTION 2 & 3: Photos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* SECTION 2: Before Photos */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-800">
                        SECTION 2: Before Photos <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      {beforePhotos.length > 0 && (
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded-full">
                          {beforePhotos.length} selected
                        </span>
                      )}
                    </div>

                    {/* Unified Single File Input (Opens Camera or Folder on mobile/desktop) */}
                    <div>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            const selected = Array.from(e.target.files);
                            setBeforePhotos(prev => [...prev, ...selected]);
                            e.target.value = '';
                          }
                        }}
                        className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border file:border-slate-300 file:text-xs file:font-bold file:bg-white file:text-slate-700 hover:file:bg-slate-100 cursor-pointer"
                      />
                    </div>

                    {/* Preview Selected Photos with Names and Thumbnails */}
                    {beforePhotos.length > 0 ? (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold text-slate-700">Attached Photos ({beforePhotos.length}):</p>
                          <button
                            type="button"
                            onClick={() => setBeforePhotos([])}
                            className="text-[10px] text-red-600 hover:underline font-semibold cursor-pointer"
                          >
                            Clear all
                          </button>
                        </div>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {beforePhotos.map((file, idx) => (
                            <FileThumbnailPreview
                              key={`${file.name}-${file.size}-${idx}`}
                              file={file}
                              onRemove={() => setBeforePhotos(prev => prev.filter((_, i) => i !== idx))}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-400">Optional: Click Choose Files to take photo or pick from folder.</p>
                    )}
                  </div>

                  {/* SECTION 3: After Photos * Required */}
                  <div className={`p-3 rounded-xl space-y-2.5 border transition-colors ${
                    afterPhotos.length > 0 ? 'bg-emerald-50/40 border-emerald-300' : 'bg-red-50/30 border-red-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-red-700">
                        SECTION 3: After Photos <span className="text-red-500">* Required</span>
                      </label>
                      {afterPhotos.length > 0 && (
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                          ✓ {afterPhotos.length} selected
                        </span>
                      )}
                    </div>

                    {/* Unified Single File Input (Opens Camera or Folder on mobile/desktop) */}
                    <div>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            const selected = Array.from(e.target.files);
                            setAfterPhotos(prev => [...prev, ...selected]);
                            e.target.value = '';
                          }
                        }}
                        className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border file:border-emerald-400 file:text-xs file:font-bold file:bg-white file:text-emerald-800 hover:file:bg-emerald-50 cursor-pointer"
                      />
                    </div>

                    {/* Preview Selected Photos with Names and Thumbnails */}
                    {afterPhotos.length > 0 ? (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold text-emerald-800">Attached After Photos ({afterPhotos.length}):</p>
                          <button
                            type="button"
                            onClick={() => setAfterPhotos([])}
                            className="text-[10px] text-red-600 hover:underline font-semibold cursor-pointer"
                          >
                            Clear all
                          </button>
                        </div>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {afterPhotos.map((file, idx) => (
                            <FileThumbnailPreview
                              key={`${file.name}-${file.size}-${idx}`}
                              file={file}
                              onRemove={() => setAfterPhotos(prev => prev.filter((_, i) => i !== idx))}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-[10px] text-red-600 font-medium">
                        At least 1 after-photo is mandatory to complete this job.
                      </p>
                    )}
                  </div>
                </div>

                {/* SECTION 4: Materials */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Wrench size={14} className="text-amber-600" /> SECTION 4: Were any materials used?
                  </p>
                  {/* YES / NO Toggle */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => { setMaterialsUsed(true); }}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        materialsUsed === true
                          ? 'bg-amber-500 text-white border-amber-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300'
                      }`}
                    >
                      ✅ YES — Materials Used
                    </button>
                    <button
                      type="button"
                      onClick={() => { setMaterialsUsed(false); setMaterials([]); }}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        materialsUsed === false
                          ? 'bg-slate-700 text-white border-slate-800'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      ❌ NO — No Materials Used
                    </button>
                  </div>

                  {/* Material rows — shown only when YES */}
                  {materialsUsed === true && (
                    <>
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] text-slate-500 font-semibold">Enter materials used (Description & Price):</p>
                        <button
                          type="button"
                          onClick={() => setMaterials([...materials, { material_name: '', price: '' }])}
                          className="text-[11px] bg-amber-100 text-amber-900 font-bold px-2.5 py-1 rounded-lg hover:bg-amber-200 cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
                        >
                          + Add Material
                        </button>
                      </div>

                      {materials.map((m, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
                          <div className="flex-1">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Material Description *</label>
                            <input
                              type="text"
                              placeholder="e.g. 22mm Copper Pipe, Silicone Sealant, Brass Fitting"
                              value={m.material_name}
                              onChange={e => {
                                const nm = [...materials];
                                nm[idx].material_name = e.target.value;
                                setMaterials(nm);
                              }}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:bg-white focus:outline-none focus:border-[#00204a]"
                              required
                            />
                          </div>

                          <div className="w-full sm:w-32">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Price (£) *</label>
                            <input
                              type="number"
                              placeholder="0.00"
                              value={m.price !== undefined ? m.price : (m.unit_cost !== undefined ? m.unit_cost : '')}
                              min="0"
                              step="0.01"
                              onChange={e => {
                                const nm = [...materials];
                                nm[idx].price = e.target.value;
                                nm[idx].unit_cost = e.target.value;
                                setMaterials(nm);
                              }}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-mono font-bold focus:bg-white focus:outline-none focus:border-[#00204a]"
                              required
                            />
                          </div>

                          <div className="pt-2 sm:pt-4 flex justify-end">
                            <button
                              type="button"
                              onClick={() => setMaterials(materials.filter((_, i) => i !== idx))}
                              className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 transition-colors cursor-pointer"
                              title="Remove material"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        </div>
                      ))}

                      {materials.length > 0 && (
                        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs font-bold text-amber-950">
                          <span>Total Materials Cost:</span>
                          <span className="font-mono text-sm">
                            £{materials.reduce((acc, curr) => acc + (parseFloat(curr.price || curr.unit_cost) || 0), 0).toFixed(2)}
                          </span>
                        </div>
                      )}

                      {materials.length === 0 && (
                        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2 font-semibold">
                          ⚠ You selected YES — please click "+ Add Material" to enter description and price.
                        </p>
                      )}
                    </>
                  )}

                  {materialsUsed === false && (
                    <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-2 font-semibold">
                      ✓ No materials will be recorded for this job.
                    </p>
                  )}

                  {/* Receipts — shown only when YES */}
                  {materialsUsed === true && (
                    <div className="mt-2 pt-2 border-t border-slate-200">
                      <label className="block text-[11px] font-bold text-slate-800 mb-1">Receipts for Materials</label>
                      <input type="file" multiple accept="image/*,.pdf" onChange={e => setReceipts(Array.from(e.target.files))} className="text-xs" />
                      {receipts.length > 0 && <p className="text-[10px] text-slate-500 mt-1">{receipts.length} receipt(s) selected</p>}
                    </div>
                  )}
                </div>
              </div>

              {/* SECTION 5: Submit & Actions */}
              <div className="p-5 bg-gray-50 border-t border-slate-200 rounded-b-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setCompleteJobTarget(null)} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 bg-slate-100 transition-colors cursor-pointer border border-slate-300">
                    Cancel
                  </button>
                  {!isTechnicianUser && (
                    <button
                      type="button"
                      onClick={handleRescheduleDueToTenant}
                      disabled={submitting}
                      className="px-4 py-2.5 rounded-xl text-xs font-black text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                      title="Move job back into Jobs Waiting Booking so tenant can reschedule"
                    >
                      <RefreshCw size={13} className={submitting ? 'animate-spin' : ''} /> Reschedule due to tenant
                    </button>
                  )}
                </div>

                {completeError && (
                  <div className="w-full p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start gap-2">
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>{completeError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2 justify-end">
                  {afterPhotos.length === 0 && (
                    <span className="text-[11px] font-bold text-red-600 flex items-center gap-1 bg-red-50 border border-red-200 px-2.5 py-1 rounded-lg">
                      <Camera size={12} /> After-Photos Mandatory
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`px-6 py-2.5 rounded-xl font-bold text-white text-xs shadow-lg transition-all flex items-center gap-2 ${
                      afterPhotos.length > 0 && !submitting
                        ? 'bg-emerald-600 hover:bg-emerald-700 cursor-pointer shadow-emerald-600/20'
                        : 'bg-amber-600 hover:bg-amber-700 cursor-pointer shadow-amber-600/20'
                    }`}
                  >
                    {submitting ? (
                      <><Loader2 size={15} className="animate-spin" /> Finalizing...</>
                    ) : afterPhotos.length === 0 ? (
                      <><Camera size={15} /> Complete Job (Photo Required)</>
                    ) : (
                      <><CheckCircle2 size={15} /> Complete Job</>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
      
      {/* CANCEL / RESCHEDULE MODAL */}
      {cancelJobTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full shadow-2xl text-slate-800 flex flex-col max-h-[90vh] sm:max-h-[85vh]"
          >
            <div className="flex items-start justify-between border-b border-slate-100 p-5 shrink-0">
              <div>
                <h3 className="text-xl font-black text-red-700 mt-1 flex items-center gap-2">
                  <AlertCircle size={20} /> Reschedule / Cancel
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Job #{cancelJobTarget.id} • Scheduled: {cancelJobTarget.scheduledDate || 'Pending'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelJobTarget(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-5">
              {/* 48-Hour UI Check */}
              {(() => {
                let inside48 = false;
                if (cancelJobTarget.scheduledDate && cancelJobTarget.scheduledTimeSlot) {
                  const parts = cancelJobTarget.scheduledTimeSlot.split('-');
                  const startTime = parts[0].trim();
                  const d = new Date(`${cancelJobTarget.scheduledDate}T${startTime}:00`);
                  if (!isNaN(d.getTime())) {
                    const diff = d.getTime() - new Date().getTime();
                    if (diff > 0 && diff <= 172800000) inside48 = true;
                  }
                }
                return (
                  <div className="space-y-4">
                    {inside48 && (
                      <div className="bg-amber-50 border border-amber-200 text-amber-900 p-2.5 rounded-xl text-xs font-semibold">
                        Notice: This job is within 48 hours of appointment. If the tenant is not home or requested a reschedule, please record the reason below so the office and tenant are notified.
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-2">Why are you rescheduling / cancelling?</label>
                      <div className="grid grid-cols-2 gap-3">
                        <label className={`border rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer transition-colors ${cancelType === 'TENANT_CANCELLED' ? 'border-purple-600 bg-purple-50 text-purple-800' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}>
                          <input type="radio" name="cancelType" value="TENANT_CANCELLED" className="hidden" checked={cancelType === 'TENANT_CANCELLED'} onChange={(e) => setCancelType(e.target.value)} />
                          <User size={20} className="mb-1" />
                          <span className="text-[11px] font-bold uppercase tracking-wider text-center">Tenant Reschedule Request</span>
                        </label>
                        <label className={`border rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer transition-colors ${cancelType === 'TECHNICIAN_CANCELLED' ? 'border-red-600 bg-red-50 text-red-800' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}>
                          <input type="radio" name="cancelType" value="TECHNICIAN_CANCELLED" className="hidden" checked={cancelType === 'TECHNICIAN_CANCELLED'} onChange={(e) => setCancelType(e.target.value)} />
                          <Wrench size={20} className="mb-1" />
                          <span className="text-[11px] font-bold uppercase tracking-wider text-center">Technician / Office Issue</span>
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        Reschedule Reason *
                      </label>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {[
                          'Tenant not home / No access',
                          'Tenant requested reschedule',
                          'Tenant unwell / Emergency',
                          'Parts required / Revisit needed',
                          'Vehicle / Traffic delay'
                        ].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setCancelReason(preset)}
                            className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                              cancelReason === preset
                                ? 'bg-amber-100 text-amber-950 border-amber-400 font-bold'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <input type="text" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Select above or type custom reason..." className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-red-600" />
                    </div>
                    {cancelType === 'TENANT_CANCELLED' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1">Proof Upload (Optional)</label>
                        <input type="file" accept="image/*" onChange={(e) => setCancelProof(e.target.files[0] || null)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none" />
                        <p className="text-[10px] text-slate-500 mt-1">Upload SMS screenshot or WhatsApp message</p>
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">Additional Notes (Optional)</label>
                      <textarea rows={2} value={cancelNotes} onChange={(e) => setCancelNotes(e.target.value)} placeholder="Provide any extra details for the office team..." className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-red-600" />
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="p-5 bg-slate-50 border-t border-slate-100 rounded-b-2xl flex items-center justify-between gap-3 shrink-0">
              <button type="button" onClick={() => setCancelJobTarget(null)} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 bg-slate-100 border border-slate-300 cursor-pointer">
                Close
              </button>
              {(() => {
                let inside48 = false;
                if (cancelJobTarget.scheduledDate && cancelJobTarget.scheduledTimeSlot) {
                  const parts = cancelJobTarget.scheduledTimeSlot.split('-');
                  const startTime = parts[0].trim();
                  const d = new Date(`${cancelJobTarget.scheduledDate}T${startTime}:00`);
                  if (!isNaN(d.getTime())) {
                    const diff = d.getTime() - new Date().getTime();
                    if (diff <= 172800000) inside48 = true;
                  }
                }
                return (
                  <button type="button" disabled={submitting || inside48} onClick={handleCancelJob} className="px-5 py-2.5 rounded-xl font-bold text-white text-xs bg-red-600 hover:bg-red-700 shadow-lg transition-all cursor-pointer flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                    {submitting ? <><Loader2 size={15} className="animate-spin" /> Submitting...</> : 'Submit Cancellation'}
                  </button>
                );
              })()}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
