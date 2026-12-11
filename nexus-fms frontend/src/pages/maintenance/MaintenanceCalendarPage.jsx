import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar as CalendarIcon, Clock, Filter, User, ChevronLeft, ChevronRight,
  CheckCircle2, MapPin, Eye, Search, Sparkles, Phone, Wrench, RefreshCw,
  Upload, Camera, Check, ExternalLink, AlertCircle, FileText, X,
  Edit3, Save, RotateCcw, Image as ImageIcon, Download, Bell, Loader2
} from 'lucide-react';
import { calendarService } from '../../services/calendarService';
import { staffService } from '../../services/staffService';
import { jobService } from '../../services/jobService';
import { staffPortalService } from '../../services/staffPortalService';
import { resolveMediaUrl } from '../../utils/mediaResolver';
import { useAuth } from '../../hooks/useAuth';
import FormModal from '../../components/modals/FormModal';
import JobTasksEditor, { initTaskBoxesFromJob, normalizeTaskBoxesForSubmit, tasksToDescriptionText } from '../../components/forms/JobTasksEditor';
import MultiPhoneEditor, { initPhonesFromRecord, normalizePhonesForSubmit } from '../../components/forms/MultiPhoneEditor';
import { slideInBottom } from '../../utils/motionVariants';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import JobHistoryTimeline from '../../components/maintenance/JobHistoryTimeline';
import StaffNotesHistoryList, { StaffNotesHeader } from '../../components/common/StaffNotesHistoryList';
import { parseTimeSlotHours, getEffectiveDurationHours } from '../../utils/durationSlot';

const TIME_SLOTS = [
  '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Helper to normalize any date to YYYY-MM-DD (Strict Date String preservation)
const normalizeDateStr = (d) => {
  if (!d) return null;
  if (typeof d === 'string') {
    const match = d.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const dateObj = new Date(d);
  if (isNaN(dateObj.getTime())) {
    const match = String(d).match(/(\d{4})-(\d{2})-(\d{2})/);
    return match ? match[0] : null;
  }
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// Shared slot parser imported from ../../utils/durationSlot

// Helper to compute non-overlapping lanes (sub-rows) for timeline jobs
const layoutTimelineJobs = (jobsList) => {
  if (!Array.isArray(jobsList) || jobsList.length === 0) {
    return { positionedJobs: [], totalLanes: 1 };
  }

  const prepared = jobsList.map((job) => {
    const { startHour, startMinute, durationHours } = parseTimeSlotHours(job.scheduledTimeSlot, job.durationHours || 1.5);
    const startTime = Math.max(8, Math.min(18, startHour + (startMinute / 60)));
    const endTime = Math.max(startTime + 0.5, Math.min(18.5, startTime + durationHours));
    const rawLeft = ((startTime - 8) / 10) * 100;
    const rawWidth = (durationHours / 10) * 100;
    const leftPercent = Math.max(0, Math.min(92, rawLeft));
    const widthPercent = Math.max(8, Math.min(100 - leftPercent, rawWidth));

    return {
      ...job,
      startHour,
      startMinute,
      durationHours,
      startTime,
      endTime,
      leftPercent,
      widthPercent,
    };
  });

  // Sort jobs by start time ascending, then longer duration first
  prepared.sort((a, b) => a.startTime - b.startTime || b.durationHours - a.durationHours || a.id - b.id);

  const laneEndTimes = [];
  const positionedJobs = prepared.map((job) => {
    let placedLane = -1;
    for (let i = 0; i < laneEndTimes.length; i++) {
      // 0.05h buffer (~3 mins) so touching jobs don't collide
      if (laneEndTimes[i] <= job.startTime + 0.05) {
        placedLane = i;
        laneEndTimes[i] = job.endTime;
        break;
      }
    }
    if (placedLane === -1) {
      placedLane = laneEndTimes.length;
      laneEndTimes.push(job.endTime);
    }
    return {
      ...job,
      lane: placedLane,
    };
  });

  return {
    positionedJobs,
    totalLanes: Math.max(1, laneEndTimes.length),
  };
};

export default function MaintenanceCalendarPage() {
  const { user } = useAuth();
  const [staffList, setStaffList] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Navigation State
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const getTodayDateStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const [selectedDateStr, setSelectedDateStr] = useState(getTodayDateStr());

  // Detect if logged-in user is strictly a Technician/Staff
  const isTechnician =
    user?.roleKey === 'maintenance-staff' ||
    user?.roleKey === 'operations-staff' ||
    (user?.role === 'MAINTENANCE_STAFF');

  // Technicians default to 'daily' view for immediate day's task clarity; admins default to 'timeline'
  const [viewMode, setViewMode] = useState(isTechnician ? 'daily' : 'timeline');
  const [selectedStaffId, setSelectedStaffId] = useState('ALL');
  const [selectedJob, setSelectedJob] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Drag-and-Drop Scheduling State (for moving jobs between contractors and times)
  const [draggingJob, setDraggingJob] = useState(null);
  const [dragOverTarget, setDragOverTarget] = useState(null);
  const [dragMoving, setDragMoving] = useState(false);
  const [calendarToast, setCalendarToast] = useState(null);

  const showCalendarToast = (msg, type = 'success') => {
    setCalendarToast({ msg, type });
    setTimeout(() => setCalendarToast(null), 3500);
  };

  // Drag and drop handlers
  const handleDragStart = (e, job) => {
    e.stopPropagation();
    setDraggingJob(job);
    try {
      e.dataTransfer.setData('text/plain', String(job.id));
      e.dataTransfer.effectAllowed = 'move';
    } catch {
      // ignore
    }
  };

  const handleDragEnd = () => {
    setDraggingJob(null);
    setDragOverTarget(null);
  };

  const handleTimelineDragOver = (e, staff) => {
    e.preventDefault();
    try {
      e.dataTransfer.dropEffect = 'move';
    } catch {
      // ignore
    }
    if (!draggingJob) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const dropX = e.clientX - rect.left;
    const percent = Math.max(0, Math.min(1, dropX / rect.width));

    // Timeline spans 08:00 to 18:00 (10 hours total)
    const hourDecimal = 8 + (percent * 10);
    const rawMinutes = (hourDecimal - Math.floor(hourDecimal)) * 60;
    let snappedMinutes = Math.round(rawMinutes / 30) * 30;
    let snappedHour = Math.floor(hourDecimal);
    if (snappedMinutes >= 60) {
      snappedHour += 1;
      snappedMinutes = 0;
    }
    snappedHour = Math.max(8, Math.min(17, snappedHour));

    const duration = parseFloat(draggingJob.durationHours || 1.5);
    const startStr = `${String(snappedHour).padStart(2, '0')}:${String(snappedMinutes).padStart(2, '0')}`;

    const endDecimal = snappedHour + (snappedMinutes / 60) + duration;
    let endHour = Math.floor(endDecimal);
    let endMinutes = Math.round((endDecimal - endHour) * 60);
    if (endMinutes >= 60) {
      endHour += 1;
      endMinutes = 0;
    }
    const endStr = `${String(endHour).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
    const previewTimeSlot = `${startStr} - ${endStr}`;

    const rawLeft = ((snappedHour + (snappedMinutes / 60) - 8) / 10) * 100;
    const rawWidth = (duration / 10) * 100;
    const leftPercent = Math.max(0, Math.min(92, rawLeft));
    const widthPercent = Math.max(8, Math.min(100 - leftPercent, rawWidth));

    setDragOverTarget({
      staffId: staff ? staff.id : 'UNASSIGNED',
      staffName: staff ? staff.name : 'Unassigned',
      leftPercent,
      widthPercent,
      previewTimeSlot,
      snappedHour,
      snappedMinutes,
      newTimeSlot: previewTimeSlot,
    });
  };

  const handleTimelineDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverTarget(null);
    }
  };

  const handleTimelineDrop = async (e, staff) => {
    e.preventDefault();
    if (!draggingJob) return;

    const currentTarget = dragOverTarget;
    const targetStaffId = staff?.id ? Number(String(staff.id).replace(/^(stf-|usr-)/, '')) : null;
    const newSlot = currentTarget?.newTimeSlot || draggingJob.scheduledTimeSlot;

    const prevStaffId = draggingJob.assignedStaffId ? Number(String(draggingJob.assignedStaffId).replace(/^(stf-|usr-)/, '')) : null;

    const movingJob = draggingJob;
    setDraggingJob(null);
    setDragOverTarget(null);

    // If neither staff nor time changed, do nothing
    if (prevStaffId === targetStaffId && movingJob.scheduledTimeSlot === newSlot) {
      return;
    }

    setDragMoving(true);
    const staffName = staff?.name || 'Technician';
    showCalendarToast(`Moving #${movingJob.id} to ${staffName} (${newSlot})...`, 'info');

    const existingStaffIds = Array.isArray(movingJob.assignedStaffIds)
      ? movingJob.assignedStaffIds
          .map(id => Number(String(id).replace(/^(stf-|usr-)/, '')))
          .filter(n => !isNaN(n) && n > 0)
      : (prevStaffId ? [prevStaffId] : []);

    let nextStaffIds = targetStaffId ? [targetStaffId] : [];
    if (existingStaffIds.length > 1 && targetStaffId) {
      if (prevStaffId === targetStaffId) {
        // Time-only drag on a multi-contractor job: preserve all co-assigned technicians
        nextStaffIds = existingStaffIds;
      } else {
        // Moved to another technician row: replace old primary with new target while preserving co-assigned team
        nextStaffIds = Array.from(new Set([targetStaffId, ...existingStaffIds.filter(id => id !== prevStaffId)]));
      }
    }

    const movePayload = {
      assignedStaffId: targetStaffId,
      assignedStaffIds: nextStaffIds,
      scheduledTimeSlot: newSlot,
      scheduledDate: selectedDateStr,
      section: movingJob.section || 'Jobs',
    };

    try {
      await jobService.updateJobStatus(movingJob.id, movePayload);
      showCalendarToast(`✓ Job successfully moved to ${staffName} (${newSlot})!`, 'success');
      await loadCalendarData();
    } catch (err) {
      // Technician already has another job at this date/time — confirm before overlapping
      // instead of silently either blocking the move or double-booking them.
      if (err.response?.status === 409 && err.response?.data?.overlapWarning) {
        const proceed = window.confirm(`⚠️ ${err.response.data.message}\n\nDo you still want to overlap?`);
        if (proceed) {
          try {
            await jobService.updateJobStatus(movingJob.id, { ...movePayload, force_override: true });
            showCalendarToast(`✓ Job moved to ${staffName} (${newSlot}) — overlap confirmed.`, 'success');
            await loadCalendarData();
          } catch (retryErr) {
            showCalendarToast(retryErr.response?.data?.message || retryErr.message || 'Failed to move job', 'error');
          }
        } else {
          showCalendarToast('Move cancelled — technician already booked at this time.', 'info');
        }
      } else {
        showCalendarToast(err.response?.data?.message || err.message || 'Failed to move job', 'error');
      }
    } finally {
      setDragMoving(false);
    }
  };

  // Contractor On-Site Modal Actions State (Photo Upload & Job Completion)
  const [modalPhotos, setModalPhotos] = useState([]);
  const [modalReportText, setModalReportText] = useState('');
  const [modalHoursSpent, setModalHoursSpent] = useState('1.5');
  const [modalUploading, setModalUploading] = useState(false);
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [modalSuccessMsg, setModalSuccessMsg] = useState('');
  const [modalErrorMsg, setModalErrorMsg] = useState('');
  const [failedModalPhotos, setFailedModalPhotos] = useState({});

  // Work Order Edit Mode State
  const [isEditingJob, setIsEditingJob] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    address: '',
    tenantName: '',
    contactPhone: '',
    contactPhones: [{ name: '', phone: '' }],
    contactEmail: '',
    description: '',
    jobTasks: [{ id: 'task-1', text: '', completed: false }],
    scheduledDate: '',
    scheduledTimeSlot: '',
    durationHours: 1.5,
    assignedStaffId: '',
    priority: 'NORMAL',
    section: 'Jobs',
  });

  const openJobModal = useCallback(async (job, startInEditMode = false) => {
    setSelectedJob(job);
    setIsEditingJob(Boolean(startInEditMode));
    setModalPhotos([]);
    setFailedModalPhotos({});
    // Keep new-visit report input empty for active/reassigned jobs so prior technician reports
    // (shown separately in JobHistoryTimeline above) are never accidentally resubmitted as a new visit.
    const isAlreadyFinished = ['Completed Jobs', 'Invoiced', 'Invoice'].includes(job.section || job.pipeline_stage);
    const rawReport = job.workReport || job.completionReport || '';
    const cleanReport = typeof rawReport === 'string' ? rawReport : (rawReport?.summary || rawReport?.work_report_summary || rawReport?.notes || '');
    setModalReportText(isAlreadyFinished ? cleanReport : '');
    setModalHoursSpent(String(job.durationHours || '1.5'));
    setModalSuccessMsg('');
    setModalErrorMsg('');
    setEditForm({
      title: job.title || '',
      address: job.address || '',
      tenantName: job.tenantName || '',
      contactPhone: job.contactPhone || '',
      contactPhones: initPhonesFromRecord(job.contactPhone, job.contactPhones),
      contactEmail: job.contactEmail || '',
      description: job.description || '',
      jobTasks: initTaskBoxesFromJob(job),
      scheduledDate: job.scheduledDate || '',
      scheduledTimeSlot: job.scheduledTimeSlot || '09:00 - 10:30',
      durationHours: getEffectiveDurationHours(job.scheduledTimeSlot, job.durationHours || 1.5),
      assignedStaffId: job.assignedStaffId || '',
      priority: job.priority || 'NORMAL',
      section: job.section || 'Jobs',
    });

    try {
      const [fullResSettled, histResSettled] = await Promise.allSettled([
        jobService.getJobById(job.id),
        jobService.getJobHistory(job.id),
      ]);
      const fullRes = fullResSettled.status === 'fulfilled' ? fullResSettled.value : null;
      const histRes = histResSettled.status === 'fulfilled' ? histResSettled.value : null;
      const full = fullRes?.data || null;
      const timeline = histRes?.timeline || histRes?.data?.timeline || [];
      if (full) {
        const isFullFinished = ['Completed Jobs', 'Invoiced', 'Invoice'].includes(full.section || full.pipeline_stage || job.section);
        const rawFullReport = full.workReport || full.completionReport || full.work_report || '';
        const cleanFullReport = typeof rawFullReport === 'string' ? rawFullReport : (rawFullReport?.summary || rawFullReport?.work_report_summary || rawFullReport?.notes || '');
        if (isFullFinished && cleanFullReport) setModalReportText(cleanFullReport);
        setSelectedJob(prev => ({
          ...prev,
          ...full,
          jobTimeline: timeline,
          attachedPhotos: [
            ...(full.customerPhotos || []),
            ...(full.completionPhotos || []),
            ...(full.cancellationPhotos || []),
            ...(full.residentPhotos || []),
            ...(full.photoUrls || []).map(url => ({ file_path: url, file_name: 'Photo' })),
          ],
        }));
        setEditForm(prev => ({
          ...prev,
          contactPhone: full.contactPhone || prev.contactPhone,
          contactPhones: initPhonesFromRecord(full.contactPhone || prev.contactPhone, full.contactPhones),
          description: full.description || prev.description,
          jobTasks: initTaskBoxesFromJob(full),
        }));
      } else if (timeline.length > 0) {
        setSelectedJob(prev => ({ ...prev, jobTimeline: timeline }));
      }
    } catch (err) {
      console.warn('Could not load detailed photos for job:', err);
    }
  }, []);

  const handleDownloadAllPhotos = async (photos) => {
    if (!photos || photos.length === 0) return;
    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      const rawUrl = photo.file_path || photo.filePath || (typeof photo === 'string' ? photo : '');
      if (!rawUrl) continue;
      const fullUrl = resolveMediaUrl(rawUrl);
      const filename = photo.file_name || photo.fileName || `work_order_photo_${i + 1}.jpg`;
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

  const handleSaveEditJob = async () => {
    if (!selectedJob) return;
    if (!editForm.title.trim()) {
      setModalErrorMsg('Job title cannot be empty.');
      return;
    }
    setIsSavingEdit(true);
    setModalErrorMsg('');
    setModalSuccessMsg('');
    try {
      const { primaryPhone, contactPhones } = normalizePhonesForSubmit(editForm.contactPhones);
      const cleanTasks = normalizeTaskBoxesForSubmit(editForm.jobTasks);
      const derivedDescription = cleanTasks.length > 0 ? tasksToDescriptionText(cleanTasks) : editForm.description?.trim();
      const nextStaffId = editForm.assignedStaffId ? Number(String(editForm.assignedStaffId).replace(/^(stf-|usr-)/, '')) : null;
      const prevPrimaryId = selectedJob.assignedStaffId ? Number(String(selectedJob.assignedStaffId).replace(/^(stf-|usr-)/, '')) : null;
      const existingMultiIds = Array.isArray(selectedJob.assignedStaffIds)
        ? selectedJob.assignedStaffIds
            .map(id => Number(String(id).replace(/^(stf-|usr-)/, '')))
            .filter(n => !isNaN(n) && n > 0)
        : [];
      let nextStaffIds = nextStaffId ? [nextStaffId] : [];
      if (existingMultiIds.length > 1 && nextStaffId) {
        if (nextStaffId === prevPrimaryId) {
          nextStaffIds = existingMultiIds;
        } else {
          nextStaffIds = Array.from(new Set([nextStaffId, ...existingMultiIds.filter(id => id !== prevPrimaryId)]));
        }
      }
      const preserveMultiFlag = Boolean(
        (selectedJob.requiresMultipleContractors || selectedJob.requires_multiple_contractors) && nextStaffIds.length > 1
      );
      const payload = {
        title: editForm.title.trim(),
        property_address: editForm.address.trim(),
        resident_name: editForm.tenantName?.trim() || undefined,
        contact_phone: (primaryPhone || editForm.contactPhone?.trim()) || undefined,
        contact_phones: contactPhones,
        contactPhones,
        contact_email: editForm.contactEmail?.trim() || undefined,
        description: derivedDescription || undefined,
        job_tasks: cleanTasks,
        jobTasks: cleanTasks,
        duration_hours: parseFloat(editForm.durationHours) || 1.5,
        priority: editForm.priority || 'NORMAL',
        pipeline_stage: editForm.section || 'Jobs',
        assigned_staff_id: nextStaffId,
        assigned_staff_ids: nextStaffIds,
        requires_multiple_contractors: preserveMultiFlag,
        scheduled_date: editForm.scheduledDate || null,
        scheduled_time_slot: editForm.scheduledTimeSlot || null,
      };

      try {
        await jobService.updateJobStatus(selectedJob.id, payload);
      } catch (err) {
        // Technician already has another job at this date/time — confirm before overlapping.
        if (err.response?.status === 409 && err.response?.data?.overlapWarning) {
          const proceed = window.confirm(`⚠️ ${err.response.data.message}\n\nDo you still want to overlap?`);
          if (!proceed) {
            setModalErrorMsg('Save cancelled — technician already booked at this time.');
            setIsSavingEdit(false);
            return;
          }
          await jobService.updateJobStatus(selectedJob.id, { ...payload, force_override: true });
        } else {
          throw err;
        }
      }

      setModalSuccessMsg('✓ Work order updated successfully!');

      const assignedObj = staffList.find(s => {
        const sId = Number(String(s.id || s.profileId).replace(/^(stf-|usr-)/, ''));
        return sId === payload.assigned_staff_id;
      });

      setSelectedJob(prev => ({
        ...prev,
        ...payload,
        address: payload.property_address,
        tenantName: payload.resident_name || prev?.tenantName,
        contactPhone: payload.contact_phone || prev?.contactPhone,
        contactPhones: payload.contactPhones,
        jobTasks: payload.jobTasks,
        description: payload.description || prev?.description,
        assignedStaffName: assignedObj ? assignedObj.name : null,
        assignedStaffNames: assignedObj ? [assignedObj.name] : [],
        assignedStaffId: payload.assigned_staff_id,
        assignedStaffIds: payload.assigned_staff_ids,
        assignedStaffCode: assignedObj ? (assignedObj.staffCode || prev?.assignedStaffCode) : null,
        scheduledDate: payload.scheduled_date,
        scheduledTimeSlot: payload.scheduled_time_slot,
        section: payload.pipeline_stage,
      }));

      await loadCalendarData();
      setIsEditingJob(false);
    } catch (err) {
      setModalErrorMsg(`Failed to save work order: ${err.response?.data?.message || err.message}`);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleModalPhotoUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !selectedJob) return;
    setModalUploading(true);
    setModalErrorMsg('');
    setModalSuccessMsg('');
    try {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append('photos', files[i]);
      }
      const res = await staffPortalService.uploadProofPhotos(selectedJob.id, formData);
      setModalSuccessMsg(`✓ Successfully uploaded ${res.count || files.length} photo(s)!`);
      // Re-fetch job details to display newly uploaded photos instantly for both contractor & office
      try {
        const updated = await jobService.getJobById(selectedJob.id);
        if (updated?.data) {
          const full = updated.data;
          setSelectedJob(prev => ({
            ...prev,
            ...full,
            attachedPhotos: [
              ...(full.customerPhotos || []),
              ...(full.completionPhotos || []),
              ...(full.residentPhotos || []),
              ...(full.photoUrls || []).map(url => ({ file_path: url, file_name: 'Photo' })),
            ],
          }));
        }
      } catch {}
      await loadCalendarData();
    } catch (err) {
      setModalErrorMsg(`Photo upload failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setModalUploading(false);
      e.target.value = '';
    }
  };

  const [remindingContractor, setRemindingContractor] = useState(false);
  const [calStaffNotesDraft, setCalStaffNotesDraft] = useState('');
  const [calPartStatusDraft, setCalPartStatusDraft] = useState('');
  const [calPartItemDraft, setCalPartItemDraft] = useState('');
  const [savingCalExtras, setSavingCalExtras] = useState(false);

  useEffect(() => {
    if (selectedJob) {
      setCalStaffNotesDraft('');
      setCalPartStatusDraft(selectedJob.partOrderStatus || '');
      setCalPartItemDraft(selectedJob.partOrderItem || '');
    }
  }, [selectedJob?.id]);

  const handleSaveCalExtras = async () => {
    if (!selectedJob || savingCalExtras) return;
    setSavingCalExtras(true);
    try {
      const payload = {
        partOrderStatus: calPartStatusDraft || null,
        partOrderItem: calPartItemDraft.trim() || null,
      };
      if (calStaffNotesDraft.trim()) {
        payload.appendStaffNote = calStaffNotesDraft.trim();
      }
      const res = await jobService.updateJobStatus(selectedJob.id, payload);
      const updatedJob = res?.data;
      setSelectedJob(prev => prev ? {
        ...prev,
        partOrderStatus: payload.partOrderStatus,
        partOrderItem: payload.partOrderItem,
        ...(updatedJob?.staffNotesHistory ? { staffNotesHistory: updatedJob.staffNotesHistory } : {}),
        ...(updatedJob?.staffNotes !== undefined ? { staffNotes: updatedJob.staffNotes } : {}),
      } : prev);
      setCalStaffNotesDraft('');
      setModalSuccessMsg('✓ Staff note & parts status saved.');
      await loadCalendarData();
    } catch (err) {
      setModalErrorMsg(`Save failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setSavingCalExtras(false);
    }
  };

  const handleRemindContractor = async (jobId) => {
    if (!jobId) return;
    try {
      setRemindingContractor(true);
      const res = await jobService.remindContractor(jobId);
      showCalendarToast(res.message || '✓ Daily reminder active. SMS sent to contractor.', 'success');
      await loadCalendarData();
    } catch (err) {
      showCalendarToast(`⚠️ Reminder Failed: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setRemindingContractor(false);
    }
  };

  // Interactive Checklist Toggle inside Calendar Job Modal (Technicians, Office Team & Admin)
  const [togglingTaskId, setTogglingTaskId] = useState(null);
  const handleToggleCalendarJobTask = async (taskId, taskIdx) => {
    if (!selectedJob || !Array.isArray(selectedJob.jobTasks)) return;
    const prevTasks = selectedJob.jobTasks;
    const updatedTasks = prevTasks.map((t, idx) => {
      const match = taskId !== undefined && taskId !== null
        ? String(t.id) === String(taskId)
        : idx === taskIdx;
      return match
        ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null }
        : t;
    });

    setSelectedJob((prev) => (prev && prev.id === selectedJob.id ? { ...prev, jobTasks: updatedTasks } : prev));
    setEditForm((prev) => ({ ...prev, jobTasks: updatedTasks }));
    setTogglingTaskId(taskId ?? taskIdx);

    try {
      await jobService.updateJobTasks(selectedJob.id, updatedTasks);
    } catch (err) {
      setSelectedJob((prev) => (prev && prev.id === selectedJob.id ? { ...prev, jobTasks: prevTasks } : prev));
      setEditForm((prev) => ({ ...prev, jobTasks: prevTasks }));
      setModalErrorMsg(`Failed to update checklist item: ${err?.response?.data?.message || err?.message || 'Please try again'}`);
    } finally {
      setTogglingTaskId(null);
    }
  };

  // In-App Reschedule Due to Tenant Modal State (No browser window.prompt popup)
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [rescheduleReason, setRescheduleReason] = useState('Tenant not home / No access');
  const [rescheduleNotes, setRescheduleNotes] = useState('');
  const [rescheduling, setRescheduling] = useState(false);

  const handleModalRescheduleDueToTenant = () => {
    if (!selectedJob) return;
    setRescheduleReason('Tenant not home / No access');
    setRescheduleNotes('');
    setRescheduleModalOpen(true);
  };

  const handleConfirmRescheduleDueToTenant = async () => {
    if (!selectedJob) return;
    setRescheduling(true);
    setModalErrorMsg('');
    setModalSuccessMsg('');
    try {
      const finalReason = rescheduleNotes.trim()
        ? `${rescheduleReason} - ${rescheduleNotes.trim()}`
        : rescheduleReason;

      const formData = new FormData();
      formData.append('cancellationType', 'TENANT_CANCELLED');
      formData.append('reason', finalReason);
      formData.append('notes', rescheduleNotes.trim() || 'Reported tenant reschedule via Calendar modal');

      await staffPortalService.cancelJob(selectedJob.id, formData);
      setModalSuccessMsg('✓ Job moved back to Jobs Waiting Booking. SMS sent to tenant to reschedule.');
      setRescheduleModalOpen(false);
      await loadCalendarData();
      setTimeout(() => {
        setSelectedJob(null);
      }, 1400);
    } catch (err) {
      setModalErrorMsg(`Reschedule failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setRescheduling(false);
    }
  };

  const handleModalCompleteJob = async () => {
    if (!selectedJob) return;
    if (!modalReportText.trim()) {
      setModalErrorMsg('Please enter a brief completion report or notes of work completed.');
      return;
    }
    const hasPhotos = (selectedJob.photos && selectedJob.photos.length > 0) || 
                      (selectedJob.attachedPhotos && selectedJob.attachedPhotos.length > 0) ||
                      (selectedJob.customerPhotos && selectedJob.customerPhotos.length > 0) ||
                      (selectedJob.completionPhotos && selectedJob.completionPhotos.length > 0) ||
                      (selectedJob.residentPhotos && selectedJob.residentPhotos.length > 0) ||
                      (modalPhotos && modalPhotos.length > 0);
    if (!hasPhotos) {
      setModalErrorMsg('📸 After-Photos Mandatory: Please upload at least 1 proof photo of completed work in Section 5 above.');
      return;
    }
    setModalSubmitting(true);
    setModalErrorMsg('');
    setModalSuccessMsg('');
    try {
      const formData = new FormData();
      formData.append('completion_report', modalReportText.trim());
      formData.append('actual_hours', modalHoursSpent || '1.5');
      formData.append('materials', JSON.stringify([]));
      for (let i = 0; i < modalPhotos.length; i++) {
        formData.append('afterPhotos', modalPhotos[i]);
      }
      await staffPortalService.completeJobAtomic(selectedJob.id, formData);
      setModalSuccessMsg('✓ Work Order completed and report submitted successfully!');
      await loadCalendarData();
      setTimeout(() => {
        setSelectedJob(null);
      }, 1400);
    } catch (err) {
      setModalErrorMsg(`Completion failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setModalSubmitting(false);
    }
  };

  // Comprehensive Data Loader
  const loadCalendarData = useCallback(async () => {
    setLoading(true);
    try {
      const numericStaffId = selectedStaffId && selectedStaffId !== 'ALL' 
        ? Number(String(selectedStaffId).replace(/^(stf-|usr-)/, '')) 
        : undefined;

      const [calRes, jobsRes, staffRes] = await Promise.all([
        calendarService.getCalendar({ staffId: numericStaffId }).catch(() => null),
        (isTechnician ? staffPortalService.getMyJobs() : jobService.getJobs()).catch(() => ({ data: [] })),
        staffService.getStaff().catch(() => ({ data: [] })),
      ]);

      // Merge and sanitize staff list
      const calStaff = calRes?.staff || [];
      const apiStaff = Array.isArray(staffRes) ? staffRes : staffRes?.data || [];
      
      const mergedStaffMap = new Map();
      
      calStaff.forEach(s => {
        const id = s.id || s.profileId;
        if (id) mergedStaffMap.set(String(id), s);
      });

      apiStaff.forEach(s => {
        const id = s.profileId || s.id || s.userId;
        if (id && !mergedStaffMap.has(String(id))) {
          mergedStaffMap.set(String(id), {
            id: s.profileId || s.id,
            staffCode: s.staffCode || `STF-${100 + (s.userId || 1)}`,
            name: s.name,
            email: s.email,
            role: s.role || 'Maintenance Technician',
            color: s.color || '#009bf2',
          });
        }
      });

      const finalStaffList = Array.from(mergedStaffMap.values());
      setStaffList(finalStaffList);

      // Merge and normalize all scheduled jobs
      const calJobs = calRes?.data || [];
      const allJobs = Array.isArray(jobsRes) ? jobsRes : jobsRes?.data || [];
      
      const jobMap = new Map();

      allJobs.forEach(j => {
        const sDate = normalizeDateStr(j.scheduledDate);
        if (sDate) {
          jobMap.set(String(j.id), {
            ...j,
            scheduledDate: sDate,
            scheduledTimeSlot: j.scheduledTimeSlot || '09:00 - 10:30',
          });
        }
      });

      calJobs.forEach(j => {
        const sDate = normalizeDateStr(j.scheduledDate);
        if (sDate) {
          const existing = jobMap.get(String(j.id)) || {};
          jobMap.set(String(j.id), {
            ...existing,
            ...j,
            scheduledDate: sDate,
            scheduledTimeSlot: j.scheduledTimeSlot || existing.scheduledTimeSlot || '09:00 - 10:30',
          });
        }
      });

      const scheduledJobsList = Array.from(jobMap.values());
      setJobs(scheduledJobsList);

      // If no jobs on today, but jobs exist in the current month, default select first scheduled day (Admin only - never hijack technician view)
      if (!isTechnician && scheduledJobsList.length > 0 && selectedDateStr === getTodayDateStr()) {
        const hasToday = scheduledJobsList.some(j => j.scheduledDate === getTodayDateStr());
        if (!hasToday) {
          const currentMonthPrefix = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
          const monthJob = scheduledJobsList.find(j => j.scheduledDate?.startsWith(currentMonthPrefix));
          if (monthJob) setSelectedDateStr(monthJob.scheduledDate);
        }
      }
    } catch (err) {
      console.warn('Calendar loading issue:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedStaffId, currentDate]);

  useEffect(() => {
    setLoading(true);
    loadCalendarData();
  }, [loadCalendarData]);

  // Match staff member against logged-in technician user (never compare staff_profile.id against user.id)
  const isMyStaff = useCallback((s) => {
    if (!user) return false;
    const staffUserId = s.userId || s.user_id;
    const cleanUserId = Number(String(user.id || '').replace(/^(stf-|usr-)/, ''));

    if (staffUserId && cleanUserId && Number(staffUserId) === cleanUserId) return true;
    if (s.email && user.email && s.email.toLowerCase().trim() === user.email.toLowerCase().trim()) return true;
    if (s.name && user.name && s.name.toLowerCase().trim() === user.name.toLowerCase().trim()) return true;

    return false;
  }, [user]);

  // Role-based visible staff: Technicians ONLY see their own profile, Admins see all
  const visibleStaffList = useMemo(() => {
    if (isTechnician && user) {
      const myStaff = staffList.filter(isMyStaff);
      if (myStaff.length > 0) return myStaff;
      return [{
        id: user.id,
        staffCode: `STF-${user.id}`,
        name: user.name || 'My Schedule',
        email: user.email,
        role: 'Maintenance Technician',
        color: '#00204a',
      }];
    }
    return staffList;
  }, [staffList, isTechnician, user, isMyStaff]);

  // Filter jobs based on selected staff member & role isolation
  // Resolve ALL assigned technician names for a job (primary + co-assigned),
  // so shared jobs show e.g. "Gavin Allen + Ion Balan" instead of only the primary name.
  const getAssignedNames = (job) => {
    if (!job) return [];
    const cleanNum = (v) => Number(String(v ?? '').replace(/^(stf-|usr-)/, ''));
    const ids = Array.isArray(job.assignedStaffIds) && job.assignedStaffIds.length > 0
      ? job.assignedStaffIds
      : (job.assignedStaffId ? [job.assignedStaffId] : []);
    const names = ids
      .map((id) => {
        const s = staffList.find((st) => cleanNum(st.id || st.profileId) === cleanNum(id));
        return s?.name;
      })
      .filter(Boolean);
    if (names.length === 0 && Array.isArray(job.assignedStaffNames)) names.push(...job.assignedStaffNames.filter(Boolean));
    if (names.length === 0 && job.assignedStaffName) names.push(job.assignedStaffName);
    return [...new Set(names)];
  };

  const getStaffLabel = (job, fallback = 'Technician') => {
    const names = getAssignedNames(job);
    return names.length > 0 ? names.join(' + ') : fallback;
  };

  const filteredJobs = useMemo(() => {
    let base = jobs;
    if (isTechnician && user) {
      const myStaff = staffList.find(isMyStaff);
      const myProfileId = myStaff?.id || myStaff?.profileId;
      const cleanMyId = myProfileId ? Number(String(myProfileId).replace(/^(stf-|usr-)/, '')) : null;
      const cleanUserId = Number(String(user.id).replace(/^(stf-|usr-)/, ''));
      const uName = (user.name || '').toLowerCase().trim();
      const uEmail = (user.email || '').toLowerCase().trim();

      base = jobs.filter(j => {
        // Match primary assigned contractor OR co-assigned multi-contractor team member
        const primaryStaffId = j.assignedStaffId ? Number(String(j.assignedStaffId).replace(/^(stf-|usr-)/, '')) : null;
        if (cleanMyId && primaryStaffId === cleanMyId) return true;

        if (cleanMyId && Array.isArray(j.assignedStaffIds)) {
          const allIds = j.assignedStaffIds
            .map(id => Number(String(id).replace(/^(stf-|usr-)/, '')))
            .filter(n => !isNaN(n) && n > 0);
          if (allIds.includes(cleanMyId)) return true;
        }

        const jName = (j.assignedStaffName || j.staffName || '').toLowerCase().trim();
        if (uName && jName && (jName === uName || jName === uName.split(' ')[0])) {
          return true;
        }
        if (uName && Array.isArray(j.assignedStaffNames)) {
          if (j.assignedStaffNames.some(n => String(n || '').toLowerCase().trim() === uName)) return true;
        }

        const jEmail = (j.assignedStaffEmail || j.staffEmail || '').toLowerCase().trim();
        if (uEmail && jEmail && jEmail === uEmail) {
          return true;
        }

        return false;
      });
    }

    if (selectedStaffId === 'ALL') return base;
    const cleanStaffId = Number(String(selectedStaffId).replace(/^(stf-|usr-)/, ''));
    return base.filter(j => {
      const primaryStaffId = Number(String(j.assignedStaffId || '').replace(/^(stf-|usr-)/, ''));
      if (primaryStaffId === cleanStaffId) return true;
      if (Array.isArray(j.assignedStaffIds)) {
        return j.assignedStaffIds.map(id => Number(String(id).replace(/^(stf-|usr-)/, ''))).includes(cleanStaffId);
      }
      return false;
    });
  }, [jobs, selectedStaffId, isTechnician, user, staffList, isMyStaff]);

  // Helper to fetch all bookings for a given YYYY-MM-DD date
  const getDayBookings = useCallback((dateStr) => {
    if (!dateStr) return [];
    return filteredJobs.filter(j => j.scheduledDate === dateStr);
  }, [filteredJobs]);

  // Filtered bookings for bottom directory table
  const searchedBookings = useMemo(() => {
    return filteredJobs.filter(b => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (b.title || '').toLowerCase().includes(q) ||
        (b.tenantName || '').toLowerCase().includes(q) ||
        (b.assignedStaffName || '').toLowerCase().includes(q) ||
        (b.address || '').toLowerCase().includes(q) ||
        (b.scheduledDate || '').includes(q)
      );
    });
  }, [filteredJobs, searchQuery]);

  // Date Navigation Controls
  const handlePrev = () => {
    if (viewMode === 'monthly') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    } else if (viewMode === 'weekly') {
      const prevWeek = new Date(currentDate);
      prevWeek.setDate(prevWeek.getDate() - 7);
      setCurrentDate(prevWeek);
    } else {
      const prevDay = new Date(currentDate);
      prevDay.setDate(prevDay.getDate() - 1);
      setCurrentDate(prevDay);
      const dStr = normalizeDateStr(prevDay);
      if (dStr) setSelectedDateStr(dStr);
    }
  };

  const handleNext = () => {
    if (viewMode === 'monthly') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    } else if (viewMode === 'weekly') {
      const nextWeek = new Date(currentDate);
      nextWeek.setDate(nextWeek.getDate() + 7);
      setCurrentDate(nextWeek);
    } else {
      const nextDay = new Date(currentDate);
      nextDay.setDate(nextDay.getDate() + 1);
      setCurrentDate(nextDay);
      const dStr = normalizeDateStr(nextDay);
      if (dStr) setSelectedDateStr(dStr);
    }
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDateStr(getTodayDateStr());
  };

  const timelineStaff = useMemo(() => {
    if (isTechnician) {
      return visibleStaffList;
    }
    if (selectedStaffId === 'ALL') return visibleStaffList;
    const cleanStaffId = Number(String(selectedStaffId).replace(/^(stf-|usr-)/, ''));
    return visibleStaffList.filter(s => {
      const id = Number(String(s.profileId || s.id).replace(/^(stf-|usr-)/, ''));
      return id === cleanStaffId;
    });
  }, [visibleStaffList, selectedStaffId, isTechnician]);

  // Selected Date Bookings for Right Details Panel & Timeline
  const selectedDateBookings = useMemo(() => {
    return getDayBookings(selectedDateStr);
  }, [getDayBookings, selectedDateStr]);

  const unassignedJobsToday = useMemo(() => {
    if (isTechnician) return [];
    const timelineStaffIds = new Set(
      timelineStaff
        .map(s => Number(String(s.id || s.profileId || '').replace(/^(stf-|usr-)/, '')))
        .filter(n => !isNaN(n) && n > 0)
    );
    return selectedDateBookings.filter(j => {
      const pId = j.assignedStaffId ? Number(String(j.assignedStaffId).replace(/^(stf-|usr-)/, '')) : null;
      const multiIds = Array.isArray(j.assignedStaffIds)
        ? j.assignedStaffIds
            .map(id => Number(String(id).replace(/^(stf-|usr-)/, '')))
            .filter(n => !isNaN(n) && n > 0)
        : [];
      const hasNoStaff = !pId && multiIds.length === 0;
      if (hasNoStaff) return true;
      // Fallback: if viewing ALL technicians and job's assigned staff is not in timelineStaff, show here instead of hiding
      if (selectedStaffId === 'ALL' && timelineStaffIds.size > 0) {
        const matchesAnyRow = (pId && timelineStaffIds.has(pId)) || multiIds.some(id => timelineStaffIds.has(id));
        if (!matchesAnyRow) return true;
      }
      return false;
    });
  }, [selectedDateBookings, isTechnician, timelineStaff, selectedStaffId]);

  const currentYear = currentDate.getFullYear();
  const currentMonthIdx = currentDate.getMonth();
  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  // Compute Days for Monthly Calendar Grid
  const firstDayOfWeek = new Date(currentYear, currentMonthIdx, 1).getDay();
  const totalDaysInMonth = new Date(currentYear, currentMonthIdx + 1, 0).getDate();

  // Calculate Week Days for Weekly View (Monday-to-Sunday, Sunday-safe)
  const weekDays = useMemo(() => {
    const curr = new Date(currentDate);
    const dayOfWeek = curr.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const first = curr.getDate() + diffToMonday; // Mon
    const days = [];
    for (let i = 0; i < 7; i++) {
      const next = new Date(curr.getFullYear(), curr.getMonth(), first + i);
      const formattedDay = String(next.getDate()).padStart(2, '0');
      const formattedMonth = String(next.getMonth() + 1).padStart(2, '0');
      const dateStr = `${next.getFullYear()}-${formattedMonth}-${formattedDay}`;
      days.push({
        dateStr,
        dayNum: next.getDate(),
        dayCode: WEEKDAYS[next.getDay()],
        fullDate: next.toLocaleString('default', { month: 'short', day: 'numeric' }),
      });
    }
    return days;
  }, [currentDate]);

  const formatSelectedDateTitle = (dateStr) => {
    if (!dateStr) return 'Selected Date';
    const parts = dateStr.split('-');
    if (parts.length < 3) return dateStr;
    const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    return d.toLocaleString('default', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="space-y-6 text-slate-800">
      {/* HEADER & CONTROLS */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#00204a] tracking-tight flex items-center gap-2.5">
              <CalendarIcon className="text-sky-600 flex-shrink-0" size={24} />
              <span>Maintenance Work Order Calendar</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              {isTechnician ? (
                <>Personal shift schedule for <span className="font-bold text-slate-700">{user?.name || 'Technician'}</span> &bull; {filteredJobs.length} scheduled work order{filteredJobs.length === 1 ? '' : 's'}</>
              ) : (
                <>Scheduling dashboard for {visibleStaffList.length} maintenance technicians &bull; {jobs.length} scheduled work orders</>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Staff Filter Dropdown */}
            {!isTechnician && (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800">
                <Filter size={14} className="text-slate-400" />
                <select
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  className="bg-transparent text-slate-800 focus:outline-none cursor-pointer font-bold"
                >
                  <option value="ALL">All {staffList.length} Technicians</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.staffCode || 'Tech'})</option>
                  ))}
                </select>
              </div>
            )}

            {/* Mode Switcher */}
            <div className="flex items-center bg-slate-100 border border-slate-200 rounded-xl p-1 text-xs font-extrabold flex-wrap gap-1">
              {isTechnician && (
                <button
                  type="button"
                  onClick={() => { setViewMode('daily'); setSelectedDateStr(getTodayDateStr()); }}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    viewMode === 'daily' && selectedDateStr === getTodayDateStr()
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-700 bg-white hover:bg-slate-50 border border-slate-200'
                  }`}
                >
                  <CalendarIcon size={13} /> Today's Jobs ({getDayBookings(getTodayDateStr()).length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewMode('daily')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'daily' && (!isTechnician || selectedDateStr !== getTodayDateStr())
                    ? 'bg-[#00204a] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daily View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'timeline'
                    ? 'bg-[#00204a] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Clock size={13} /> Resource Timeline
              </button>
              <button
                onClick={() => setViewMode('monthly')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'monthly'
                    ? 'bg-[#00204a] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Monthly View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('weekly')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'weekly'
                    ? 'bg-[#00204a] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Weekly View
              </button>
            </div>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => { setLoading(true); loadCalendarData(); }}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors cursor-pointer"
              title="Refresh Calendar"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Date Controls & Legend */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handlePrev}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#00204a] transition-all cursor-pointer border border-slate-200 shadow-2xs"
              title="Previous"
            >
              <ChevronLeft size={16} />
            </button>

            <span className="text-sm font-black text-[#00204a] min-w-[150px] text-center tracking-tight">
              {viewMode === 'monthly'
                ? `${monthName} ${currentYear}`
                : viewMode === 'weekly'
                ? `${weekDays[0]?.fullDate} - ${weekDays[6]?.fullDate}, ${currentYear}`
                : new Date(selectedDateStr + 'T00:00:00').toLocaleString('default', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>

            <button
              type="button"
              onClick={handleNext}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#00204a] transition-all cursor-pointer border border-slate-200 shadow-2xs"
              title="Next"
            >
              <ChevronRight size={16} />
            </button>

            <button
              type="button"
              onClick={handleToday}
              className="px-2.5 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 font-bold transition-all cursor-pointer shadow-2xs"
            >
              Today
            </button>

            <input
              type="date"
              value={selectedDateStr}
              onChange={(e) => {
                if (e.target.value) {
                  setSelectedDateStr(e.target.value);
                  setCurrentDate(new Date(e.target.value + 'T00:00:00'));
                }
              }}
              className="text-xs bg-white border border-slate-200 rounded-xl px-2.5 py-1 font-bold text-slate-700 cursor-pointer shadow-2xs focus:outline-none focus:border-[#00204a]"
              title="Pick specific date"
            />
          </div>

          <div className="flex items-center gap-3 flex-wrap text-xs">
            <span className="text-slate-400 font-bold">Legend:</span>
            <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 ring-2 ring-emerald-200" />
              <span>Completed</span>
            </div>
            {!isTechnician && (
              <div className="flex items-center gap-1.5 text-blue-800 font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 ring-2 ring-blue-200" />
                <span>Invoiced</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-slate-600 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-400" />
              <span>Awaiting Report</span>
            </div>
            <div className="flex items-center gap-1.5 text-red-700 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
              <span>Urgent / High Priority</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-500 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
              <span>Available Slot</span>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN VIEW AREA: RESOURCE TIMELINE (COL-SPAN-12) OR SPLIT SCREEN DUAL PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {loading ? (
          <div className="col-span-12 bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            <LoadingSpinner message="Loading technician schedule & timeline..." />
          </div>
        ) : viewMode === 'timeline' ? (
          /* ========================================================== */
          /* RESOURCE TIMELINE VIEW (Technicians Y-axis, 08:00–18:00 X-axis) */
          /* ========================================================== */
          <motion.div
            variants={slideInBottom}
            initial="hidden"
            animate="visible"
            className="col-span-12 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
          >
            {/* Timeline Header Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
                  <Clock size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    Technician Resource Timeline
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200 hidden sm:inline-flex items-center gap-1">
                      <span>✋</span> Drag &amp; Drop Enabled
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Schedule overview for {new Date(selectedDateStr + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} • Drag cards to reassign or change times
                  </p>
                </div>
              </div>

              {/* Toast feedback for drag-and-drop actions */}
              {calendarToast && (
                <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl font-black text-xs shadow-2xl flex items-center gap-2 border transition-all animate-bounce ${
                  calendarToast.type === 'error'
                    ? 'bg-red-50 text-red-800 border-red-300'
                    : 'bg-emerald-600 text-white border-emerald-700 shadow-emerald-500/30'
                }`}>
                  <CheckCircle2 size={16} />
                  <span>{calendarToast.msg}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 border border-slate-200">
                  👥 {timelineStaff.length} {timelineStaff.length === 1 ? 'Technician' : 'Technicians'}
                </span>
                <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200">
                  📋 {selectedDateBookings.length} Total Jobs Today
                </span>
              </div>
            </div>

            {/* Horizontal Scrollable Timeline Board */}
            <div className="overflow-x-auto scrollbar-thin rounded-xl border border-slate-200">
              <div className="min-w-[1380px]">
                {/* Timeline Header Row (Sticky X-Axis: 08:00 to 18:00) */}
                <div className="flex bg-slate-100/90 border-b border-slate-200 text-xs font-black text-slate-700">
                  <div className="sticky left-0 z-30 bg-slate-100 w-64 p-3 border-r border-slate-200 flex-shrink-0 flex items-center justify-between uppercase tracking-wider text-[11px] text-slate-500 shadow-2xs">
                    <span>Technician / Resource</span>
                    <span>Today's Jobs</span>
                  </div>
                  <div className="flex-1 grid grid-cols-10 divide-x divide-slate-200 text-center text-[11px] font-mono">
                    {['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'].map(hour => (
                      <div key={hour} className="py-2.5">
                        {hour}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Unassigned Work Orders Row (Admin only, if any) */}
                {!isTechnician && unassignedJobsToday.length > 0 && (
                  <div className="flex bg-amber-50/40 border-b border-amber-200 relative" style={{ minHeight: `${Math.max(90, layoutTimelineJobs(unassignedJobsToday).totalLanes * 58 + 16)}px` }}>
                    <div className="sticky left-0 z-30 bg-amber-50 w-64 p-3 border-r border-amber-200 flex-shrink-0 flex items-center justify-between shadow-2xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold bg-amber-500 text-white shadow-2xs flex-shrink-0">
                          ⚠️
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-amber-900 truncate">
                            Unassigned Work Orders
                          </p>
                          <p className="text-[10px] text-amber-700 truncate font-semibold">
                            Requires Technician
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-lg border bg-amber-100 text-amber-900 border-amber-300 flex-shrink-0">
                        {unassignedJobsToday.length}
                      </span>
                    </div>

                    <div className="flex-1 relative flex">
                      <div className="absolute inset-0 grid grid-cols-10 divide-x divide-amber-100 pointer-events-none">
                        {Array.from({ length: 10 }).map((_, i) => (
                          <div key={i} className={`h-full ${i % 2 === 1 ? 'bg-amber-100/20' : ''}`} />
                        ))}
                      </div>

                      <div className="relative w-full h-full p-2">
                        {(() => {
                          const { positionedJobs, totalLanes } = layoutTimelineJobs(unassignedJobsToday);
                          const isMulti = totalLanes > 1;

                          return positionedJobs.map((job) => {
                            const cardTop = isMulti ? `${8 + job.lane * 58}px` : '8px';
                            const cardHeight = isMulti ? '52px' : 'calc(100% - 16px)';

                            const isCurrentDragging = draggingJob?.id === job.id;

                            return (
                              <div
                                key={job.id}
                                draggable={true}
                                onDragStart={(e) => handleDragStart(e, job)}
                                onDragEnd={handleDragEnd}
                                onClick={() => openJobModal(job)}
                                style={{
                                  left: `calc(${job.leftPercent}% + 2px)`,
                                  width: `calc(${job.widthPercent}% - 4px)`,
                                  top: cardTop,
                                  height: cardHeight,
                                }}
                                className={`absolute rounded-xl border-l-4 border-amber-500 p-2 bg-white border border-amber-200 shadow-2xs hover:shadow-md hover:z-30 transition-all cursor-grab active:cursor-grabbing flex flex-col justify-between overflow-hidden z-20 ${
                                  isCurrentDragging ? 'opacity-30 scale-95 border-dashed ring-2 ring-amber-400' : ''
                                }`}
                                title={`Drag onto a technician row below to assign & schedule | Click to view: ${job.title} (${job.scheduledTimeSlot || ''}) - ${job.address || ''}`}
                              >
                                <div className="flex items-center justify-between gap-1 leading-none">
                                  <span className="text-[10px] font-mono font-bold text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded truncate">
                                    ⏰ {job.scheduledTimeSlot || `${job.startHour}:${String(job.startMinute).padStart(2, '0')}`}
                                  </span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <span className="text-[9px] font-bold text-amber-800 bg-amber-50 px-1 rounded border border-amber-200">
                                      Unassigned
                                    </span>
                                    <span className="text-[9px] font-mono font-bold text-amber-900 bg-amber-100 px-1 py-0.5 rounded">
                                      {job.durationHours || 1.5}h
                                    </span>
                                  </div>
                                </div>
                                <div className="my-0.5 min-w-0">
                                  <p className="text-[11px] font-black text-slate-900 truncate leading-tight">{job.title}</p>
                                  {!isMulti && (
                                    <p className="text-[10px] text-slate-500 truncate font-medium mt-0.5 leading-tight">
                                      🏠 {job.tenantName ? `${job.tenantName} — ` : ''}{job.address}
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>
                )}

                {/* Technician Rows (Y-Axis) */}
                <div className="divide-y divide-slate-200">
                  {timelineStaff.map((staff) => {
                    const staffJobs = selectedDateBookings.filter(j => {
                      const pId = Number(String(j.assignedStaffId || '').replace(/^(stf-|usr-)/, ''));
                      const sId = Number(String(staff.id || staff.profileId || '').replace(/^(stf-|usr-)/, ''));
                      if (pId === sId) return true;
                      if (Array.isArray(j.assignedStaffIds)) {
                        return j.assignedStaffIds.map(id => Number(String(id).replace(/^(stf-|usr-)/, ''))).includes(sId);
                      }
                      return false;
                    });

                    // Compute multi-lane layout to prevent overlapping/hidden jobs
                    const { positionedJobs, totalLanes } = layoutTimelineJobs(staffJobs);
                    const isMultiLane = totalLanes > 1;
                    const rowMinHeight = isMultiLane ? Math.max(96, totalLanes * 58 + 16) : 96;

                    return (
                      <div
                        key={staff.id}
                        className="flex hover:bg-slate-50/50 transition-colors relative"
                        style={{ minHeight: `${rowMinHeight}px` }}
                      >
                        {/* Left Staff Info Cell (Sticky on Horizontal Scroll) */}
                        <div className="sticky left-0 z-30 bg-white w-64 p-3 border-r border-slate-200 flex-shrink-0 flex items-center justify-between shadow-2xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-white shadow-2xs flex-shrink-0"
                              style={{ backgroundColor: staff.color || '#009bf2' }}
                            >
                              {(staff.name || 'T').charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-900 truncate" title={staff.name}>
                                {staff.name}
                              </p>
                              <p className="text-[10px] text-slate-500 truncate font-semibold">
                                {staff.staffCode || staff.role || 'Technician'}
                              </p>
                            </div>
                          </div>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg border flex-shrink-0 ${
                            staffJobs.length > 0 
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                          }`}>
                            {staffJobs.length} {staffJobs.length === 1 ? 'Job' : 'Jobs'}
                          </span>
                        </div>

                        {/* Right Timeline Grid Track */}
                        <div
                          className={`flex-1 relative flex transition-colors ${
                            dragOverTarget?.staffId === staff.id ? 'bg-sky-50/40 ring-1 ring-sky-300' : ''
                          }`}
                          onDragOver={(e) => handleTimelineDragOver(e, staff)}
                          onDragLeave={handleTimelineDragLeave}
                          onDrop={(e) => handleTimelineDrop(e, staff)}
                        >
                          {/* Background 10-hour grid columns */}
                          <div className="absolute inset-0 grid grid-cols-10 divide-x divide-slate-100 pointer-events-none">
                            {Array.from({ length: 10 }).map((_, i) => (
                              <div key={i} className={`h-full ${i % 2 === 1 ? 'bg-slate-50/30' : ''}`} />
                            ))}
                          </div>

                          {/* Drag-over Preview Indicator */}
                          {dragOverTarget?.staffId === staff.id && (
                            <div
                              className="absolute top-1 bottom-1 border-2 border-dashed border-sky-500 bg-sky-100/70 rounded-xl pointer-events-none transition-all z-30 flex items-center justify-center font-black text-sky-900 text-xs shadow-md backdrop-blur-xs gap-1.5"
                              style={{
                                left: `calc(${dragOverTarget.leftPercent}% + 2px)`,
                                width: `calc(${dragOverTarget.widthPercent}% - 4px)`,
                              }}
                            >
                              <span>📍 Drop to {dragOverTarget.previewTimeSlot}</span>
                            </div>
                          )}

                          {/* Scheduled Job Cards overlay (Stacked/Side-by-Side on Overlap) */}
                          <div className="relative w-full h-full p-2">
                            {positionedJobs.length === 0 ? (
                              <div className="h-full flex items-center justify-center text-[11px] text-slate-300 font-semibold italic">
                                Available / Drop work order here to schedule
                              </div>
                            ) : (
                              positionedJobs.map((job) => {
                                const cardTop = isMultiLane ? `${8 + job.lane * 58}px` : '8px';
                                const cardHeight = isMultiLane ? '52px' : 'calc(100% - 16px)';
                                const isCurrentDragging = draggingJob?.id === job.id;
                                const isDone = job.section === 'Completed Jobs' || job.pipeline_stage === 'Completed Jobs';
                                const isInvoiced = job.section === 'Invoiced' || job.section === 'Invoice' || job.pipeline_stage === 'Invoiced' || job.pipeline_stage === 'Invoice';

                                return (
                                  <div
                                    key={job.id}
                                    draggable={true}
                                    onDragStart={(e) => handleDragStart(e, job)}
                                    onDragEnd={handleDragEnd}
                                    onClick={() => openJobModal(job)}
                                    style={{
                                      left: `calc(${job.leftPercent}% + 2px)`,
                                      width: `calc(${job.widthPercent}% - 4px)`,
                                      borderLeftColor: isDone ? '#16a34a' : isInvoiced ? '#2563eb' : (staff.color || '#009bf2'),
                                      top: cardTop,
                                      height: cardHeight,
                                    }}
                                    className={`absolute rounded-xl border-l-4 ${
                                      isMultiLane ? 'p-2 justify-between' : 'p-2.5 justify-between'
                                    } ${
                                      isDone
                                        ? 'bg-emerald-50/95 border-emerald-300 ring-1 ring-emerald-300/60 shadow-xs'
                                        : isInvoiced
                                          ? 'bg-blue-50/95 border-blue-300 ring-1 ring-blue-300/60 shadow-xs'
                                          : 'bg-white border-slate-200 shadow-2xs hover:shadow-md'
                                    } hover:z-30 transition-all cursor-grab active:cursor-grabbing group flex flex-col overflow-hidden z-20 ${
                                      isCurrentDragging ? 'opacity-30 scale-95 border-dashed ring-2 ring-sky-400' : ''
                                    }`}
                                    title={`${isDone ? '[COMPLETED JOB] ' : isInvoiced ? '[INVOICED] ' : ''}Drag to reschedule time or contractor | Click to view: ${job.title} (${job.scheduledTimeSlot || ''}) - ${job.address || ''}`}
                                  >
                                    {/* Top Line: Time + Priority + Duration */}
                                    <div className="flex items-center justify-between gap-1 leading-none">
                                      <span className={`text-[10px] font-mono font-bold truncate px-1.5 py-0.5 rounded ${
                                        isDone
                                          ? 'text-emerald-950 bg-emerald-100 font-extrabold border border-emerald-200'
                                          : isInvoiced
                                            ? 'text-blue-950 bg-blue-100 font-extrabold border border-blue-200'
                                            : 'text-slate-800 bg-slate-100'
                                      }`}>
                                        ⏰ {job.scheduledTimeSlot || `${job.startHour}:${String(job.startMinute).padStart(2, '0')}`}
                                      </span>
                                      <div className="flex items-center gap-1 shrink-0">
                                        {job.partOrderStatus === 'Item Ordered' && (
                                          <span className="text-[8px] font-extrabold px-1 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300" title="Item Ordered">
                                            📦 Ordered
                                          </span>
                                        )}
                                        {job.partOrderStatus === 'Item Delivered' && (
                                          <span className="text-[8px] font-extrabold px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300" title="Item Delivered">
                                            ✅ Delivered
                                          </span>
                                        )}
                                        {isDone ? (
                                          <span className="text-[9px] font-mono font-extrabold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-300 flex items-center gap-1">
                                            🟢 Completed
                                          </span>
                                        ) : isInvoiced ? (
                                          <span className="text-[9px] font-mono font-extrabold text-blue-800 bg-blue-100 px-1.5 py-0.5 rounded border border-blue-300 flex items-center gap-1">
                                            🔵 Invoiced
                                          </span>
                                        ) : (
                                          <>
                                            {job.priority && job.priority !== 'NORMAL' ? (
                                              <span className={`text-[8px] font-bold px-1 rounded ${
                                                job.priority === 'URGENT' ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                                              }`}>
                                                {job.priority === 'URGENT' ? '🚨' : '🔥'}
                                              </span>
                                            ) : null}
                                            <span className="text-[9px] font-mono font-bold text-emerald-800 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200">
                                              {job.durationHours || 1.5}h
                                            </span>
                                          </>
                                        )}
                                      </div>
                                    </div>

                                    {/* Middle Line: Title + Address snippet */}
                                    <div className="my-0.5 min-w-0">
                                      <p className={`text-[11px] font-black truncate leading-tight ${
                                        isDone ? 'text-red-950' : 'text-slate-900 group-hover:text-sky-700'
                                      } transition-colors`}>
                                        {isDone ? '🔴 ' : ''}{job.title}
                                      </p>
                                      {!isMultiLane && (
                                        <p className="text-[10px] text-slate-500 truncate font-medium mt-0.5 leading-tight">
                                          🏠 {job.tenantName ? `${job.tenantName} — ` : ''}{job.address}
                                        </p>
                                      )}
                                    </div>

                                    {/* Bottom Line (when single lane): Job number */}
                                    {!isMultiLane && (
                                      <div className="flex items-center justify-between text-[9px] text-slate-400 font-mono pt-0.5">
                                        <span>#{job.jobNumber || `JOB-${job.id}`}</span>
                                        <span className="text-slate-500 font-semibold">{job.tenantName || ''}</span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          /* ========================================================== */
          /* SPLIT SCREEN DUAL PANEL: LEFT CALENDAR (7 COLS) + RIGHT DETAILS (5 COLS) */
          /* ========================================================== */
          <>
            <motion.div
              variants={slideInBottom}
              initial="hidden"
              animate="visible"
              className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3"
            >
              {viewMode === 'monthly' ? (
                /* MONTHLY CALENDAR GRID */
                <div className="overflow-x-auto scrollbar-thin">
                  <div className="space-y-2 min-w-[500px]">
                    {/* Weekday Headers */}
                    <div className="grid grid-cols-7 gap-2 text-center text-xs font-black text-[#00204a] uppercase tracking-wider pb-1.5 border-b border-slate-200">
                      {WEEKDAYS.map((w) => (
                        <div key={w} className="py-1 bg-slate-100/80 rounded-lg">{w}</div>
                      ))}
                    </div>

                    {/* Day Grid */}
                    <div className="grid grid-cols-7 gap-2">
                      {/* Lead Empty Cells */}
                      {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                        <div key={`empty-${i}`} className="min-h-[85px] bg-slate-50/40 rounded-xl border border-dashed border-slate-100" />
                      ))}

                      {/* Month Day Cells */}
                      {Array.from({ length: totalDaysInMonth }).map((_, idx) => {
                        const dayNum = idx + 1;
                        const formattedDay = String(dayNum).padStart(2, '0');
                        const formattedMonth = String(currentMonthIdx + 1).padStart(2, '0');
                        const dateStr = `${currentYear}-${formattedMonth}-${formattedDay}`;

                        const dayBookings = getDayBookings(dateStr);
                        const isSelected = dateStr === selectedDateStr;
                        const isToday = dateStr === getTodayDateStr();

                        return (
                          <div
                            key={dateStr}
                            onClick={() => setSelectedDateStr(dateStr)}
                            className={`min-h-[85px] p-2 rounded-xl border flex flex-col justify-between transition-all cursor-pointer shadow-2xs ${
                              isSelected
                                ? 'bg-sky-50/90 border-2 border-[#00204a] shadow-xs'
                                : isToday
                                ? 'bg-amber-50/60 border border-amber-300'
                                : 'bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {/* Day Number */}
                            <div className="flex items-center justify-between">
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-black ${
                                  isSelected
                                    ? 'bg-[#00204a] text-white shadow-xs'
                                    : 'text-slate-800'
                                }`}
                              >
                                {dayNum}
                              </span>
                              {isToday && (
                                <span className="text-[8px] font-black text-amber-700 bg-amber-100 px-1 rounded uppercase">
                                  Today
                                </span>
                              )}
                            </div>

                            {/* Task Indicators */}
                            <div className="my-1 space-y-1">
                              {dayBookings.slice(0, 2).map((b, bIdx) => {
                                const isDone = b.section === 'Completed Jobs' || b.pipeline_stage === 'Completed Jobs';
                                const isInvoiced = b.section === 'Invoiced' || b.section === 'Invoice' || b.pipeline_stage === 'Invoiced' || b.pipeline_stage === 'Invoice';
                                return (
                                  <div
                                    key={bIdx}
                                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded truncate flex items-center gap-1 border ${
                                      isDone
                                        ? 'bg-emerald-50 text-emerald-950 border-emerald-300 font-extrabold'
                                        : isInvoiced
                                          ? 'bg-blue-50 text-blue-950 border-blue-300 font-extrabold'
                                          : 'bg-slate-50 text-slate-800 border-slate-200'
                                    }`}
                                    title={`${isDone ? '[COMPLETED] ' : isInvoiced ? '[INVOICED] ' : ''}${b.timeSlot || ''}: ${b.title}`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isDone ? 'bg-emerald-600' : isInvoiced ? 'bg-blue-600' : 'bg-slate-400'}`} />
                                    <span className="truncate">{isDone ? `🟢 ${b.title}` : isInvoiced ? `🔵 ${b.title}` : b.title}</span>
                                  </div>
                                );
                              })}
                              {dayBookings.length > 2 && (
                                <p className="text-[8px] font-extrabold text-emerald-800 text-center">
                                  +{dayBookings.length - 2} more
                                </p>
                              )}
                            </div>

                            <div className="text-[9px] font-bold text-slate-400 border-t border-slate-100 pt-0.5 flex items-center justify-between">
                              <span>{dayBookings.length > 0 ? `${dayBookings.length} Task${dayBookings.length > 1 ? 's' : ''}` : 'Free'}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : viewMode === 'weekly' ? (
                /* WEEKLY VIEW */
                <div className="overflow-x-auto">
                  <div className="grid grid-cols-7 gap-2 min-w-[600px]">
                    {weekDays.map((d) => {
                      const dayBookings = getDayBookings(d.dateStr);
                      const isSelected = d.dateStr === selectedDateStr;

                      return (
                        <div
                          key={d.dateStr}
                          onClick={() => setSelectedDateStr(d.dateStr)}
                          className={`p-2.5 rounded-xl border flex flex-col justify-between min-h-[320px] transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-sky-50/90 border-2 border-[#00204a] shadow-xs'
                              : 'bg-slate-50/50 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-center pb-2 border-b border-slate-200">
                            <p className="text-[10px] font-black uppercase text-[#00204a]">{d.dayCode}</p>
                            <p className="text-xs font-black text-slate-900 mt-0.5">{d.fullDate}</p>
                          </div>

                          <div className="my-2 space-y-1.5 flex-1 overflow-y-auto max-h-[220px] scrollbar-thin pr-0.5">
                            {dayBookings.length > 0 ? (
                              dayBookings.map((b, bIdx) => {
                                const isDone = b.section === 'Completed Jobs' || b.pipeline_stage === 'Completed Jobs';
                                const isInvoiced = b.section === 'Invoiced' || b.section === 'Invoice' || b.pipeline_stage === 'Invoiced' || b.pipeline_stage === 'Invoice';
                                return (
                                <div
                                  key={bIdx}
                                  onClick={(e) => { e.stopPropagation(); openJobModal(b); }}
                                  className={`p-1.5 rounded-lg border shadow-2xs space-y-0.5 cursor-pointer transition-colors ${
                                    isDone
                                      ? 'bg-emerald-50 border-emerald-300 hover:bg-emerald-100/80'
                                      : isInvoiced
                                        ? 'bg-blue-50 border-blue-300 hover:bg-blue-100/80'
                                        : 'bg-white border-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  <p className={`text-[10px] truncate ${isDone ? 'font-black text-emerald-950' : isInvoiced ? 'font-black text-blue-950' : 'font-extrabold text-slate-900'}`}>
                                    {isDone ? '🟢 ' : isInvoiced ? '🔵 ' : ''}{b.title}
                                  </p>
                                  <p className="text-[9px] text-amber-700 font-mono font-bold">⏰ {b.scheduledTimeSlot}</p>
                                  <p className="text-[8px] text-slate-500 truncate">👤 {getStaffLabel(b, 'Technician')}</p>
                                </div>
                                );
                              })
                            ) : (
                              <div className="text-center py-8">
                                <span className="w-2 h-2 rounded-full bg-slate-300 inline-block" />
                                <p className="text-[10px] text-slate-400 font-medium mt-1">Available</p>
                              </div>
                            )}
                          </div>

                          <div className="text-[9px] text-center font-bold text-slate-500 border-t border-slate-100 pt-1">
                            {dayBookings.length} Tasks
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* DAILY VIEW */
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-950 flex items-center justify-between text-xs">
                    <span className="font-black">{formatSelectedDateTitle(selectedDateStr)}</span>
                    <span className="font-bold">{selectedDateBookings.length} Scheduled Tasks</span>
                  </div>

                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                    {TIME_SLOTS.map((slot) => {
                      const slotHour = parseInt(slot.substring(0, 2), 10);
                      const matchingJobs = selectedDateBookings.filter((b) => {
                        if (!b.scheduledTimeSlot || !String(b.scheduledTimeSlot).trim()) return false;
                        const { startHour } = parseTimeSlotHours(b.scheduledTimeSlot, b.durationHours || 1.5);
                        return startHour === slotHour;
                      });
                      return (
                        <div key={slot} className="p-3 flex items-center justify-between hover:bg-slate-50">
                          <span className="font-mono font-bold text-slate-900 w-20">{slot}</span>
                          {matchingJobs.length > 0 ? (
                            <div className="flex-1 space-y-1">
                              {matchingJobs.map(job => {
                                const isDone = job.section === 'Completed Jobs' || job.pipeline_stage === 'Completed Jobs';
                                const isInvoiced = job.section === 'Invoiced' || job.section === 'Invoice' || job.pipeline_stage === 'Invoiced' || job.pipeline_stage === 'Invoice';
                                return (
                                  <div
                                    key={job.id}
                                    onClick={() => openJobModal(job)}
                                    className={`p-2 rounded-lg border flex items-center justify-between cursor-pointer transition-colors ${
                                      isDone
                                        ? 'bg-emerald-50 border-emerald-300 hover:bg-emerald-100 text-emerald-950'
                                        : isInvoiced
                                          ? 'bg-blue-50 border-blue-300 hover:bg-blue-100 text-blue-950'
                                          : 'bg-white border-slate-200 hover:bg-slate-50'
                                    }`}
                                  >
                                    <div>
                                      <p className={`text-xs ${isDone ? 'font-black text-emerald-950' : isInvoiced ? 'font-black text-blue-950' : 'font-extrabold text-slate-900'}`}>
                                        {isDone ? '🟢 [Completed] ' : isInvoiced ? '🔵 [Invoiced] ' : ''}{job.title}
                                      </p>
                                      <p className="text-[10px] text-slate-500">{job.tenantName} &bull; {job.address}</p>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      {isDone && (
                                        <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-300">
                                          COMPLETED
                                        </span>
                                      )}
                                      {isInvoiced && (
                                        <span className="text-[9px] font-black text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded border border-blue-300">
                                          INVOICED
                                        </span>
                                      )}
                                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                        isDone ? 'text-emerald-800 bg-white border-emerald-200' : isInvoiced ? 'text-blue-800 bg-white border-blue-200' : 'text-slate-700 bg-white border-slate-200'
                                      }`}>
                                        👤 {getStaffLabel(job, 'Tech')}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">Slot Available</span>
                          )}
                        </div>
                      );
                    })}
                    {(() => {
                      const validSlotHours = new Set(TIME_SLOTS.map(s => parseInt(s.substring(0, 2), 10)));
                      const otherTimeJobs = selectedDateBookings.filter((b) => {
                        if (!b.scheduledTimeSlot || !String(b.scheduledTimeSlot).trim()) return true;
                        const { startHour } = parseTimeSlotHours(b.scheduledTimeSlot, b.durationHours || 1.5);
                        return !validSlotHours.has(startHour);
                      });
                      if (otherTimeJobs.length === 0) return null;
                      return (
                        <div className="p-3 flex items-center justify-between bg-amber-50/40 hover:bg-amber-50/70">
                          <span className="font-mono font-bold text-amber-900 w-20 leading-tight">
                            After-Hours
                            <span className="block text-[9px] font-semibold text-amber-700">18:00+ / Other</span>
                          </span>
                          <div className="flex-1 space-y-1">
                            {otherTimeJobs.map(job => {
                              const isDone = job.section === 'Completed Jobs' || job.pipeline_stage === 'Completed Jobs';
                              const isInvoiced = job.section === 'Invoiced' || job.section === 'Invoice' || job.pipeline_stage === 'Invoiced' || job.pipeline_stage === 'Invoice';
                              return (
                                <div
                                  key={job.id}
                                  onClick={() => openJobModal(job)}
                                  className={`p-2 rounded-lg border flex items-center justify-between cursor-pointer transition-colors ${
                                    isDone
                                      ? 'bg-emerald-50 border-emerald-300 hover:bg-emerald-100 text-emerald-950'
                                      : isInvoiced
                                        ? 'bg-blue-50 border-blue-300 hover:bg-blue-100 text-blue-950'
                                        : 'bg-white border-amber-200 hover:bg-amber-50/40'
                                  }`}
                                >
                                  <div>
                                    <p className={`text-xs ${isDone ? 'font-black text-emerald-950' : isInvoiced ? 'font-black text-blue-950' : 'font-extrabold text-slate-900'}`}>
                                      {isDone ? '🟢 [Completed] ' : isInvoiced ? '🔵 [Invoiced] ' : ''}{job.title}
                                    </p>
                                    <p className="text-[10px] text-slate-500">
                                      ⏰ {job.scheduledTimeSlot || 'Unspecified time'} &bull; {job.tenantName} &bull; {job.address}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {isDone && (
                                      <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-300">
                                        COMPLETED
                                      </span>
                                    )}
                                    {isInvoiced && (
                                      <span className="text-[9px] font-black text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded border border-blue-300">
                                        INVOICED
                                      </span>
                                    )}
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                      isDone ? 'text-emerald-800 bg-white border-emerald-200' : isInvoiced ? 'text-blue-800 bg-white border-blue-200' : 'text-slate-700 bg-white border-slate-200'
                                    }`}>
                                      👤 {getStaffLabel(job, 'Tech')}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </motion.div>

            {/* RIGHT SIDE: SELECTED DATE TASK DETAILS PANEL (lg:col-span-5) */}
            <motion.div
              variants={slideInBottom}
              initial="hidden"
              animate="visible"
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-black text-[#00204a] flex items-center gap-2">
                      <CalendarIcon size={18} className="text-sky-600" /> Work Order Details
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">{formatSelectedDateTitle(selectedDateStr)}</p>
                  </div>
                  <span className="text-xs font-extrabold px-3 py-1 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-full shadow-2xs">
                    {selectedDateBookings.length} Work Order{selectedDateBookings.length !== 1 ? 's' : ''}
                  </span>
                </div>

                {/* Task Details List */}
                <div className="space-y-3 mt-4 max-h-[460px] overflow-y-auto pr-1 scrollbar-thin">
                  {selectedDateBookings.length > 0 ? (
                    selectedDateBookings.map((job) => {
                      const isDone = job.section === 'Completed Jobs' || job.pipeline_stage === 'Completed Jobs';
                      const isInvoiced = job.section === 'Invoiced' || job.section === 'Invoice' || job.pipeline_stage === 'Invoiced' || job.pipeline_stage === 'Invoice';
                      return (
                      <div key={job.id} className={`p-4 rounded-2xl border transition-all space-y-3 shadow-2xs ${
                        isDone
                          ? 'bg-emerald-50/70 border-emerald-300 hover:border-emerald-500'
                          : isInvoiced
                            ? 'bg-blue-50/70 border-blue-300 hover:border-blue-500'
                            : 'bg-slate-50/90 border-slate-200 hover:border-[#00204a]'
                      }`}>
                        <div className="flex items-start justify-between gap-2">
                          {isDone ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300">
                              <span className="w-2 h-2 rounded-full bg-emerald-600" /> Completed Job
                            </span>
                          ) : isInvoiced ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-100 text-blue-900 border border-blue-300">
                              <span className="w-2 h-2 rounded-full bg-blue-600" /> Invoiced
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-slate-100 text-slate-800 border border-slate-300">
                              <span className="w-2 h-2 rounded-full bg-slate-500" /> {job.section || 'BOOKED'}
                            </span>
                          )}
                          <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-lg border ${
                            isDone
                              ? 'text-emerald-900 bg-emerald-100 border-emerald-200'
                              : isInvoiced
                                ? 'text-blue-900 bg-blue-100 border-blue-200'
                                : 'text-amber-800 bg-amber-50 border-amber-200'
                          }`}>
                            ⏰ {job.scheduledTimeSlot} ({parseTimeSlotHours(job.scheduledTimeSlot, job.durationHours || 1.5).durationHours}h)
                          </span>
                        </div>

                        <div>
                          <h4 className="text-sm font-extrabold text-slate-900 leading-snug">{job.title}</h4>
                          <p className="text-xs text-slate-500 mt-1 font-medium">🏠 Resident: {job.tenantName} — {job.address}</p>
                        </div>

                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/80">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-[#00204a] text-white flex items-center justify-center text-[10px] font-bold">
                              {(job.assignedStaffName || 'T').charAt(0)}
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">{getStaffLabel(job, 'Assigned Technician')}</p>
                              <p className="text-[10px] text-slate-500">{job.assignedStaffCode || 'Staff'}</p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => openJobModal(job)}
                            className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#00204a] text-slate-700 hover:text-white transition-all cursor-pointer shadow-2xs border border-slate-200 flex items-center gap-1.5 text-xs font-bold"
                            title="Inspect Work Order"
                          >
                            <Eye size={14} /> View
                          </button>
                        </div>
                      </div>
                    );
                    })
                  ) : (
                    <div className="p-8 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400 space-y-2 my-4">
                      <CheckCircle2 size={26} className="mx-auto text-emerald-500" />
                      <p className="text-xs font-bold text-slate-700">No Scheduled Work Orders</p>
                      <p className="text-[11px] text-slate-400">No tasks booked on this selected date. Click another date on the calendar matrix.</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="text-[10px] text-slate-400 text-center border-t border-slate-100 pt-3 font-medium">
                Click any date on the left calendar matrix to inspect scheduled work order details
              </div>
            </motion.div>
          </>
        )}
      </div>

      {/* COMPREHENSIVE TASKS & WORK ORDERS DIRECTORY TABLE */}
      <motion.div
        variants={slideInBottom}
        initial="hidden"
        animate="visible"
        className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-black text-[#00204a] flex items-center gap-2">
              <CalendarIcon size={18} className="text-sky-600" /> Maintenance Tasks & Work Orders Directory
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">Complete breakdown of all active scheduled work orders and technician assignments</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input
                type="text"
                placeholder="Search tasks, staff, address..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#00204a] font-medium"
              />
            </div>

            <span className="text-xs font-bold text-[#00204a] bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 whitespace-nowrap">
              {searchedBookings.length} Work Orders Total
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#00204a] text-white font-extrabold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Date & Time</th>
                <th className="px-4 py-3.5">Work Order / Description</th>
                <th className="px-4 py-3.5">Assigned Technician</th>
                <th className="px-4 py-3.5">Resident & Address</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
              {searchedBookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-semibold">
                    No active maintenance work orders match your query.
                  </td>
                </tr>
              ) : (
                searchedBookings.map((job) => {
                  const isDone = job.section === 'Completed Jobs' || job.pipeline_stage === 'Completed Jobs';
                  const isInvoiced = job.section === 'Invoiced' || job.section === 'Invoice' || job.pipeline_stage === 'Invoiced' || job.pipeline_stage === 'Invoice';
                  return (
                  <tr key={job.id} className={`transition-colors ${
                    isDone ? 'bg-emerald-50/50 hover:bg-emerald-50/80' : isInvoiced ? 'bg-blue-50/50 hover:bg-blue-50/80' : 'hover:bg-slate-50/80'
                  }`}>
                    <td className="px-4 py-3.5">
                      {isDone ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300 shadow-2xs whitespace-nowrap">
                          <span className="w-2 h-2 rounded-full bg-emerald-600" /> Completed Job
                        </span>
                      ) : isInvoiced ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-blue-100 text-blue-900 border border-blue-300 shadow-2xs whitespace-nowrap">
                          <span className="w-2 h-2 rounded-full bg-blue-600" /> Invoiced
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-slate-100 text-slate-800 border border-slate-200 shadow-2xs whitespace-nowrap">
                          <span className="w-2 h-2 rounded-full bg-slate-500" /> {job.section || 'Booked Job'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                      <p>{job.scheduledDate}</p>
                      <p className="text-[11px] text-amber-700 font-mono font-semibold">⏰ {job.scheduledTimeSlot} ({parseTimeSlotHours(job.scheduledTimeSlot, job.durationHours || 1.5).durationHours}h)</p>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900 max-w-xs">
                      <p className="leading-snug">{job.title}</p>
                      {job.priority && job.priority !== 'NORMAL' && (
                        <span className={`inline-block mt-1 text-[9px] font-black px-1.5 py-0.2 rounded border ${
                          job.priority === 'URGENT' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {job.priority}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-[#00204a] text-white flex items-center justify-center text-[10px] font-bold">
                          {(job.assignedStaffName || 'T').charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{getStaffLabel(job, 'Technician')}</p>
                          <p className="text-[10px] text-slate-500">{job.assignedStaffCode || 'Staff'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <p className="font-bold text-slate-900">{job.tenantName || 'Resident'}</p>
                      <p className="text-[11px] text-slate-500 truncate">{job.address}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openJobModal(job, false)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-[#00204a] text-slate-700 hover:text-white transition-all cursor-pointer shadow-2xs flex items-center gap-1.5 font-bold text-xs"
                          title="View Details"
                        >
                          <Eye size={14} />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openJobModal(job, true)}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-500 text-amber-800 hover:text-white border border-amber-300 transition-all cursor-pointer shadow-2xs flex items-center gap-1.5 font-bold text-xs"
                          title="Edit Work Order"
                        >
                          <Edit3 size={14} />
                          <span>Edit</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
                })
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* JOB INSPECTION, EDITING & PHOTO ACTION MODAL */}
      <FormModal
        isOpen={!!selectedJob}
        onClose={() => {
          setSelectedJob(null);
          setIsEditingJob(false);
          setModalPhotos([]);
          setModalReportText('');
          setModalSuccessMsg('');
          setModalErrorMsg('');
        }}
        title={selectedJob ? (isEditingJob ? `✏️ Edit Work Order #${selectedJob.jobNumber || selectedJob.id}` : `Work Order #${selectedJob.jobNumber || selectedJob.id} — ${selectedJob.title || ''}`) : ''}
        maxWidth="max-w-2xl"
      >
        {selectedJob && (
          <div className="space-y-4 text-xs">
            {/* Top Navigation Tabs: Overview vs Edit Work Order (Sticky at top of modal) */}
            <div className="sticky -top-5 z-20 bg-white pt-1 pb-3 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2 shadow-xs">
              <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-1.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setIsEditingJob(false)}
                  className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    !isEditingJob ? 'bg-white text-[#00204a] shadow-xs font-black' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye size={14} />
                  <span>Overview & Actions</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingJob(true)}
                  className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    isEditingJob ? 'bg-[#00204a] text-white shadow-xs font-black' : 'text-amber-800 bg-amber-100/70 hover:bg-amber-200 hover:text-amber-900'
                  }`}
                >
                  <Edit3 size={14} />
                  <span>✏️ Edit Work Order</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {(selectedJob.section === 'Completed Jobs' || selectedJob.pipeline_stage === 'Completed Jobs') ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-900 border border-emerald-300">
                    🟢 COMPLETED JOB
                  </span>
                ) : (selectedJob.section === 'Invoiced' || selectedJob.section === 'Invoice' || selectedJob.pipeline_stage === 'Invoiced' || selectedJob.pipeline_stage === 'Invoice') ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-900 border border-blue-300">
                    🔵 INVOICED
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
                    {selectedJob.section || 'SCHEDULED'}
                  </span>
                )}
                {selectedJob.priority === 'URGENT' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-700 border border-red-200">
                    🚨 URGENT
                  </span>
                )}
              </div>
            </div>

            {/* Feedback Notifications */}
            {modalSuccessMsg && (
              <div className="p-3 bg-emerald-100 border border-emerald-300 rounded-xl text-emerald-900 font-bold text-xs flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-700" />
                <span>{modalSuccessMsg}</span>
              </div>
            )}
            {modalErrorMsg && (
              <div className="p-3 bg-red-100 border border-red-300 rounded-xl text-red-900 font-bold text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-700" />
                <span>{modalErrorMsg}</span>
              </div>
            )}

            {/* Reschedule Notice (if this job was previously rescheduled) */}
            {(selectedJob.cancellationReason || selectedJob.previousAppointmentDate) && (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl space-y-1 text-amber-950 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-black text-xs text-amber-950">
                    <AlertCircle size={15} className="text-amber-700 shrink-0" />
                    <span>Appointment Reschedule Notice ({selectedJob.cancellationType === 'TENANT_CANCELLED' ? 'Tenant Request' : 'Office / Staff'})</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-black border border-amber-300">
                    RESCHEDULED
                  </span>
                </div>
                {selectedJob.cancellationReason && (
                  <p className="text-xs font-semibold text-amber-900 italic">
                    &ldquo;{selectedJob.cancellationReason}&rdquo;
                  </p>
                )}
                {selectedJob.previousAppointmentDate && (
                  <p className="text-[11px] text-amber-800 font-medium">
                    Previous slot was: <strong>{selectedJob.previousAppointmentDate}</strong> ({selectedJob.previousAppointmentTime || 'time pending'})
                  </p>
                )}
              </div>
            )}

            {/* ======================================================== */}
            {/* VIEW MODE: DETAILS, PHOTOS & CONTRACTOR ON-SITE ACTIONS */}
            {/* ======================================================== */}
            {!isEditingJob ? (
              <div className="space-y-4">
                {/* Prominent Quick Action Banner to Edit Work Order */}
                <div className="p-3 bg-gradient-to-r from-amber-50 via-sky-50 to-indigo-50 border border-amber-200/80 rounded-xl flex items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Edit3 size={15} />
                    </span>
                    <div>
                      <p className="text-xs font-black text-slate-900">Want to edit this Work Order?</p>
                      <p className="text-[11px] text-slate-600">Modify title, property address, tenant details, assigned tech, date, or status.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditingJob(true)}
                    className="px-3.5 py-2 rounded-xl bg-[#00204a] hover:bg-[#001738] text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Edit3 size={13} /> Edit Work Order
                  </button>
                </div>
                {/* 1. Tenant Details (Bold & Clickable Call) */}
                <div className="p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-xl space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Tenant Details</span>
                    {selectedJob.contactPhone && (
                      <a
                        href={`tel:${selectedJob.contactPhone}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1 rounded-lg shadow-2xs transition-colors cursor-pointer"
                      >
                        <Phone size={12} /> Call Tenant
                      </a>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <User size={14} className="text-indigo-600 shrink-0" />
                      {selectedJob.tenantName || 'Tenant Name Not Provided'}
                    </p>
                    {selectedJob.contactPhone && (
                      <p className="text-xs text-indigo-900 font-bold flex items-center gap-1.5">
                        <Phone size={12} className="text-slate-400 shrink-0" />
                        <a href={`tel:${selectedJob.contactPhone}`} className="underline hover:text-indigo-700">
                          {selectedJob.contactPhone}
                        </a>
                      </p>
                    )}
                    {Array.isArray(selectedJob.contactPhones) && selectedJob.contactPhones.length > 1 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedJob.contactPhones.slice(1).map((p, idx) => (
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
                </div>

                {/* 2. Property Address (Bold & Clickable Google Maps) */}
                <div className="p-3.5 bg-emerald-50/60 border border-emerald-100 rounded-xl space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Property Address</span>
                    {selectedJob.address && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedJob.address)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 px-3 py-1 rounded-lg shadow-2xs transition-colors cursor-pointer"
                      >
                        <MapPin size={12} /> Google Maps
                      </a>
                    )}
                  </div>
                  <p className="text-sm font-bold text-slate-900 leading-snug flex items-start gap-1.5">
                    <MapPin size={15} className="text-emerald-700 shrink-0 mt-0.5" />
                    <span>{selectedJob.address || 'Address Not Provided'}</span>
                  </p>
                </div>

                {/* 3. Schedule & Assigned Staff Bar */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-slate-500" />
                    <span className="font-bold text-slate-900">📅 {selectedJob.scheduledDate || 'Not Scheduled'}</span>
                    <span className="text-slate-400 font-mono">•</span>
                    <span className="font-mono font-bold text-slate-800">⏰ {selectedJob.scheduledTimeSlot || 'Time Slot TBD'}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 font-semibold">Assigned:</span>{' '}
                    <span className="font-bold text-slate-900">{getStaffLabel(selectedJob, 'Technician')}</span>
                  </div>
                </div>

                {/* 3b. Parts Status & Internal Staff Notes */}
                <div className="p-3.5 bg-amber-50/50 border border-amber-200/80 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-900">
                      📦 Parts Status & Staff Notes
                    </span>
                    <button
                      type="button"
                      disabled={savingCalExtras}
                      onClick={handleSaveCalExtras}
                      className="px-2.5 py-1 rounded-lg bg-[#00204a] hover:bg-[#001738] text-white text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50"
                    >
                      {savingCalExtras ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={calPartStatusDraft}
                      onChange={(e) => setCalPartStatusDraft(e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#00204a]"
                    >
                      <option value="">Parts: None</option>
                      <option value="Item Ordered">📦 Item Ordered</option>
                      <option value="Item Delivered">✅ Item Delivered</option>
                    </select>
                    <input
                      type="text"
                      value={calPartItemDraft}
                      onChange={(e) => setCalPartItemDraft(e.target.value)}
                      placeholder="Ordered item name (optional)"
                      className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-[#00204a]"
                    />
                  </div>
                  <div className="space-y-2 pt-1">
                    <StaffNotesHeader count={Array.isArray(selectedJob.staffNotesHistory) ? selectedJob.staffNotesHistory.length : (selectedJob.staffNotes ? 1 : 0)} />
                    <StaffNotesHistoryList notes={selectedJob.staffNotesHistory} fallbackText={selectedJob.staffNotes} />
                    <textarea
                      rows={2}
                      value={calStaffNotesDraft}
                      onChange={(e) => setCalStaffNotesDraft(e.target.value)}
                      placeholder="Write a new staff note (appended with your name & timestamp)..."
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a]"
                    />
                  </div>
                </div>

                {/* 4. Job Description & Task Checklist */}
                {((Array.isArray(selectedJob.jobTasks) && selectedJob.jobTasks.length > 0) || selectedJob.description) && (
                  <div className="p-3.5 rounded-xl bg-amber-50/70 text-slate-800 border border-amber-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-900">Job Description / Scope of Work</p>
                      {Array.isArray(selectedJob.jobTasks) && selectedJob.jobTasks.length > 0 && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white border border-amber-200 text-amber-900">
                          {selectedJob.jobTasks.filter((t) => t.completed).length}/{selectedJob.jobTasks.length} Done
                        </span>
                      )}
                    </div>
                    {Array.isArray(selectedJob.jobTasks) && selectedJob.jobTasks.length > 0 ? (
                      <div className="space-y-1.5">
                        {selectedJob.jobTasks.map((task, idx) => {
                          const isBusy = togglingTaskId === (task.id ?? idx);
                          return (
                            <label
                              key={task.id || idx}
                              className={`flex items-start gap-2.5 text-xs bg-white/95 p-2.5 rounded-lg border transition-colors cursor-pointer select-none ${
                                task.completed
                                  ? 'border-emerald-200 bg-emerald-50/40'
                                  : 'border-amber-200/80 hover:border-amber-400 hover:bg-amber-50/30'
                              } ${isBusy ? 'opacity-60 pointer-events-none' : ''}`}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(task.completed)}
                                disabled={isBusy}
                                onChange={() => handleToggleCalendarJobTask(task.id, idx)}
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                              />
                              <span className={`font-medium leading-snug ${task.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                                {task.text}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-900 font-medium leading-relaxed whitespace-pre-wrap">
                        {selectedJob.description}
                      </p>
                    )}
                  </div>
                )}

                {/* 5. SHARED PHOTOS GALLERY (Visible to Contractor & Office Team) */}
                <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <ImageIcon size={14} className="text-sky-600" />
                      <span>Attached Photos ({selectedJob.attachedPhotos?.length || 0})</span>
                    </h4>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!selectedJob.attachedPhotos || selectedJob.attachedPhotos.length === 0}
                        onClick={() => handleDownloadAllPhotos(selectedJob.attachedPhotos)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 transition-all shadow-2xs ${
                          selectedJob.attachedPhotos && selectedJob.attachedPhotos.length > 0
                            ? 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                            : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                        }`}
                        title={selectedJob.attachedPhotos && selectedJob.attachedPhotos.length > 0 ? "Download all attached photos at once" : "No attached photos to download"}
                      >
                        <Download size={12} />
                        <span>Download All ({selectedJob.attachedPhotos?.length || 0})</span>
                      </button>
                      <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">Visible to Office Team & Contractors</span>
                    </div>
                  </div>

                  {selectedJob.attachedPhotos && selectedJob.attachedPhotos.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                      {selectedJob.attachedPhotos.map((photo, pIdx) => {
                        const rawUrl = photo.file_path || photo.filePath || photo;
                        const fullUrl = resolveMediaUrl(rawUrl);
                        const photoKey = `${selectedJob.id}-${photo.id || pIdx}`;
                        const isBroken = Boolean(failedModalPhotos[photoKey]);
                        return (
                          <div
                            key={pIdx}
                            onClick={() => window.open(fullUrl, '_blank')}
                            className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-square bg-slate-100 cursor-pointer shadow-2xs hover:shadow-md transition-all"
                            title={isBroken ? 'Legacy photo file unavailable on server' : 'Click to view full photo'}
                          >
                            {isBroken ? (
                              <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-slate-100 text-slate-500">
                                <AlertCircle size={18} className="text-rose-400 mb-1" />
                                <span className="text-[9px] font-bold leading-tight">Photo unavailable</span>
                                <span className="text-[8px] text-slate-400 truncate max-w-full mt-0.5">
                                  {photo.file_name || photo.fileName || 'Legacy file'}
                                </span>
                              </div>
                            ) : (
                              <>
                                <img
                                  src={fullUrl}
                                  alt={photo.file_name || `Photo ${pIdx + 1}`}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  onError={() => setFailedModalPhotos(prev => ({ ...prev, [photoKey]: true }))}
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[10px] font-bold">
                                  <Eye size={16} />
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic py-1">No photos attached to this work order yet.</p>
                  )}

                  {/* Photo Uploader (Usable by both Office Team and Contractor) */}
                  <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                    <label className="flex-1 cursor-pointer">
                      <div className="py-2 px-3 border border-dashed border-sky-400 bg-sky-50/70 hover:bg-sky-100/70 rounded-xl text-center text-xs font-bold text-sky-800 flex items-center justify-center gap-2 transition-colors">
                        <Camera size={14} />
                        <span>{modalUploading ? 'Uploading Photos...' : '+ Upload Photos (Contractor & Office Team can see)'}</span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={modalUploading}
                        onChange={handleModalPhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* 5b. FULL STAGE, RESCHEDULE & VISIT HISTORY TIMELINE (WITH PHOTOS & REPORTS) */}
                {selectedJob.jobTimeline && selectedJob.jobTimeline.length > 0 && (
                  <JobHistoryTimeline timeline={selectedJob.jobTimeline} />
                )}

                {/* 6. CONTRACTOR ON-SITE COMPLETION ACTIONS */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#00204a] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                    <Wrench size={14} className="text-sky-600" />
                    {['Completed Jobs', 'Invoiced', 'Invoice'].includes(selectedJob.section || selectedJob.pipeline_stage)
                      ? 'Contractor Completion Report'
                      : 'New Visit Completion Report'}
                  </h4>
                  {!['Completed Jobs', 'Invoiced', 'Invoice'].includes(selectedJob.section || selectedJob.pipeline_stage) &&
                    Array.isArray(selectedJob.completionReports) && selectedJob.completionReports.length > 0 && (
                      <p className="text-[11px] text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg px-2.5 py-1.5 font-semibold">
                        ℹ️ {selectedJob.completionReports.length} previous visit report{selectedJob.completionReports.length > 1 ? 's are' : ' is'} preserved in the History Timeline above. Enter only your new visit notes below.
                      </p>
                    )}

                  {/* Work Completion Report Textarea */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Work Completion Notes / Notes for Manager
                    </label>
                    <textarea
                      rows={2}
                      value={modalReportText}
                      onChange={(e) => setModalReportText(e.target.value)}
                      placeholder="Describe repair work completed (e.g. replaced leaking valve, tested heating, work complete)..."
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-white font-medium focus:outline-none focus:border-[#00204a]"
                    />
                  </div>

                  {/* Hours & Complete Submit Button */}
                  <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                    <div className="w-full sm:w-36 flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5">
                      <Clock size={13} className="text-slate-400 shrink-0" />
                      <span className="text-[11px] font-bold text-slate-500">Hours:</span>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="12"
                        value={modalHoursSpent}
                        onChange={(e) => setModalHoursSpent(e.target.value)}
                        className="w-12 text-xs font-bold text-slate-800 focus:outline-none text-center"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={modalSubmitting}
                      onClick={handleModalCompleteJob}
                      className="w-full sm:flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <CheckCircle2 size={15} />
                      <span>{modalSubmitting ? 'Completing...' : 'Complete Work Order & Submit Report'}</span>
                    </button>

                    {!isTechnician && (
                      <button
                        type="button"
                        disabled={modalSubmitting}
                        onClick={handleModalRescheduleDueToTenant}
                        className="w-full sm:w-auto py-2.5 px-3.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-xs rounded-xl shadow-2xs transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                        title="Move job back to Jobs Waiting Booking & send tenant re-booking link"
                      >
                        <span>📅 Reschedule due to tenant</span>
                      </button>
                    )}
                    {(user?.role === 'OFFICE_ADMIN' || user?.role === 'OFFICE_TEAM' || user?.role === 'SUPER_ADMIN') && (
                      <button
                        type="button"
                        disabled={remindingContractor}
                        onClick={() => handleRemindContractor(selectedJob.id)}
                        className="w-full sm:w-auto py-2.5 px-3.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 font-extrabold text-xs rounded-xl shadow-2xs transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                        title="Send instant SMS reminder to contractor & enable daily reminders until photos/report uploaded"
                      >
                        <Bell size={13} className={remindingContractor ? 'animate-bounce' : ''} />
                        <span>{remindingContractor ? 'Sending...' : '🔔 Remind Contractor'}</span>
                      </button>
                    )}
                  </div>

                  {/* Link to Full Portal */}
                  <div className="pt-2 border-t border-slate-200 text-center">
                    <a
                      href={`/maintenance/my-tasks?jobId=${selectedJob.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:text-sky-900 hover:underline"
                    >
                      Open Full Task Portal (Materials & Inventory Picker) <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              /* ======================================================== */
              /* EDIT MODE: EDIT WORK ORDER FORM FOR ADMIN & OFFICE TEAM  */
              /* ======================================================== */
              <div className="space-y-3.5 bg-slate-50/70 p-4 border border-slate-200 rounded-xl">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-black uppercase tracking-wider text-[#00204a] flex items-center gap-1.5">
                    <Edit3 size={14} className="text-sky-600" /> Edit Work Order Details
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingJob(false)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 hover:text-slate-900 hover:bg-slate-100 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <Eye size={13} /> View Overview
                  </button>
                </div>

                {/* Job Title */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Work Order Title *</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:border-[#00204a]"
                    placeholder="e.g. Boiler Repair / Leak Inspection"
                  />
                </div>

                {/* Property Address */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Property Address *</label>
                  <input
                    type="text"
                    value={editForm.address}
                    onChange={(e) => setEditForm(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium text-xs focus:outline-none focus:border-[#00204a]"
                    placeholder="Full property address"
                  />
                </div>

                {/* Resident / Tenant Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Tenant Name</label>
                    <input
                      type="text"
                      value={editForm.tenantName}
                      onChange={(e) => setEditForm(prev => ({ ...prev, tenantName: e.target.value }))}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium text-xs focus:outline-none focus:border-[#00204a]"
                      placeholder="Tenant full name"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <MultiPhoneEditor
                      label="Tenant Phone Numbers"
                      phones={editForm.contactPhones || [{ name: '', phone: '' }]}
                      onChange={(phones) => {
                        const { primaryPhone } = normalizePhonesForSubmit(phones);
                        setEditForm(prev => ({
                          ...prev,
                          contactPhones: phones,
                          contactPhone: primaryPhone || '',
                        }));
                      }}
                      placeholder="+44..."
                    />
                  </div>
                </div>

                {/* Assigned Technician & Pipeline Stage */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Assigned Technician</label>
                    <select
                      value={editForm.assignedStaffId}
                      onChange={(e) => setEditForm(prev => ({ ...prev, assignedStaffId: e.target.value }))}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:border-[#00204a] cursor-pointer"
                    >
                      <option value="">Unassigned (Requires Tech)</option>
                      {staffList.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.staffCode || 'Tech'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Pipeline Stage</label>
                    <select
                      value={editForm.section}
                      onChange={(e) => setEditForm(prev => ({ ...prev, section: e.target.value }))}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:border-[#00204a] cursor-pointer"
                    >
                      <option value="Quotes">Quotes</option>
                      <option value="Jobs Waiting Booking">Jobs Waiting Booking</option>
                      <option value="Jobs">Active Jobs</option>
                      <option value="Completed Jobs">Completed Jobs</option>
                      <option value="Invoiced">Invoiced</option>
                    </select>
                  </div>
                </div>

                {/* Date & Time Slot */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Scheduled Date</label>
                    <input
                      type="date"
                      value={editForm.scheduledDate}
                      onChange={(e) => setEditForm(prev => ({ ...prev, scheduledDate: e.target.value }))}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:border-[#00204a] cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Time Slot</label>
                    <input
                      type="text"
                      value={editForm.scheduledTimeSlot}
                      onChange={(e) => {
                        const nextSlot = e.target.value;
                        const parsed = parseTimeSlotHours(nextSlot, editForm.durationHours);
                        setEditForm(prev => ({
                          ...prev,
                          scheduledTimeSlot: nextSlot,
                          ...(parsed.hasRange ? { durationHours: parsed.durationHours } : {}),
                        }));
                      }}
                      placeholder="09:00 - 10:30"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:border-[#00204a]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Priority</label>
                    <select
                      value={editForm.priority}
                      onChange={(e) => setEditForm(prev => ({ ...prev, priority: e.target.value }))}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:border-[#00204a] cursor-pointer"
                    >
                      <option value="NORMAL">Normal</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </div>
                </div>

                {/* Job Description / Tickable Task Boxes */}
                <JobTasksEditor
                  label="Job Description / Tickable Boxes"
                  tasks={editForm.jobTasks || [{ id: 'task-1', text: '', completed: false }]}
                  onChange={(nextTasks) =>
                    setEditForm(prev => ({
                      ...prev,
                      jobTasks: nextTasks,
                      description: tasksToDescriptionText(nextTasks),
                    }))
                  }
                  placeholder="Describe task item..."
                />

                {/* Edit Action Buttons */}
                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    disabled={isSavingEdit}
                    onClick={() => setIsEditingJob(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSavingEdit}
                    onClick={handleSaveEditJob}
                    className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] shadow-md transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Save size={14} />
                    <span>{isSavingEdit ? 'Saving Changes...' : 'Save Work Order'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </FormModal>

      {/* ======================================================== */}
      {/* RESCHEDULE DUE TO TENANT IN-APP MODAL (CLEAN UI)         */}
      {/* ======================================================== */}
      <FormModal
        isOpen={rescheduleModalOpen && !!selectedJob}
        onClose={() => {
          if (!rescheduling) setRescheduleModalOpen(false);
        }}
        title="📅 Reschedule Appointment Due to Tenant"
        subtitle={`Work Order #${selectedJob?.jobNumber || selectedJob?.id || ''} — ${selectedJob?.title || ''}`}
        size="md"
      >
        <div className="space-y-4 p-1">
          {/* Explanation Alert */}
          <div className="p-3.5 bg-amber-50/90 border border-amber-300 rounded-2xl text-amber-950 text-xs space-y-1.5 shadow-2xs">
            <p className="font-extrabold flex items-center gap-1.5 text-amber-900 text-xs">
              <span>⚠️</span> Automated Tenant Rescheduling
            </p>
            <p className="leading-relaxed">
              This will <strong>clear the scheduled appointment</strong> from the calendar, move this work order back to <strong>Jobs Waiting Booking</strong>, and automatically send an <strong>SMS with a self-service rebooking link</strong> to the tenant.
            </p>
          </div>

          {/* Tenant Details Card */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-semibold">Tenant Name:</span>
              <span className="font-bold text-slate-800">{selectedJob?.tenantName || 'Resident'}</span>
            </div>
            {selectedJob?.contactPhone && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-semibold">Contact Phone:</span>
                <span className="font-bold text-indigo-700">{selectedJob.contactPhone}</span>
              </div>
            )}
            {selectedJob?.scheduledDate && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-semibold">Current Booking:</span>
                <span className="font-bold text-slate-800">
                  {selectedJob.scheduledDate} {selectedJob.scheduledTimeSlot ? `(${selectedJob.scheduledTimeSlot})` : ''}
                </span>
              </div>
            )}
          </div>

          {/* Reason Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
              <span>Select Reason for Reschedule:</span>
              <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              {[
                'Tenant not home / No access',
                'Tenant requested a different date/time',
                'Tenant unwell / Emergency',
                'Contractor arrived on site but could not gain entry',
                'Other reason'
              ].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRescheduleReason(r)}
                  className={`px-3 py-2 text-left text-xs rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                    rescheduleReason === r
                      ? 'bg-amber-100/90 border-amber-400 font-bold text-amber-950 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <span>{r}</span>
                  {rescheduleReason === r && <Check size={14} className="text-amber-800 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* Additional Notes */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-800">
              Additional Details / Notes (Optional):
            </label>
            <textarea
              rows={2}
              value={rescheduleNotes}
              onChange={(e) => setRescheduleNotes(e.target.value)}
              placeholder="e.g. Knocked on door 3 times, tenant called asking for afternoon slot..."
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-white font-medium focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Modal Actions */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={rescheduling}
              onClick={() => setRescheduleModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={rescheduling}
              onClick={handleConfirmRescheduleDueToTenant}
              className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-600 text-white shadow-md transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              {rescheduling ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Rescheduling...</span>
                </>
              ) : (
                <>
                  <span>Confirm Reschedule & Send Tenant SMS</span>
                </>
              )}
            </button>
          </div>
        </div>
      </FormModal>
    </div>
  );
}
