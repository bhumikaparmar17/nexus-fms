import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Plus, Search, User, MapPin, Calendar as CalendarIcon,
  Copy, Check, FileText, CheckCircle2, Wrench, Clock,
  Loader2, RefreshCw, PoundSterling, TrendingUp, TrendingDown,
  Trash2, Pencil, AlertTriangle, ExternalLink, Image as ImageIcon,
  Boxes, LayoutGrid, Receipt, Mail, Download, Bell, Camera, History, MessageSquare, ArrowUpDown,
  CheckSquare, Square, Phone
} from 'lucide-react';
import JobTasksEditor, { initTaskBoxesFromJob, normalizeTaskBoxesForSubmit, tasksToDescriptionText } from '../../components/forms/JobTasksEditor';
import MultiPhoneEditor, { initPhonesFromRecord, normalizePhonesForSubmit } from '../../components/forms/MultiPhoneEditor';
import { jobService } from '../../services/jobService';
import { staffService } from '../../services/staffService';
import { staffPortalService } from '../../services/staffPortalService';
import { tenantService } from '../../services/tenantService';
import { mapService } from '../../services/mapService';
import FormModal from '../../components/modals/FormModal';
import { FormField, SelectField } from '../../components/forms/FormFields';
import { staggerContainer, staggerItem } from '../../utils/motionVariants';
import Toast from '../../components/common/Toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PrintableInvoice from '../../components/maintenance/PrintableInvoice';
import StaffNotesHistoryList, { StaffNotesHeader } from '../../components/common/StaffNotesHistoryList';
import JobHistoryTimeline from '../../components/maintenance/JobHistoryTimeline';
import { resolveMediaUrl } from '../../utils/mediaResolver';
import {
  parseTimeSlotHours,
  getEffectiveDurationHours,
  formatDurationOption,
  recomputeSlotEndFromDuration,
} from '../../utils/durationSlot';
import { compareByDateField } from '../../utils/dateSort';

const SECTIONS = [
  { id: 'Quotes', label: 'Quotes', icon: FileText, color: 'text-cyan-400', border: 'border-cyan-500/30', bg: 'bg-cyan-500/10' },
  { id: 'READY_TO_QUOTE', label: 'Ready to Quote', icon: ImageIcon, color: 'text-violet-400', border: 'border-violet-500/30', bg: 'bg-violet-500/10' },
  { id: 'Completed Quotes', label: 'Completed Quotes', icon: CheckCircle2, color: 'text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10' },
  { id: 'Jobs Waiting Booking', label: 'Jobs Waiting Booking', icon: Clock, color: 'text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/10' },
  { id: 'Jobs', label: 'Jobs', icon: Wrench, color: 'text-blue-400', border: 'border-blue-500/30', bg: 'bg-blue-500/10' },
  { id: 'Completed Jobs', label: 'Completed Jobs', icon: CheckCircle2, color: 'text-purple-400', border: 'border-purple-500/30', bg: 'bg-purple-500/10' },
  { id: 'Invoiced', label: 'Invoiced', icon: Receipt, color: 'text-rose-500', border: 'border-rose-500/30', bg: 'bg-rose-500/10' },
];

export const isJobOverdueInCompleted = (job) => {
  if (!job) return false;
  if (!isJobInStage(job.section, 'Completed Jobs')) return false;

  const dateVal = job.completionReport?.completedAt || job.scheduledDate || job.updatedAtRaw || job.updatedAt || job.createdAt;
  if (!dateVal) return false;

  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return false;
    const now = new Date();
    const diffHours = (now.getTime() - d.getTime()) / (1000 * 60 * 60);
    return diffHours >= 48;
  } catch {
    return false;
  }
};

const isJobInStage = (jobSection, stageId) => {
  if (!jobSection) return stageId === 'Quotes';
  if (jobSection === stageId) return true;
  if ((stageId === 'READY_TO_QUOTE' || stageId === 'Ready to Quote') && (jobSection === 'Ready to Quote' || jobSection === 'READY_TO_QUOTE')) return true;
  if (stageId === 'Invoiced' && jobSection === 'Invoice') return true;
  if (stageId === 'Invoice' && jobSection === 'Invoiced') return true;
  return false;
};

export const DURATION_OPTIONS = [
  { value: '0.5', label: '0.5 Hours (30 mins)' },
  { value: '1.0', label: '1.0 Hour' },
  { value: '1.5', label: '1.5 Hours' },
  { value: '2.0', label: '2.0 Hours' },
  { value: '2.5', label: '2.5 Hours' },
  { value: '3.0', label: '3.0 Hours' },
  { value: '3.5', label: '3.5 Hours' },
  { value: '4.0', label: '4.0 Hours (Half Day)' },
  { value: '5.0', label: '5.0 Hours' },
  { value: '6.0', label: '6.0 Hours' },
  { value: '7.0', label: '7.0 Hours' },
  { value: '8.0', label: '8.0 Hours (Full Day)' },
];

const initialFormState = {
  title: '',
  managerName: '',
  tenantId: '',
  contactPhone: '',
  contactPhones: [{ name: '', phone: '' }],
  contactEmail: '',
  address: '',
  description: '',
  jobTasks: [{ id: 'task_1', text: '', completed: false }],
  durationHours: '1.5',
  assignedStaffIds: [],
  priority: 'NORMAL',
  section: 'Quotes',
};

export const resolveJobSchedule = (job) => {
  if (!job) return { hasSchedule: false, display: 'Unscheduled', date: null, time: null };
  
  const rawDate = job.scheduledDate || job.scheduled_date || job.bookedDate || job.booked_date || job.bookingDetails?.date || job.selectedDate || job.appointmentDate || job.date || null;
  const rawTime = job.scheduledTimeSlot || job.scheduled_time_slot || job.bookedTimeSlot || job.booked_time_slot || job.bookingDetails?.timeSlot || job.selectedTimeSlot || job.timeSlot || job.time || job.scheduledTime || '';
  
  if (!rawDate || rawDate === 'null' || rawDate === 'undefined' || rawDate === 'Unscheduled') {
    return { hasSchedule: false, display: 'Unscheduled', date: null, time: null };
  }
  
  let cleanDate = String(rawDate).trim();
  if (cleanDate.includes('T')) {
    cleanDate = cleanDate.split('T')[0];
  } else if (cleanDate.includes(' ')) {
    cleanDate = cleanDate.split(' ')[0];
  }
  
  const timeText = rawTime && String(rawTime).trim() ? ` (${String(rawTime).trim()})` : '';
  return {
    hasSchedule: true,
    date: cleanDate,
    time: rawTime,
    display: `📅 ${cleanDate}${timeText}`,
  };
};

export const formatJobDisplayTitle = (job) => {
  if (!job) return 'Work Order Details';
  
  const rawTitle = (typeof job === 'string' ? job : (job.title || '')).trim();

  const extRef = (job && typeof job === 'object' ? (job.workOrderReference || job.work_order_reference || job.reference || '') : '').trim();

  // If already in client format: REF/domain-POSTCODE - Words
  const clientFormatMatch = rawTitle.match(/^([A-Za-z0-9_-]+)\/([A-Za-z0-9_.-]+-[A-Za-z0-9]+)\s*-\s*(.+)$/i);
  if (clientFormatMatch) {
    const existingRef = clientFormatMatch[1];
    const existingMiddle = clientFormatMatch[2];
    const existingWords = clientFormatMatch[3];
    if (existingRef.startsWith('JOB-2026-') && extRef && !extRef.startsWith('JOB-2026-')) {
      return `${extRef}/${existingMiddle} - ${existingWords}`;
    }
    return rawTitle;
  }
  // If there is NO external client reference, keep the clean original title!
  if (!extRef || extRef.startsWith('JOB-2026-')) {
    return rawTitle || (job.jobNumber ? `Work Order #${job.jobNumber}` : 'Work Order Details');
  }

  const ref = extRef.trim();
  const email = (job.original_sender_email || job.originalSenderEmail || job.managerEmail || job.manager_email || '').trim();
  const address = (job.address || job.property_address || '').trim();
  const agent = (job.managerName || job.manager_name || 'Agent').trim();

  // Extract domain
  let domain = '';
  const emailMatch = email.match(/@([A-Za-z0-9.-]+)/);
  if (emailMatch) {
    const labels = emailMatch[1].toLowerCase().replace(/\.+$/, '').split('.').filter(Boolean);
    if (labels.length > 1) labels.pop();
    if (labels.length > 1 && ['co', 'com', 'org', 'net', 'gov', 'ltd'].includes(labels[labels.length - 1])) {
      labels.pop();
    }
    domain = labels[labels.length - 1] || '';
  }
  if (!domain && agent && agent !== 'Agent') {
    domain = agent.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
  }
  if (!domain) domain = 'client';

  // Extract postcode outward
  let postcode = '';
  const pcMatch = address.match(/\b([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})\b/i);
  if (pcMatch) {
    postcode = pcMatch[1].toUpperCase();
  } else {
    const pcOutMatch = address.match(/\b([A-Z]{1,2}\d[A-Z\d]?)\b/i);
    if (pcOutMatch) postcode = pcOutMatch[1].toUpperCase();
  }

  // Remove generic prefixes
  let issue = rawTitle
    .replace(/^WORK\s+ORDERS?\s*[-:]?\s*/i, '')
    .replace(/^Works?\s+Order\s+(?:for\s+)?/i, '')
    .replace(/^Maintenance\s+Request\s*[-:]?\s*/i, '')
    .replace(/^Job\s+Request\s*[-:]?\s*/i, '')
    .trim();

  // If old format [Ref] / [Agent] - [Issue], extract only the issue part
  if (issue.includes(' / ') && issue.includes(' - ')) {
    issue = issue.split(' - ').slice(1).join(' - ').trim();
  } else if (issue.includes(' - ')) {
    issue = issue.split(' - ').pop().trim();
  } else if (issue.includes(':')) {
    issue = issue.split(':').pop().trim();
  }

  if (agent && agent !== 'Agent') {
    const escAgent = agent.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    issue = issue.replace(new RegExp('\\b' + escAgent + '\\b', 'gi'), ' ');
  }

  if (address) {
    const firstAddrPart = address.split(',')[0].trim();
    if (firstAddrPart && issue.toLowerCase().includes(firstAddrPart.toLowerCase())) {
      issue = issue.replace(new RegExp(firstAddrPart, 'i'), '').trim();
      issue = issue.replace(/^[-:, ]+/, '').trim();
    }
  }

  if (!issue || issue.length < 2 || /^\d+\s+[A-Za-z]+/.test(issue)) {
    if (job.description && job.description.length > 3) {
      issue = job.description.split(/[\r\n.]/)[0].slice(0, 40).trim();
    } else {
      issue = 'Maintenance Request';
    }
  }

  const words = issue
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\w\s'&-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && w !== '-')
    .slice(0, 4)
    .join(' ')
    .trim() || 'Maintenance Request';

  const middle = [domain, postcode].filter(Boolean).join('-');
  return middle ? `${ref}/${middle} - ${words}` : `${ref} - ${words}`;
};

export default function MaintenancePipelinePage() {
  const { user } = useAuth();
  const isOfficeTeam = user?.role === 'OFFICE_TEAM' || user?.roleKey === 'office-team';
  const isOfficeAdmin = user?.role === 'OFFICE_ADMIN' || user?.roleKey === 'office-admin';
  const visibleSections = isOfficeTeam ? SECTIONS.filter(s => s.id !== 'Invoiced') : SECTIONS;
  const [searchParams, setSearchParams] = useSearchParams();
  const stageParam = searchParams.get('stage');
  const rawInitialStage = stageParam === 'Invoice' ? 'Invoiced' : (stageParam === 'Ready to Quote' ? 'READY_TO_QUOTE' : (stageParam || 'Quotes'));
  const initialStage = isOfficeTeam && rawInitialStage === 'Invoiced' ? 'Quotes' : rawInitialStage;

  const [jobs, setJobs] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState(initialStage);

  // Sync active tab whenever stage query param in URL changes
  useEffect(() => {
    if (stageParam) {
      const targetStage = stageParam === 'Invoice' ? 'Invoiced' : (stageParam === 'Ready to Quote' ? 'READY_TO_QUOTE' : stageParam);
      setActiveTab(isOfficeTeam && targetStage === 'Invoiced' ? 'Quotes' : targetStage);
    }
  }, [stageParam, isOfficeTeam]);

  // Modals state
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [jobToDelete, setJobToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [copiedToken, setCopiedToken] = useState(null);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState(initialFormState);
  const [suggestion, setSuggestion] = useState(null);
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);
  const [quoteInput, setQuoteInput] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);
  const [remindingContractor, setRemindingContractor] = useState(false);
  const [remindingContractorCardId, setRemindingContractorCardId] = useState(null);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [remindingBookingId, setRemindingBookingId] = useState(null);
  const [remindingQuoteId, setRemindingQuoteId] = useState(null);
  const [bulkRemindingSection, setBulkRemindingSection] = useState(null);
  const [staffNotesDraft, setStaffNotesDraft] = useState('');
  const [partStatusDraft, setPartStatusDraft] = useState('');
  const [partItemDraft, setPartItemDraft] = useState('');
  const [savingJobExtras, setSavingJobExtras] = useState(false);

  useEffect(() => {
    if (selectedJob) {
      setStaffNotesDraft('');
      setPartStatusDraft(selectedJob.partOrderStatus || '');
      setPartItemDraft(selectedJob.partOrderItem || '');
    }
  }, [selectedJob?.id]);

  const handleSaveJobExtras = async () => {
    if (!selectedJob || savingJobExtras) return;
    setSavingJobExtras(true);
    try {
      const payload = {
        partOrderStatus: partStatusDraft || null,
        partOrderItem: partItemDraft.trim() || null,
      };
      if (staffNotesDraft.trim()) {
        payload.appendStaffNote = staffNotesDraft.trim();
      }
      const res = await jobService.updateJobStatus(selectedJob.id, payload);
      const updatedJob = res?.data;
      const mergedUpdate = {
        partOrderStatus: payload.partOrderStatus,
        partOrderItem: payload.partOrderItem,
        ...(updatedJob?.staffNotesHistory ? { staffNotesHistory: updatedJob.staffNotesHistory } : {}),
        ...(updatedJob?.staffNotes !== undefined ? { staffNotes: updatedJob.staffNotes } : {}),
      };
      setSelectedJob(prev => prev ? { ...prev, ...mergedUpdate } : prev);
      setJobs(prev => prev.map(j => (j.id === selectedJob.id ? { ...j, ...mergedUpdate } : j)));
      setStaffNotesDraft('');
      showToast('✓ Staff note & parts status saved.', 'success');
    } catch (err) {
      showToast(`⚠️ Update failed: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setSavingJobExtras(false);
    }
  };

  const handleResendBookingReminder = async (jobId) => {
    if (!jobId || remindingBookingId) return;
    setRemindingBookingId(jobId);
    try {
      const res = await jobService.resendBookingRequest(jobId);
      showToast(res.data?.message || res.message || '✓ Booking reminder SMS sent to tenant.', 'success');
    } catch (err) {
      showToast(`⚠️ Reminder Failed: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setRemindingBookingId(null);
    }
  };

  const handleResendQuoteReminder = async (jobId) => {
    if (!jobId || remindingQuoteId) return;
    setRemindingQuoteId(jobId);
    try {
      const res = await jobService.resendQuoteRequest(jobId);
      showToast(res.data?.message || res.message || '✓ Quote photo request SMS sent to tenant.', 'success');
    } catch (err) {
      showToast(`⚠️ Reminder Failed: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setRemindingQuoteId(null);
    }
  };

  const handleBulkRemind = async (section, count) => {
    if (bulkRemindingSection) return;
    const isBooking = section === 'Jobs Waiting Booking' || section === 'Jobs Awaiting Booking' || section === 'Waiting Job Booking';
    const confirmMsg = isBooking
      ? `Are you sure you want to send booking reminder SMS messages to all ${count} tenants in Jobs Waiting Booking?`
      : `Are you sure you want to send quote photo reminder SMS messages to all ${count} tenants in Quotes?`;

    if (!window.confirm(confirmMsg)) return;

    setBulkRemindingSection(section);
    try {
      const res = await jobService.bulkSendReminders(isBooking ? 'Jobs Waiting Booking' : 'Quotes');
      showToast(res.data?.message || res.message || `✓ Reminders dispatched to all tenants in ${section}.`, 'success');
    } catch (err) {
      showToast(`⚠️ Bulk Reminder Failed: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setBulkRemindingSection(null);
    }
  };

  const handleRemindContractor = async (jobId) => {
    if (!jobId) return;
    setRemindingContractor(true);
    setRemindingContractorCardId(jobId);
    try {
      const res = await jobService.remindContractor(jobId);
      showToast(res.data?.message || res.message || '✓ Daily reminder active. SMS sent to contractor.', 'success');
    } catch (err) {
      showToast(`⚠️ Reminder Failed: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setRemindingContractor(false);
      setRemindingContractorCardId(null);
    }
  };
  const [sendingQuoteToManager, setSendingQuoteToManager] = useState(false);

  // Resident Creation Modal States
  const [createResidentOpen, setCreateResidentOpen] = useState(false);
  const [residentForm, setResidentForm] = useState({ name: '', phone: '', additionalPhones: [{ name: '', phone: '' }], email: '', address: '' });
  const [savingResident, setSavingResident] = useState(false);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Sync quoteInput when a job is selected
  useEffect(() => {
    if (selectedJob) {
      setQuoteInput(selectedJob.quoteAmount != null ? String(selectedJob.quoteAmount) : '');
    }
  }, [selectedJob?.id, selectedJob?.quoteAmount]);

  // Real-time completion report & proof photos fetch when a job is inspected
  useEffect(() => {
    if (selectedJob && selectedJob.id) {
      jobService.getJobCompletion(selectedJob.id)
        .then(res => {
          if (res?.data) {
            setSelectedJob(prev => {
              if (prev && prev.id === selectedJob.id) {
                return {
                  ...prev,
                  completionPhotos: res.data.photos || prev.completionPhotos || [],
                  completionReport: res.data.report || prev.completionReport || null,
                  completionReports: res.data.reports || prev.completionReports || [],
                  cancellationPhotos: res.data.cancellationPhotos || prev.cancellationPhotos || [],
                  completionMaterials: res.data.materials || prev.completionMaterials || [],
                };
              }
              return prev;
            });
          }
        })
        .catch(() => { });

      // Fetch assignment, reschedule, stage & full visit timeline logs
      jobService.getJobHistory(selectedJob.id)
        .then(res => {
          if (res) {
            setSelectedJob(prev => {
              if (prev && prev.id === selectedJob.id) {
                return {
                  ...prev,
                  assignmentHistory: Array.isArray(res.data) ? res.data : (res.data?.data || []),
                  appointmentHistory: res.appointmentHistory || res.data?.appointmentHistory || [],
                  jobTimeline: res.timeline || res.data?.timeline || [],
                };
              }
              return prev;
            });
          }
        })
        .catch(() => { });

      // Fetch full job details including customer/completion photos, staff notes history & tenant communication/SMS logs
      jobService.getJobById(selectedJob.id)
        .then(res => {
          const jData = res?.data || res;
          if (jData) {
            setSelectedJob(prev => {
              if (prev && prev.id === selectedJob.id) {
                return {
                  ...prev,
                  customerPhotos: Array.isArray(jData.customerPhotos) ? jData.customerPhotos : (prev.customerPhotos || []),
                  customerPhotosCount: jData.customerPhotosCount ?? jData.customerPhotos?.length ?? prev.customerPhotosCount ?? 0,
                  completionPhotos: (Array.isArray(jData.completionPhotos) && jData.completionPhotos.length > 0)
                    ? jData.completionPhotos
                    : (prev.completionPhotos || []),
                  completionPhotosCount: jData.completionPhotosCount ?? prev.completionPhotosCount ?? 0,
                  staffNotesHistory: Array.isArray(jData.staffNotesHistory) ? jData.staffNotesHistory : prev.staffNotesHistory,
                  ...(jData.communicationLogs ? {
                    communicationLogs: jData.communicationLogs,
                    communicationLogsCount: jData.communicationLogsCount || jData.communicationLogs.length,
                  } : {}),
                };
              }
              return prev;
            });
          }
        })
        .catch(() => { });

      // Fallback: If scheduledDate or time is missing, resolve directly from public booking request
      if (selectedJob.secureToken && (!selectedJob.scheduledDate || !selectedJob.scheduledTimeSlot)) {
        jobService.getPublicRequest(selectedJob.secureToken)
          .then(res => {
            const bData = res?.data?.data || res?.data;
            if (bData) {
              const bDate = bData.selectedDate || bData.bookingDetails?.date;
              const bTime = bData.selectedTimeSlot || bData.bookingDetails?.timeSlot;
              if (bDate || bTime) {
                setSelectedJob(prev => {
                  if (prev && prev.id === selectedJob.id) {
                    return {
                      ...prev,
                      scheduledDate: prev.scheduledDate || bDate,
                      scheduledTimeSlot: prev.scheduledTimeSlot || bTime,
                      bookedDate: bDate,
                      bookedTimeSlot: bTime,
                    };
                  }
                  return prev;
                });
              }
            }
          })
          .catch(() => { });
      }
    }
  }, [selectedJob?.id]);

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

  const handleAdminPhotoUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !selectedJob?.id) return;
    try {
      setUploadingPhotos(true);
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append('photos', files[i]);
      }
      const res = await staffPortalService.uploadProofPhotos(selectedJob.id, formData);
      showToast(`✓ Successfully uploaded ${res.count || files.length} photo(s)!`, 'success');

      // Refresh job details to update modal images
      try {
        const updated = await jobService.getJobById(selectedJob.id);
        if (updated?.data) {
          const full = updated.data;
          setSelectedJob(prev => ({
            ...prev,
            ...full,
            customerPhotos: full.customerPhotos || full.residentPhotos || prev?.customerPhotos || [],
            attachedPhotos: [
              ...(full.customerPhotos || []),
              ...(full.completionPhotos || []),
              ...(full.residentPhotos || []),
              ...(full.photoUrls || []).map(url => ({ file_path: url, file_name: 'Reference Photo' })),
            ],
          }));
        }
      } catch {}
      await loadJobs();
    } catch (err) {
      showToast(`Photo upload failed: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const handlePipelineRescheduleDueToTenant = async () => {
    if (!selectedJob) return;
    const reason = window.prompt(
      'Reschedule Due to Tenant:\nPlease enter reason (e.g. Tenant not home / requested reschedule):',
      'Tenant not home / requested reschedule'
    );
    if (reason === null) return;
    try {
      const formData = new FormData();
      formData.append('cancellationType', 'TENANT_CANCELLED');
      formData.append('reason', reason.trim() || 'Tenant not home / requested reschedule');
      formData.append('notes', 'Admin rescheduled job due to tenant from Pipeline');

      const { staffPortalService } = await import('../../services/staffPortalService');
      await staffPortalService.cancelJob(selectedJob.id, formData);
      showToast('✓ Job moved back to Jobs Waiting Booking. SMS sent to tenant to reschedule.', 'success');
      setSelectedJob(null);
      await loadPipelineData();
    } catch (err) {
      showToast(`⚠️ Reschedule Failed: ${err.response?.data?.message || err.message}`, 'error');
    }
  };

  const handleSaveQuote = async () => {
    if (!selectedJob) return;
    const val = parseFloat(quoteInput);
    if (isNaN(val) || val < 0) { showToast('Please enter a valid amount.', 'error'); return; }
    setSavingQuote(true);
    try {
      await jobService.updateJobStatus(selectedJob.id, { quote_amount: val });
      setSelectedJob(prev => ({ ...prev, quoteAmount: val }));
      await loadPipelineData();
      showToast('✓ Total Job Charge saved.');
    } catch (err) {
      showToast(err.message || 'Failed to save charge.', 'error');
    } finally {
      setSavingQuote(false);
    }
  };

  const handleSendQuoteToManager = async () => {
    if (!selectedJob) return;
    const val = parseFloat(quoteInput || selectedJob.quoteAmount || 0);
    const mgrEmail = selectedJob.managerEmail || selectedJob.contactEmail || '';
    setSendingQuoteToManager(true);
    try {
      await jobService.sendQuoteToManager(selectedJob.id, {
        quote_amount: val,
        manager_email: mgrEmail,
      });
      showToast(`✓ Quotation sent to Property Manager (${mgrEmail || 'manager'}). Moved to Completed Quotes.`);
      setSelectedJob(prev => prev ? { ...prev, section: 'Completed Quotes', quoteAmount: val } : null);
      await loadPipelineData();
    } catch (err) {
      showToast(err.message || 'Failed to send quote to Property Manager.', 'error');
    } finally {
      setSendingQuoteToManager(false);
    }
  };

  // Canonical data loader
  const loadPipelineData = useCallback(async () => {
    try {
      const [jobsRes, staffRes, tenantsRes] = await Promise.all([
        jobService.getJobs().catch(() => ({ data: [] })),
        staffService.getStaff().catch(() => ({ data: [] })),
        tenantService.getTenants().catch(() => ({ data: [] })),
      ]);
      const fetchedJobs = Array.isArray(jobsRes) ? jobsRes : jobsRes?.data || [];
      const fetchedStaff = Array.isArray(staffRes) ? staffRes : staffRes?.data || [];
      const fetchedTenants = Array.isArray(tenantsRes) ? tenantsRes : tenantsRes?.data || [];

      setJobs(fetchedJobs);
      setStaffList(fetchedStaff);
      setTenants(fetchedTenants);

      // Enrich any booked jobs that miss scheduledDate
      const jobsNeedingSchedule = fetchedJobs.filter(j => (!j.scheduledDate || !j.scheduledTimeSlot) && j.secureToken && j.bookingStatus === 'BOOKED');
      if (jobsNeedingSchedule.length > 0) {
        Promise.allSettled(
          jobsNeedingSchedule.map(j => jobService.getPublicRequest(j.secureToken))
        ).then(results => {
          let hasUpdates = false;
          const map = {};
          results.forEach((res, idx) => {
            if (res.status === 'fulfilled' && res.value?.data) {
              const bData = res.value.data.data || res.value.data;
              const bDate = bData?.selectedDate || bData?.bookingDetails?.date;
              const bTime = bData?.selectedTimeSlot || bData?.bookingDetails?.timeSlot;
              if (bDate || bTime) {
                map[jobsNeedingSchedule[idx].id] = { date: bDate, time: bTime };
                hasUpdates = true;
              }
            }
          });
          if (hasUpdates) {
            setJobs(prev => prev.map(job => map[job.id] ? {
              ...job,
              scheduledDate: job.scheduledDate || map[job.id].date,
              scheduledTimeSlot: job.scheduledTimeSlot || map[job.id].time,
              bookedDate: job.bookedDate || map[job.id].date,
              bookedTimeSlot: job.bookedTimeSlot || map[job.id].time,
            } : job));
            if (selectedJob && map[selectedJob.id]) {
              setSelectedJob(prev => prev && prev.id === selectedJob.id ? {
                ...prev,
                scheduledDate: prev.scheduledDate || map[selectedJob.id].date,
                scheduledTimeSlot: prev.scheduledTimeSlot || map[selectedJob.id].time,
                bookedDate: prev.bookedDate || map[selectedJob.id].date,
                bookedTimeSlot: prev.bookedTimeSlot || map[selectedJob.id].time,
              } : prev);
            }
          }
        }).catch(() => { });
      }

      // If a job is currently inspected, refresh its reference
      if (selectedJob) {
        const refreshed = fetchedJobs.find(j => j.id === selectedJob.id);
        if (refreshed) setSelectedJob(refreshed);
      }
    } catch (err) {
      showToast('⚠ Could not load pipeline data.', 'error');
    }
  }, [showToast, selectedJob?.id]);

  // Initial load
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadPipelineData();
      setLoading(false);
    };
    init();
  }, []);

  // Sync active tab from URL params
  useEffect(() => {
    const stageFromUrl = searchParams.get('stage');
    if (stageFromUrl) {
      setActiveTab(stageFromUrl === 'Invoice' ? 'Invoiced' : stageFromUrl);
    }
  }, [searchParams]);

  // Load smart suggestion when a job is selected
  useEffect(() => {
    if (selectedJob && selectedJob.address) {
      setLoadingSuggestion(true);
      mapService.getSmartSuggestion(selectedJob.address, staffList)
        .then(res => setSuggestion(res))
        .catch(() => setSuggestion(null))
        .finally(() => setLoadingSuggestion(false));
    } else {
      setSuggestion(null);
    }
  }, [selectedJob?.address, staffList]);

  const handleSectionChange = async (jobId, newSection) => {
    try {
      await jobService.moveJobStage(jobId, newSection);
      await loadPipelineData();
      showToast(`✓ Job moved to "${newSection}".`);
      return true;
    } catch (err) {
      showToast(err.message || 'Failed to update job stage.', 'error');
      return false;
    }
  };

  const handleTenantSelect = (tenantId) => {
    const tenant = tenants.find(t => String(t.id) === String(tenantId));
    if (tenant) {
      const mergedPhones = initPhonesFromRecord(tenant.phone || '', tenant.additionalPhones || tenant.additional_phones || []);
      setForm(prev => ({
        ...prev,
        tenantId: tenant.id,
        managerName: tenant.name || tenant.full_name || '',
        address: tenant.address || '',
        contactPhone: mergedPhones[0]?.phone || tenant.phone || '',
        contactPhones: mergedPhones,
        contactEmail: tenant.email || '',
      }));
    }
  };

  const handleCreateResident = async (e) => {
    e?.preventDefault();
    if (!residentForm.name.trim()) { showToast('Please enter resident name.', 'error'); return; }
    const { primaryPhone, contactPhones } = normalizePhonesForSubmit(residentForm.additionalPhones);
    const finalPrimary = primaryPhone || residentForm.phone.trim();
    if (!finalPrimary) { showToast('Please enter at least one phone number.', 'error'); return; }
    if (!residentForm.address.trim()) { showToast('Please enter address.', 'error'); return; }

    setSavingResident(true);
    try {
      const res = await tenantService.addTenant({
        full_name: residentForm.name.trim(),
        phone: finalPrimary,
        additional_phones: contactPhones,
        email: residentForm.email.trim() || undefined,
        address: residentForm.address.trim(),
      });

      const newResident = res.data || res;

      const tenantsRes = await tenantService.getTenants().catch(() => ({ data: [] }));
      const list = Array.isArray(tenantsRes) ? tenantsRes : tenantsRes?.data || [];
      const normalizedList = list.map(t => ({
        id: t.id,
        name: t.full_name || t.name || '',
        phone: t.phone || '',
        additionalPhones: t.additionalPhones || t.additional_phones || [],
        email: t.email || '',
        address: t.address || '',
      }));
      setTenants(normalizedList);

      const createdId = newResident.id || normalizedList.find(r => r.phone === finalPrimary)?.id;
      const mergedCreatedPhones = initPhonesFromRecord(finalPrimary, contactPhones);
      if (createdId) {
        setForm(prev => ({
          ...prev,
          tenantId: createdId,
          managerName: residentForm.name.trim(),
          address: residentForm.address.trim(),
          contactPhone: finalPrimary,
          contactPhones: mergedCreatedPhones,
          contactEmail: residentForm.email.trim() || '',
        }));
      }

      setResidentForm({ name: '', phone: '', additionalPhones: [{ name: '', phone: '' }], email: '', address: '' });
      setCreateResidentOpen(false);
      showToast('✓ Resident created and selected successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to create resident.', 'error');
    } finally {
      setSavingResident(false);
    }
  };

  const handleCreateJob = async (e) => {
    e?.preventDefault();
    if (!form.title.trim()) { showToast('Please enter a job title.', 'error'); return; }
    if (!form.address.trim()) { showToast('Please enter full address.', 'error'); return; }

    const cleanTasks = normalizeTaskBoxesForSubmit(form.jobTasks);
    const combinedDesc = tasksToDescriptionText(cleanTasks) || form.description.trim();
    if (!combinedDesc) { showToast('Please enter at least one job description box.', 'error'); return; }

    const { primaryPhone, contactPhones } = normalizePhonesForSubmit(form.contactPhones);
    const tenant = tenants.find(t => String(t.id) === String(form.tenantId));
    const finalPrimaryPhone = primaryPhone || form.contactPhone.trim() || tenant?.phone || '';

    try {
      const payload = {
        title: form.title.trim(),
        manager_name: form.managerName.trim() || undefined,
        resident_id: form.tenantId || undefined,
        resident_name: tenant?.name || form.managerName || 'Resident',
        contact_phone: finalPrimaryPhone,
        contact_phones: contactPhones.length > 0 ? contactPhones : (finalPrimaryPhone ? [{ name: '', phone: finalPrimaryPhone }] : []),
        contact_email: form.contactEmail.trim() || tenant?.email || '',
        property_address: form.address.trim(),
        description: combinedDesc,
        job_tasks: cleanTasks,
        duration_hours: parseFloat(form.durationHours) || 1.5,
        assigned_staff_ids: form.assignedStaffIds || [],
        priority: form.priority || 'NORMAL',
        section: form.section || 'Quotes',
      };

      await jobService.createJob(payload);
      await loadPipelineData();
      setNewModalOpen(false);
      setForm(initialFormState);
      showToast('✓ New work order created successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to create work order.', 'error');
    }
  };

  // Open Edit Modal
  const openEditModal = (job) => {
    const rawStaffIds = job.assignedStaffIds || (job.assignedStaffId ? [job.assignedStaffId] : []);
    setEditingJob({
      id: job.id,
      title: job.title || '',
      residentName: job.tenantName || '',
      contactPhone: job.contactPhone || '',
      contactPhones: initPhonesFromRecord(job.contactPhone || '', job.contactPhones || []),
      contactEmail: job.contactEmail || '',
      address: job.address || '',
      description: job.description || '',
      jobTasks: initTaskBoxesFromJob(job),
      durationHours: formatDurationOption(getEffectiveDurationHours(job.scheduledTimeSlot, job.durationHours)),
      priority: job.priority || 'NORMAL',
      section: job.section || 'Quotes',
      assignedStaffIds: rawStaffIds,
      requiresMultipleContractors: Boolean(job.requiresMultipleContractors || job.requires_multiple_contractors),
      quoteAmount: job.quoteAmount != null ? String(job.quoteAmount) : '',
      scheduledDate: job.scheduledDate || '',
      scheduledTimeSlot: job.scheduledTimeSlot || '',
    });
    setEditModalOpen(true);
  };

  // Save Edit
  const handleSaveEdit = async (e) => {
    e?.preventDefault();
    if (!editingJob) return;
    if (!editingJob.title.trim()) { showToast('Please enter a job title.', 'error'); return; }
    if (!editingJob.address.trim()) { showToast('Please enter property address.', 'error'); return; }

    setIsSavingEdit(true);
    try {
      const cleanStaffIds = (editingJob.assignedStaffIds || []).map(id => {
        const n = Number(String(id).replace(/^(stf-|usr-)/i, ''));
        return isNaN(n) ? null : n;
      }).filter(v => v !== null);

      const cleanTasks = normalizeTaskBoxesForSubmit(editingJob.jobTasks);
      const combinedDesc = tasksToDescriptionText(cleanTasks) || editingJob.description.trim();
      const { primaryPhone, contactPhones } = normalizePhonesForSubmit(editingJob.contactPhones);
      const finalPhone = primaryPhone || editingJob.contactPhone.trim();

      const payload = {
        title: editingJob.title.trim(),
        property_address: editingJob.address.trim(),
        resident_name: editingJob.residentName.trim() || undefined,
        contact_phone: finalPhone || undefined,
        contact_phones: contactPhones,
        contact_email: editingJob.contactEmail.trim() || undefined,
        description: combinedDesc || undefined,
        job_tasks: cleanTasks,
        duration_hours: parseFloat(editingJob.durationHours) || 1.5,
        priority: editingJob.priority || 'NORMAL',
        pipeline_stage: editingJob.section,
        assigned_staff_ids: cleanStaffIds,
        assigned_staff_id: cleanStaffIds.length > 0 ? cleanStaffIds[0] : null,
        requires_multiple_contractors: Boolean(editingJob.requiresMultipleContractors),
        scheduled_date: editingJob.scheduledDate || null,
        scheduled_time_slot: editingJob.scheduledTimeSlot || null,
      };

      if (editingJob.quoteAmount !== '' && !isNaN(parseFloat(editingJob.quoteAmount))) {
        payload.quote_amount = parseFloat(editingJob.quoteAmount);
      }

      await jobService.updateJobStatus(editingJob.id, payload);
      await loadPipelineData();

      if (selectedJob && selectedJob.id === editingJob.id) {
        setSelectedJob(prev => ({
          ...prev,
          ...payload,
          contactPhone: finalPhone || prev.contactPhone,
          contactPhones,
          jobTasks: cleanTasks,
          description: combinedDesc || prev.description,
          tenantName: payload.resident_name || prev.tenantName,
          contactEmail: payload.contact_email || prev.contactEmail,
          scheduledDate: payload.scheduled_date || prev.scheduledDate,
          scheduledTimeSlot: payload.scheduled_time_slot || prev.scheduledTimeSlot,
        }));
      }

      setEditModalOpen(false);
      setEditingJob(null);
      showToast('✓ Work order updated successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to update work order.', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Open Delete Modal
  const openDeleteModal = (job) => {
    setJobToDelete(job);
    setDeleteModalOpen(true);
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!jobToDelete) return;
    setIsDeleting(true);
    try {
      await jobService.deleteJob(jobToDelete.id);
      setJobs(prev => prev.filter(j => j.id !== jobToDelete.id));
      if (selectedJob && selectedJob.id === jobToDelete.id) {
        setSelectedJob(null);
      }
      setDeleteModalOpen(false);
      setJobToDelete(null);
      showToast('✓ Work order deleted successfully.');
    } catch (err) {
      showToast(err.message || 'Failed to delete work order.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const copyJobLink = async (job) => {
    try {
      const linkRes = await jobService.generatePublicLink(job.id, 'BOOKING');
      const token = linkRes.data?.secureToken || job.secureToken;
      const url = `${window.location.origin}/booking/${token}`;
      navigator.clipboard.writeText(url);
      setCopiedToken(job.secureToken);
      setTimeout(() => setCopiedToken(null), 2500);
      showToast('✓ Booking link generated and copied to clipboard!');
    } catch (err) {
      showToast(err.message || 'Failed to generate link.', 'error');
    }
  };

  const [sectionSortOrder, setSectionSortOrder] = useState(() => {
    try {
      const saved = localStorage.getItem('nexus_pipeline_sort_order');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  }); // { [secId]: '' | 'uploaded-oldest' | 'uploaded-newest' | 'booking-oldest' | 'booking-newest' }

  const handleSectionSortChange = (secId, value) => {
    setSectionSortOrder(prev => {
      const next = {
        ...prev,
        [secId]: value,
      };
      try { localStorage.setItem('nexus_pipeline_sort_order', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const sortSectionJobs = (list, secId) => {
    const rawOrder = sectionSortOrder[secId];
    if (!rawOrder) return list;
    const order = rawOrder === 'oldest' ? 'uploaded-oldest' : (rawOrder === 'newest' ? 'uploaded-newest' : rawOrder);

    return [...list].sort((a, b) => {
      if (order === 'booking-oldest' || order === 'booking-newest') {
        // Strictly use original appointment booking date (booking_requests.booked_date),
        // never mutable rescheduled scheduledDate. NULLs always sort last.
        return compareByDateField(a, b, {
          getDate: (job) => job.bookedDate || null,
          getTimeSlot: (job) => job.bookedTimeSlot || null,
          direction: order === 'booking-oldest' ? 'asc' : 'desc',
        });
      }

      return compareByDateField(a, b, {
        getDate: (job) => job.createdAtRaw || job.createdAt || null,
        direction: order === 'uploaded-oldest' ? 'asc' : 'desc',
      });
    });
  };

  const filteredJobs = jobs.filter(j =>
    (j.title || '').toLowerCase().includes(search.toLowerCase()) ||
    (formatJobDisplayTitle(j) || '').toLowerCase().includes(search.toLowerCase()) ||
    (j.jobNumber || '').toLowerCase().includes(search.toLowerCase()) ||
    (j.tenantName || '').toLowerCase().includes(search.toLowerCase()) ||
    (j.address || '').toLowerCase().includes(search.toLowerCase())
  );

  const SkeletonColumn = () => (
    <div className="bg-white border border-slate-200 rounded-2xl p-3.5 animate-pulse">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-slate-200" />
          <div className="h-3 w-24 bg-slate-200 rounded-full" />
        </div>
        <div className="h-5 w-6 bg-slate-200 rounded-lg" />
      </div>
      <div className="space-y-3">
        {[1, 2].map(i => (
          <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
            <div className="h-3 w-3/4 bg-slate-200 rounded-full" />
            <div className="h-2.5 w-1/2 bg-slate-100 rounded-full" />
            <div className="h-2.5 w-2/3 bg-slate-100 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4 max-w-full overflow-hidden text-slate-800">

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#00204a] tracking-tight flex items-center gap-2.5">
            <Sparkles size={24} className="text-amber-500 flex-shrink-0" />
            <span>Workflow Maintenance Pipeline</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">
            Asana-style 5-stage work order tracking, status boards, and booking link generator
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search work orders, address..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white font-medium"
            />
          </div>

          {/* Refresh button */}
          <button
            type="button"
            onClick={async () => { setLoading(true); await loadPipelineData(); setLoading(false); }}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 hover:border-slate-300 transition-all cursor-pointer flex-shrink-0 disabled:opacity-50"
            title="Refresh pipeline"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] shadow-md transition-all cursor-pointer flex-shrink-0"
          >
            <Plus size={16} /> New Work Order
          </button>
        </div>
      </div>

      {/* Universal Stage Selector Tabs (Desktop + Mobile Responsive) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('ALL')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex-shrink-0 cursor-pointer ${
            activeTab === 'ALL'
              ? 'bg-[#00204a] text-white shadow-md border border-[#00204a]'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <LayoutGrid size={14} className={activeTab === 'ALL' ? 'text-white' : 'text-[#00204a]'} />
          <span>All Stages (Kanban Board)</span>
          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
            activeTab === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
          }`}>
            {filteredJobs.length}
          </span>
        </button>

        {visibleSections.map(sec => {
          const count = filteredJobs.filter(j => isJobInStage(j.section, sec.id)).length;
          const overdueCount = sec.id === 'Completed Jobs'
            ? filteredJobs.filter(j => isJobInStage(j.section, 'Completed Jobs') && isJobOverdueInCompleted(j)).length
            : 0;
          const Icon = sec.icon;
          const isActive = activeTab === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveTab(sec.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex-shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#00204a] text-white shadow-md border border-[#00204a]'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
              }`}
            >
              <Icon size={14} className={isActive ? 'text-white' : sec.color} />
              <span>{sec.label}</span>
              <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
              }`}>
                {count}
              </span>
              {overdueCount > 0 && (
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-red-600 text-white shadow-xs animate-pulse" title={`${overdueCount} completed jobs waiting > 2 days to be invoiced`}>
                  ⚠️ {overdueCount} Overdue
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* BOUNDED CONTAINER */}
      <div className="bg-slate-100/70 border border-slate-200 rounded-2xl p-3 shadow-inner h-[calc(100vh-210px)] overflow-hidden flex flex-col">
        {loading ? (
          <LoadingSpinner message="Loading workflow pipeline jobs..." />
        ) : activeTab !== 'ALL' ? (
          /* SINGLE STAGE RESPONSIVE GRID VIEW */
          <div className="flex-1 overflow-y-auto pr-1 scrollbar-thin">
            {(() => {
              const sec = SECTIONS.find(s => s.id === activeTab) || SECTIONS[0];
              const sectionJobs = sortSectionJobs(filteredJobs.filter(j => isJobInStage(j.section, sec.id)), sec.id);
              const sortDir = sectionSortOrder[sec.id];
              const Icon = sec.icon;
              return (
                <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-9 h-9 rounded-xl ${sec.bg} flex items-center justify-center`}>
                        <Icon size={18} className={sec.color} />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">{sec.label}</h3>
                        <p className="text-[11px] text-slate-400">Work orders currently in stage "{sec.label}"</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isJobInStage('Jobs Waiting Booking', sec.id) && sectionJobs.length > 0 && (
                        <button
                          type="button"
                          disabled={bulkRemindingSection === 'Jobs Waiting Booking'}
                          onClick={() => handleBulkRemind('Jobs Waiting Booking', sectionJobs.length)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50"
                          title="Send booking reminder message to all tenants waiting to book"
                        >
                          <Bell size={13} className={bulkRemindingSection === 'Jobs Waiting Booking' ? 'animate-bounce' : ''} />
                          <span>{bulkRemindingSection === 'Jobs Waiting Booking' ? 'Sending All...' : `🔔 Remind All Tenants (${sectionJobs.length})`}</span>
                        </button>
                      )}
                      {isJobInStage('Quotes', sec.id) && sectionJobs.length > 0 && (
                        <button
                          type="button"
                          disabled={bulkRemindingSection === 'Quotes'}
                          onClick={() => handleBulkRemind('Quotes', sectionJobs.length)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-black text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50"
                          title="Send quote photo reminder message to all tenants in Quotes"
                        >
                          <Bell size={13} className={bulkRemindingSection === 'Quotes' ? 'animate-bounce' : ''} />
                          <span>{bulkRemindingSection === 'Quotes' ? 'Sending All...' : `🔔 Remind All Tenants (${sectionJobs.length})`}</span>
                        </button>
                      )}
                      <select
                        value={sortDir === 'oldest' ? 'uploaded-oldest' : (sortDir === 'newest' ? 'uploaded-newest' : (sortDir || ''))}
                        onChange={(e) => handleSectionSortChange(sec.id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs transition-all cursor-pointer shadow-2xs focus:outline-none"
                        title="Sort work orders in this section"
                      >
                        <option value="">Sort: Default</option>
                        <option value="uploaded-oldest">Uploaded: Oldest → Newest</option>
                        <option value="uploaded-newest">Uploaded: Newest → Oldest</option>
                        <option value="booking-oldest">Booking: Oldest → Newest</option>
                        <option value="booking-newest">Booking: Newest → Oldest</option>
                      </select>
                      <span className="text-xs font-black px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 shadow-2xs">
                        {sectionJobs.length} {sectionJobs.length === 1 ? 'Work Order' : 'Work Orders'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {sectionJobs.length === 0 ? (
                      <div className="p-12 text-center border border-dashed border-slate-200 rounded-2xl">
                        <p className="text-sm text-slate-400 font-semibold">No work orders currently in {sec.label}</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {sectionJobs.map(job => {
                          const isOverdue = isJobOverdueInCompleted(job);
                          return (
                          <div
                            key={job.id}
                            onClick={() => setSelectedJob(job)}
                            className={`p-4 rounded-2xl transition-all cursor-pointer space-y-3 relative group shadow-2xs ${
                              isOverdue
                                ? 'bg-red-50/90 border-2 border-red-500 hover:border-red-600 hover:bg-red-50 shadow-red-100 ring-2 ring-red-200/50'
                                : job.partOrderStatus === 'Item Ordered'
                                ? 'bg-amber-50/80 border-2 border-amber-400 hover:border-amber-500 hover:bg-amber-50 shadow-amber-100'
                                : 'bg-slate-50/80 border border-slate-200 hover:border-slate-300 hover:bg-white'
                            }`}
                          >
                            {isOverdue && (
                              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-100 text-red-800 border border-red-300 font-black text-[10px] uppercase tracking-wider">
                                <AlertTriangle size={12} className="text-red-600 shrink-0" />
                                <span className="truncate">⚠️ In Completed &gt; 2 Days (Not Invoiced)</span>
                              </div>
                            )}
                            {job.partOrderStatus && (
                              <div className={`flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg border font-black text-[10px] uppercase tracking-wider ${
                                job.partOrderStatus === 'Item Ordered'
                                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                                  : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              }`}>
                                <span className="truncate">
                                  {job.partOrderStatus === 'Item Ordered' ? '📦 Item Ordered' : '✅ Item Delivered'}
                                  {job.partOrderItem ? ` — ${job.partOrderItem}` : ''}
                                </span>
                              </div>
                            )}
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-bold text-slate-900 group-hover:text-[#00204a] transition-colors leading-snug">
                                {formatJobDisplayTitle(job)}
                              </p>
                              <div className="flex items-center gap-1 flex-shrink-0" onClick={e => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(job)}
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition-all cursor-pointer"
                                  title="Edit Work Order"
                                >
                                  <Pencil size={13} />
                                </button>
                                {isOfficeAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => openDeleteModal(job)}
                                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-300 hover:bg-red-50 transition-all cursor-pointer"
                                    title="Delete Work Order"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="space-y-1 text-xs text-slate-500">
                              <div className="flex items-center gap-1.5 truncate">
                                <User size={13} className="text-slate-400 flex-shrink-0" />
                                <span className="truncate font-semibold text-slate-700">{job.tenantName || '—'}</span>
                              </div>
                              <div className="flex items-center gap-1.5 truncate">
                                <MapPin size={13} className="text-slate-400 flex-shrink-0" />
                                <span className="truncate text-slate-500">{job.address || '—'}</span>
                              </div>
                              {(job.contactEmail || job.tenantEmail) && (
                                <div className="flex items-center gap-1.5 truncate text-[11px] text-slate-600 font-medium" title={job.contactEmail || job.tenantEmail}>
                                  <Mail size={12} className="text-slate-400 flex-shrink-0" />
                                  <span className="truncate">{job.contactEmail || job.tenantEmail}</span>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {job.priority && job.priority !== 'NORMAL' ? (
                                  <div className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                                    job.priority === 'URGENT' ? 'bg-red-50 text-red-700 border border-red-200' :
                                    job.priority === 'HIGH' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                                    'bg-slate-50 text-slate-600 border border-slate-200'
                                  }`}>
                                    {job.priority === 'URGENT' && '🚨 '}
                                    {job.priority === 'HIGH' && '🔥 '}
                                    {job.priority}
                                  </div>
                                ) : (
                                  <div className="text-[10px] font-semibold text-slate-400">Normal Priority</div>
                                )}

                                {job.isLandline && (
                                  <div className="flex items-center gap-1 text-[10px] font-black text-amber-900 bg-amber-100 px-2 py-0.5 rounded-lg border border-amber-300 shadow-2xs" title="Only a landline number is on file — SMS cannot be delivered. Ask the agency for the tenant's mobile number.">
                                    <span>⚠️ Tenant Mobile Number Required</span>
                                  </div>
                                )}

                                {job.managerApprovalStatus === 'APPROVED' && (
                                  <div className="flex items-center gap-1 text-[10px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-lg border border-emerald-300 shadow-2xs" title="Property Manager has approved quotation">
                                    <CheckCircle2 size={11} className="text-emerald-700 shrink-0" />
                                    <span>PM Approved</span>
                                  </div>
                                )}
                                {job.managerApprovalStatus === 'REJECTED' && (
                                  <div className="flex items-center gap-1 text-[10px] font-black text-rose-800 bg-rose-100 px-2 py-0.5 rounded-lg border border-rose-300 shadow-2xs" title="Property Manager has rejected quotation">
                                    <span>✕ PM Declined</span>
                                  </div>
                                )}

                                {isJobInStage(job.section, 'Jobs Waiting Booking') && (
                                  <button
                                    type="button"
                                    disabled={remindingBookingId === job.id}
                                    onClick={e => { e.stopPropagation(); handleResendBookingReminder(job.id); }}
                                    className="px-2 py-0.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-[10px] flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 shadow-2xs"
                                    title="Send booking reminder SMS to tenant"
                                  >
                                    <Bell size={10} className={remindingBookingId === job.id ? 'animate-bounce text-amber-600' : 'text-amber-600'} />
                                    <span>{remindingBookingId === job.id ? '...' : 'Remind'}</span>
                                  </button>
                                )}
                                {isJobInStage(job.section, 'Quotes') && (
                                  <button
                                    type="button"
                                    disabled={remindingQuoteId === job.id}
                                    onClick={e => { e.stopPropagation(); handleResendQuoteReminder(job.id); }}
                                    className="px-2 py-0.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border border-cyan-300 font-extrabold text-[10px] flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 shadow-2xs"
                                    title="Send photo upload reminder SMS to tenant"
                                  >
                                    <Bell size={10} className={remindingQuoteId === job.id ? 'animate-bounce text-cyan-600' : 'text-cyan-600'} />
                                    <span>{remindingQuoteId === job.id ? '...' : 'Remind'}</span>
                                  </button>
                                )}
                                {(job.assignedStaffId || (job.assignedStaffIds && job.assignedStaffIds.length > 0)) && (isJobInStage(job.section, 'Jobs') || isJobInStage(job.section, 'Completed Jobs') || isJobInStage(job.section, 'Invoiced')) && (
                                  <button
                                    type="button"
                                    disabled={remindingContractorCardId === job.id}
                                    onClick={e => { e.stopPropagation(); handleRemindContractor(job.id); }}
                                    className="px-2 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 font-extrabold text-[10px] flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 shadow-2xs"
                                    title="Send instant SMS reminder to contractor to provide report & photos"
                                  >
                                    <Bell size={10} className={remindingContractorCardId === job.id ? 'animate-bounce text-blue-600' : 'text-blue-600'} />
                                    <span>{remindingContractorCardId === job.id ? '...' : 'Remind Tech'}</span>
                                  </button>
                                )}
                              </div>

                              {job.assignedStaffName && (
                                <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200 truncate max-w-[140px]">
                                  <span>👤</span>
                                  <span className="truncate">{job.assignedStaffName}</span>
                                </div>
                              )}

                              {((job.customerPhotosCount > 0) || (job.customerPhotos && job.customerPhotos.length > 0)) && (
                                <div className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-md border border-violet-200" title="Resident uploaded photos">
                                  <ImageIcon size={11} className="text-violet-600" />
                                  <span>{job.customerPhotosCount || job.customerPhotos.length} {((job.customerPhotosCount || job.customerPhotos.length) === 1) ? 'Photo' : 'Photos'}</span>
                                </div>
                              )}
                              {((job.completionPhotosCount > 0) || (job.completionPhotos && job.completionPhotos.length > 0)) && (
                                <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200" title="Contractor completion proof photos">
                                  <Camera size={11} className="text-emerald-600" />
                                  <span>{job.completionPhotosCount || job.completionPhotos.length} Proof {((job.completionPhotosCount || job.completionPhotos.length) === 1) ? 'Photo' : 'Photos'}</span>
                                </div>
                              )}
                              {Array.isArray(job.jobTasks) && job.jobTasks.length > 0 && (
                                <div className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200" title="Contractor job checklist progress">
                                  <CheckSquare size={11} className="text-sky-600" />
                                  <span>{job.jobTasks.filter(t => t.completed).length}/{job.jobTasks.length} Tasks</span>
                                </div>
                              )}
                              {Array.isArray(job.contactPhones) && job.contactPhones.length > 1 && (
                                <div className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200" title="Multiple tenant phone numbers">
                                  <Phone size={10} className="text-indigo-600" />
                                  <span>{job.contactPhones.length} Numbers</span>
                                </div>
                              )}
                            </div>

                            {(() => {
                              const sched = resolveJobSchedule(job);
                              if (!sched.hasSchedule) return null;
                              return (
                                <div className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 truncate w-fit">
                                  <CalendarIcon size={11} />
                                  <span>{sched.display}</span>
                                </div>
                              );
                            })()}

                            {job.pmNoReplyEscalatedAt && (
                              <div className="flex items-center gap-1 text-[10px] font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-300 truncate w-fit" title="Tenant did not reply after 3 days. Escalation alert sent to Property Manager">
                                <span>⚠️ PM Escalated</span>
                              </div>
                            )}

                            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                              <span className="text-amber-700 font-extrabold">⏱ {getEffectiveDurationHours(job.scheduledTimeSlot, job.durationHours)}h</span>
                              <select
                                value={job.section}
                                onClick={e => e.stopPropagation()}
                                onChange={e => handleSectionChange(job.id, e.target.value)}
                                className="bg-white text-[11px] text-slate-800 font-bold border border-slate-200 rounded-lg px-2.5 py-1 focus:outline-none cursor-pointer hover:border-slate-300"
                              >
                                {visibleSections.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                              </select>
                            </div>
                          </div>
                        ); })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
          /* KANBAN BOARD OVERVIEW (ALL STAGES) */
          <div className="flex-1 overflow-x-auto overflow-y-hidden scrollbar-thin">
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className={`grid ${isOfficeTeam ? 'grid-cols-6' : 'grid-cols-7'} gap-3 h-full items-start min-w-[1400px]`}
            >
              {visibleSections.map(sec => {
                const sectionJobs = sortSectionJobs(filteredJobs.filter(j => isJobInStage(j.section, sec.id)), sec.id);
                const sortDir = sectionSortOrder[sec.id];
                const Icon = sec.icon;
                return (
                  <motion.div
                    key={sec.id}
                    variants={staggerItem}
                    className="bg-white border border-slate-200 rounded-2xl p-3.5 h-full flex flex-col justify-between shadow-xs min-w-0"
                  >
                    <div className="flex flex-col h-full">
                      {/* Column Header */}
                      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 flex-shrink-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={`w-7 h-7 rounded-xl ${sec.bg} flex items-center justify-center flex-shrink-0`}>
                            <Icon size={15} className={sec.color} />
                          </div>
                          <h3 className="text-[11px] font-black text-slate-800 uppercase tracking-tight leading-tight" title={sec.label}>{sec.label}</h3>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {isJobInStage('Jobs Waiting Booking', sec.id) && sectionJobs.length > 0 && (
                            <button
                              type="button"
                              disabled={bulkRemindingSection === 'Jobs Waiting Booking'}
                              onClick={() => handleBulkRemind('Jobs Waiting Booking', sectionJobs.length)}
                              className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-[10px] shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                              title={`Send booking reminder message to all ${sectionJobs.length} tenants`}
                            >
                              <Bell size={10} className={bulkRemindingSection === 'Jobs Waiting Booking' ? 'animate-bounce' : ''} />
                              <span>Remind All</span>
                            </button>
                          )}
                          {isJobInStage('Quotes', sec.id) && sectionJobs.length > 0 && (
                            <button
                              type="button"
                              disabled={bulkRemindingSection === 'Quotes'}
                              onClick={() => handleBulkRemind('Quotes', sectionJobs.length)}
                              className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold text-[10px] shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                              title={`Send photo reminder message to all ${sectionJobs.length} tenants`}
                            >
                              <Bell size={10} className={bulkRemindingSection === 'Quotes' ? 'animate-bounce' : ''} />
                              <span>Remind All</span>
                            </button>
                          )}
                          <select
                            value={sortDir === 'oldest' ? 'uploaded-oldest' : (sortDir === 'newest' ? 'uploaded-newest' : (sortDir || ''))}
                            onChange={(e) => handleSectionSortChange(sec.id, e.target.value)}
                            className="px-1.5 py-0.5 rounded-md bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-[10px] transition-all cursor-pointer flex-shrink-0 max-w-[115px] focus:outline-none"
                            title="Sort section"
                          >
                            <option value="">Default</option>
                            <option value="uploaded-oldest">Uploaded ↑</option>
                            <option value="uploaded-newest">Uploaded ↓</option>
                            <option value="booking-oldest">Booking ↑</option>
                            <option value="booking-newest">Booking ↓</option>
                          </select>
                          <span className="text-xs font-black px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 flex-shrink-0">
                            {sectionJobs.length}
                          </span>
                        </div>
                      </div>

                      {/* Scrollable Cards */}
                      <div className="space-y-3 overflow-y-auto pr-1 flex-1 max-h-[calc(100vh-310px)] scrollbar-thin scrollbar-thumb-slate-200">
                        {sectionJobs.length === 0 ? (
                          <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl my-auto">
                            <p className="text-xs text-slate-400 font-semibold">No items in {sec.label}</p>
                          </div>
                        ) : (
                          sectionJobs.map(job => {
                            const isOverdue = isJobOverdueInCompleted(job);
                            return (
                            <motion.div
                              key={job.id}
                              whileHover={{ scale: 1.01, y: -1 }}
                              onClick={() => setSelectedJob(job)}
                              className={`p-3 rounded-xl transition-all cursor-pointer group space-y-2 shadow-2xs relative ${
                                isOverdue
                                  ? 'bg-red-50/90 border-2 border-red-500 hover:border-red-600 hover:bg-red-50 shadow-red-100 ring-2 ring-red-200/50'
                                  : job.partOrderStatus === 'Item Ordered'
                                  ? 'bg-amber-50/80 border-2 border-amber-400 hover:border-amber-500 hover:bg-amber-50'
                                  : 'bg-slate-50 border border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {isOverdue && (
                                <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-100 text-red-800 border border-red-300 font-extrabold text-[9px] uppercase tracking-wider">
                                  <AlertTriangle size={11} className="text-red-600 shrink-0" />
                                  <span className="truncate">Completed &gt; 2 Days (Not Invoiced)</span>
                                </div>
                              )}
                              {job.partOrderStatus && (
                                <div className={`flex items-center gap-1 px-2 py-0.5 rounded-md border font-extrabold text-[9px] uppercase tracking-wider ${
                                  job.partOrderStatus === 'Item Ordered'
                                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                }`}>
                                  <span className="truncate">
                                    {job.partOrderStatus === 'Item Ordered' ? '📦 Item Ordered' : '✅ Item Delivered'}
                                    {job.partOrderItem ? ` (${job.partOrderItem})` : ''}
                                  </span>
                                </div>
                              )}
                              <div className="flex items-start justify-between gap-1.5">
                                <p className="text-xs font-bold text-slate-900 group-hover:text-[#00204a] transition-colors leading-snug">
                                  {formatJobDisplayTitle(job)}
                                </p>
                                {/* Edit & Delete Action Buttons */}
                                <div className="flex items-center gap-1 flex-shrink-0 opacity-80 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(job)}
                                    className="p-1 rounded-md bg-white border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition-all cursor-pointer"
                                    title="Edit Work Order"
                                  >
                                    <Pencil size={11} />
                                  </button>
                                  {isOfficeAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => openDeleteModal(job)}
                                      className="p-1 rounded-md bg-white border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-300 hover:bg-red-50 transition-all cursor-pointer"
                                      title="Delete Work Order"
                                    >
                                      <Trash2 size={11} />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-1 text-[11px] text-slate-500">
                                <div className="flex items-center gap-1 min-w-0">
                                  <User size={12} className="text-slate-400 flex-shrink-0" />
                                  <span className="truncate font-semibold text-slate-700">{job.tenantName || '—'}</span>
                                </div>
                                <div className="flex items-center gap-1 truncate">
                                  <MapPin size={12} className="text-slate-400 flex-shrink-0" />
                                  <span className="truncate text-slate-500">{job.address || '—'}</span>
                                </div>
                                {(job.contactEmail || job.tenantEmail) && (
                                  <div className="flex items-center gap-1 truncate text-slate-500" title={job.contactEmail || job.tenantEmail}>
                                    <Mail size={11} className="text-slate-400 flex-shrink-0" />
                                    <span className="truncate">{job.contactEmail || job.tenantEmail}</span>
                                  </div>
                                )}
                              </div>

                              {(job.assignedStaffName || resolveJobSchedule(job).hasSchedule || (job.priority && job.priority !== 'NORMAL') || job.isLandline) && (
                                <div className="space-y-1 pt-0.5 flex flex-col items-start gap-1">
                                  <div className="flex items-center gap-1 flex-wrap">
                                    {job.priority && job.priority !== 'NORMAL' && (
                                      <div className={`text-[9px] font-bold px-1.5 py-0.5 rounded border w-fit ${job.priority === 'URGENT' ? 'bg-red-50 text-red-700 border-red-200' :
                                          job.priority === 'HIGH' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                            'bg-slate-50 text-slate-600 border-slate-200'
                                        }`}>
                                        {job.priority === 'URGENT' && '🚨 '}
                                        {job.priority === 'HIGH' && '🔥 '}
                                        {job.priority}
                                      </div>
                                    )}

                                    {job.isLandline && (
                                      <div className="flex items-center gap-1 text-[9px] font-black text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300 shadow-2xs w-fit" title="Only a landline number is on file — SMS cannot be delivered.">
                                        <span>⚠️ Mobile Required</span>
                                      </div>
                                    )}

                                    {job.managerApprovalStatus === 'APPROVED' && (
                                      <div className="flex items-center gap-1 text-[9px] font-black text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-300 shadow-2xs" title="Property Manager has approved quotation">
                                        <CheckCircle2 size={10} className="text-emerald-700 shrink-0" />
                                        <span>PM Approved</span>
                                      </div>
                                    )}
                                    {job.managerApprovalStatus === 'REJECTED' && (
                                      <div className="flex items-center gap-1 text-[9px] font-black text-rose-800 bg-rose-100 px-1.5 py-0.5 rounded border border-rose-300 shadow-2xs" title="Property Manager has rejected quotation">
                                        <span>✕ PM Declined</span>
                                      </div>
                                    )}
                                    {isJobInStage(job.section, 'Jobs Waiting Booking') && (
                                      <button
                                        type="button"
                                        disabled={remindingBookingId === job.id}
                                        onClick={e => { e.stopPropagation(); handleResendBookingReminder(job.id); }}
                                        className="px-1.5 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-extrabold text-[9px] flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50"
                                        title="Send booking reminder SMS to tenant"
                                      >
                                        <Bell size={9} className={remindingBookingId === job.id ? 'animate-bounce text-amber-600' : 'text-amber-600'} />
                                        <span>{remindingBookingId === job.id ? '...' : 'Remind'}</span>
                                      </button>
                                    )}
                                    {isJobInStage(job.section, 'Quotes') && (
                                      <button
                                        type="button"
                                        disabled={remindingQuoteId === job.id}
                                        onClick={e => { e.stopPropagation(); handleResendQuoteReminder(job.id); }}
                                        className="px-1.5 py-0.5 rounded bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-300 font-extrabold text-[9px] flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50"
                                        title="Send photo upload reminder SMS to tenant"
                                      >
                                        <Bell size={9} className={remindingQuoteId === job.id ? 'animate-bounce text-cyan-600' : 'text-cyan-600'} />
                                        <span>{remindingQuoteId === job.id ? '...' : 'Remind'}</span>
                                      </button>
                                    )}
                                    {(job.assignedStaffId || (job.assignedStaffIds && job.assignedStaffIds.length > 0)) && (isJobInStage(job.section, 'Jobs') || isJobInStage(job.section, 'Completed Jobs') || isJobInStage(job.section, 'Invoiced')) && (
                                      <button
                                        type="button"
                                        disabled={remindingContractorCardId === job.id}
                                        onClick={e => { e.stopPropagation(); handleRemindContractor(job.id); }}
                                        className="px-1.5 py-0.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 font-extrabold text-[9px] flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50"
                                        title="Send instant SMS reminder to contractor to provide report & photos"
                                      >
                                        <Bell size={9} className={remindingContractorCardId === job.id ? 'animate-bounce text-blue-600' : 'text-blue-600'} />
                                        <span>{remindingContractorCardId === job.id ? '...' : 'Remind Tech'}</span>
                                      </button>
                                    )}
                                  </div>
                                  {(job.assignedStaffName || (job.assignedStaffIds && job.assignedStaffIds.length > 0)) && (
                                    <div className="flex -space-x-1.5">
                                      {(job.assignedStaffNames || [job.assignedStaffName]).filter(Boolean).map((name, i) => (
                                        <div key={i} title={name} className="w-5 h-5 rounded-full bg-[#00204a] border border-white flex items-center justify-center text-[8px] font-bold text-white shadow-sm z-10">
                                          {name.charAt(0)}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  {(() => {
                                    const sched = resolveJobSchedule(job);
                                    if (!sched.hasSchedule) return null;
                                    return (
                                      <div className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 truncate" title={sched.display}>
                                        <CalendarIcon size={11} /> {sched.display}
                                      </div>
                                    );
                                  })()}
                                  {job.bookingStatus === 'WAITING_FOR_BOOKING' && !resolveJobSchedule(job).hasSchedule && (
                                    <div className="flex items-center gap-1 text-[9px] font-extrabold text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 truncate">
                                      <Clock size={10} /> Awaiting Booking
                                    </div>
                                  )}
                                  {((job.customerPhotosCount > 0) || (job.customerPhotos && job.customerPhotos.length > 0)) && (
                                    <div className="flex items-center gap-1 text-[9px] font-extrabold text-violet-800 bg-violet-50 px-1.5 py-0.5 rounded border border-violet-200 truncate" title="Resident uploaded photos">
                                      <ImageIcon size={10} className="text-violet-600" /> {job.customerPhotosCount || job.customerPhotos.length} {((job.customerPhotosCount || job.customerPhotos.length) === 1) ? 'Photo' : 'Photos'}
                                    </div>
                                  )}
                                  {job.pmNoReplyEscalatedAt && (
                                    <div className="flex items-center gap-1 text-[9px] font-extrabold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-300 truncate w-fit" title="Tenant did not reply after 3 days. Escalation alert sent to Property Manager">
                                      <span>⚠️ PM Escalated</span>
                                    </div>
                                  )}
                                </div>
                              )}

                              {job.cancellationType && (
                                <div className="p-2 rounded-xl bg-red-50 border border-red-200 text-[10px] text-red-700 space-y-1 w-full mt-2">
                                  <p className="font-extrabold flex items-center gap-1">
                                    <span>⚠️</span>
                                    <span>
                                      {job.cancellationType === 'TENANT_CANCELLED'
                                        ? `Tenant Cancelled (${job.tenantName || 'Resident'})`
                                        : `Tech Cancelled (${job.cancellerName || job.assignedStaffName || 'Technician'})`}
                                    </span>
                                  </p>
                                  {job.cancellationReason && (
                                    <p className="italic text-[9px] text-red-600 leading-snug">
                                      &ldquo;{job.cancellationReason}&rdquo;
                                    </p>
                                  )}
                                </div>
                              )}

                              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-1 text-xs">
                                <span className="text-amber-700 font-extrabold text-[11px] flex-shrink-0">⏱ {getEffectiveDurationHours(job.scheduledTimeSlot, job.durationHours)}h</span>
                                <div className="flex items-center gap-1 min-w-0 flex-1 justify-end">
                                  {job.secureToken && (job.section === 'Jobs Waiting Booking' || job.section === 'Waiting Job Booking' || job.section === 'Jobs') && (
                                    <button
                                      type="button"
                                      onClick={e => { e.stopPropagation(); copyJobLink(job); }}
                                      className="p-1 rounded bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer flex-shrink-0"
                                      title="Copy Booking Link"
                                    >
                                      {copiedToken === job.secureToken ? <Check size={12} /> : <Copy size={12} />}
                                    </button>
                                  )}
                                  <select
                                    value={job.section}
                                    onClick={e => e.stopPropagation()}
                                    onChange={e => handleSectionChange(job.id, e.target.value)}
                                    className="bg-white text-[10px] text-slate-800 font-bold border border-slate-200 rounded px-1 py-0.5 focus:outline-none cursor-pointer w-full max-w-[125px] truncate"
                                  >
                                    {visibleSections.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                                  </select>
                                </div>
                              </div>
                            </motion.div>
                          ); })
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        )}
      </div>

      {/* ── Create New Work Order Modal ────────────────────────────────── */}
      <FormModal
        isOpen={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Create New Maintenance Quote / Work Order"
        onSubmit={handleCreateJob}
        submitLabel="Create Quote / Job"
      >
        <div className="space-y-4">
          <FormField
            label="Job Title *"
            name="title"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Repaint Bathroom / AC Duct Swap"
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-800">Select Resident / Tenant</label>
              <button
                type="button"
                onClick={() => setCreateResidentOpen(true)}
                className="text-xs font-extrabold text-[#009bf2] hover:text-[#0077b6] flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus size={13} /> Add New Resident
              </button>
            </div>
            <select
              value={form.tenantId}
              onChange={e => handleTenantSelect(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00204a] focus:bg-white font-medium"
            >
              <option value="">-- Choose Existing Resident or Type Below --</option>
              {tenants.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name || t.full_name} — {t.address}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            <MultiPhoneEditor
              label="Contact Phone(s) *"
              phones={form.contactPhones}
              onChange={(newPhones) => setForm({
                ...form,
                contactPhones: newPhones,
                contactPhone: newPhones[0]?.phone || '',
              })}
              placeholder="e.g. +44 7700 900123"
            />
            <FormField
              label="Contact Email (Optional)"
              name="contactEmail"
              value={form.contactEmail}
              onChange={e => setForm({ ...form, contactEmail: e.target.value })}
              placeholder="e.g. resident@example.com"
            />
          </div>

          <FormField
            label="Property Address *"
            name="address"
            value={form.address}
            onChange={e => setForm({ ...form, address: e.target.value })}
            placeholder="e.g. Flat 4, 12 High Street, Birmingham"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SelectField
              label="Estimated Duration"
              name="durationHours"
              value={form.durationHours}
              onChange={e => setForm({ ...form, durationHours: e.target.value })}
              options={DURATION_OPTIONS}
            />
            <SelectField
              label="Priority"
              name="priority"
              value={form.priority}
              onChange={e => setForm({ ...form, priority: e.target.value })}
              options={[
                { value: 'NORMAL', label: 'Normal' },
                { value: 'HIGH', label: 'High' },
                { value: 'URGENT', label: 'Urgent' },
              ]}
            />
            <SelectField
              label="Initial Stage"
              name="section"
              value={form.section}
              onChange={e => setForm({ ...form, section: e.target.value })}
              options={visibleSections.map(s => ({ value: s.id, label: s.label }))}
            />
          </div>

          <JobTasksEditor
            label="Work Description (Add Job Boxes) *"
            tasks={form.jobTasks}
            onChange={(newTasks) => setForm((prev) => ({
              ...prev,
              jobTasks: newTasks,
              description: tasksToDescriptionText(newTasks),
            }))}
            placeholder="Describe a specific job item (e.g. Replace kitchen tap)"
          />
        </div>
      </FormModal>

      {/* ── Edit Work Order Modal ───────────────────────────────────────── */}
      <FormModal
        isOpen={editModalOpen}
        onClose={() => { setEditModalOpen(false); setEditingJob(null); }}
        title="Edit Work Order"
        onSubmit={handleSaveEdit}
        submitLabel={isSavingEdit ? "Saving..." : "Save Changes"}
      >
        {editingJob && (
          <div className="space-y-4">
            <FormField
              label="Job Title *"
              name="title"
              value={editingJob.title}
              onChange={e => setEditingJob({ ...editingJob, title: e.target.value })}
              placeholder="e.g. Repaint Bathroom"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField
                label="Resident / Tenant Name"
                name="residentName"
                value={editingJob.residentName}
                onChange={e => setEditingJob({ ...editingJob, residentName: e.target.value })}
                placeholder="e.g. John Doe"
              />
              <FormField
                label="Tenant Email"
                name="contactEmail"
                type="email"
                value={editingJob.contactEmail || ''}
                onChange={e => setEditingJob({ ...editingJob, contactEmail: e.target.value })}
                placeholder="e.g. resident@example.com"
              />
            </div>

            <MultiPhoneEditor
              label="Contact Phone(s)"
              phones={editingJob.contactPhones}
              onChange={(newPhones) => setEditingJob({
                ...editingJob,
                contactPhones: newPhones,
                contactPhone: newPhones[0]?.phone || '',
              })}
              placeholder="e.g. +44 7700 900123"
            />

            <FormField
              label="Property Address *"
              name="address"
              value={editingJob.address}
              onChange={e => setEditingJob({ ...editingJob, address: e.target.value })}
              placeholder="e.g. 12 High Street, Birmingham"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField
                label="Scheduled Date"
                name="scheduledDate"
                type="date"
                value={editingJob.scheduledDate ? String(editingJob.scheduledDate).split('T')[0] : ''}
                onChange={e => setEditingJob({ ...editingJob, scheduledDate: e.target.value })}
              />
              <FormField
                label="Scheduled Time Slot"
                name="scheduledTimeSlot"
                value={editingJob.scheduledTimeSlot || ''}
                onChange={e => {
                  const nextSlot = e.target.value;
                  const parsed = parseTimeSlotHours(nextSlot, editingJob.durationHours);
                  setEditingJob(prev => ({
                    ...prev,
                    scheduledTimeSlot: nextSlot,
                    ...(parsed.hasRange ? { durationHours: formatDurationOption(parsed.durationHours) } : {}),
                  }));
                }}
                placeholder="e.g. 09:00 - 11:00 or 14:00"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <SelectField
                label="Duration (Hours)"
                name="durationHours"
                value={editingJob.durationHours}
                onChange={e => {
                  const nextDur = e.target.value;
                  setEditingJob(prev => ({
                    ...prev,
                    durationHours: nextDur,
                    scheduledTimeSlot: prev.scheduledTimeSlot
                      ? recomputeSlotEndFromDuration(prev.scheduledTimeSlot, nextDur)
                      : prev.scheduledTimeSlot,
                  }));
                }}
                options={DURATION_OPTIONS}
              />
              <SelectField
                label="Priority"
                name="priority"
                value={editingJob.priority}
                onChange={e => setEditingJob({ ...editingJob, priority: e.target.value })}
                options={[
                  { value: 'NORMAL', label: 'Normal' },
                  { value: 'HIGH', label: 'High' },
                  { value: 'URGENT', label: 'Urgent' },
                ]}
              />
              <SelectField
                label="Pipeline Stage"
                name="section"
                value={editingJob.section}
                onChange={e => setEditingJob({ ...editingJob, section: e.target.value })}
                options={visibleSections.map(s => ({ value: s.id, label: s.label }))}
              />
            </div>

            {/* Total Job Charge input for Admin */}
            {user?.roleKey === 'office-admin' && (
              <FormField
                label="Total Job Charge (£)"
                name="quoteAmount"
                type="number"
                value={editingJob.quoteAmount}
                onChange={e => setEditingJob({ ...editingJob, quoteAmount: e.target.value })}
                placeholder="0.00"
              />
            )}

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Assign Technicians (Multi-Select):
              </label>
              <div className="grid grid-cols-2 gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-32 overflow-y-auto">
                {staffList.filter(s => s.role !== 'Office Team' && s.role !== 'Office Admin').map(s => {
                  const rawId = s.profileId || s.id;
                  const numStaffId = Number(String(rawId).replace(/^(stf-|usr-)/i, ''));
                  const isChecked = (editingJob.assignedStaffIds || []).some(id => Number(String(id).replace(/^(stf-|usr-)/i, '')) === numStaffId);
                  return (
                    <label key={rawId} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={e => {
                          const checked = e.target.checked;
                          setEditingJob(prev => ({
                            ...prev,
                            assignedStaffIds: checked
                              ? [...(prev.assignedStaffIds || []).filter(id => Number(String(id).replace(/^(stf-|usr-)/i, '')) !== numStaffId), numStaffId]
                              : (prev.assignedStaffIds || []).filter(id => Number(String(id).replace(/^(stf-|usr-)/i, '')) !== numStaffId)
                          }));
                        }}
                        className="w-3.5 h-3.5 text-[#00204a] rounded border-slate-300 focus:ring-[#00204a]"
                      />
                      <span className="text-xs font-semibold text-slate-700 truncate">👤 {s.name}</span>
                    </label>
                  );
                })}
              </div>

              {/* Contractor Selection Status & Multiple Contractor Option */}
              <div className="mt-2 space-y-1.5">
                {(!editingJob.assignedStaffIds || editingJob.assignedStaffIds.length === 0) && (
                  <div className="p-2 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 text-[11px] font-semibold flex items-center gap-1.5">
                    <span>🌐</span>
                    <span><strong>Any Contractor:</strong> No contractor is locked. Tenant will see available slots for all active contractors.</span>
                  </div>
                )}

                {editingJob.assignedStaffIds && editingJob.assignedStaffIds.length === 1 && (
                  <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold flex items-center gap-1.5">
                    <span>🔒</span>
                    <span><strong>Single Contractor:</strong> Tenant can only book on this contractor's calendar.</span>
                  </div>
                )}

                {editingJob.assignedStaffIds && editingJob.assignedStaffIds.length > 1 && (
                  <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingJob.requiresMultipleContractors)}
                        onChange={e => setEditingJob(prev => ({ ...prev, requiresMultipleContractors: e.target.checked }))}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                      />
                      <span className="text-xs font-bold text-indigo-950">
                        👥 Requires Multiple Contractors (Team Job - both attend together)
                      </span>
                    </label>

                    {editingJob.requiresMultipleContractors ? (
                      <p className="text-[10px] text-indigo-700 font-medium pl-6">
                        🤝 <strong>Team Job:</strong> Only overlapping time slots where ALL selected contractors are free simultaneously can be booked.
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-600 font-medium pl-6">
                        ⚡ <strong>Individual Booking:</strong> Tenant can book with any of the selected contractors individually.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <JobTasksEditor
              label="Work Description (Job Boxes)"
              tasks={editingJob.jobTasks}
              onChange={(newTasks) => setEditingJob((prev) => ({
                ...prev,
                jobTasks: newTasks,
                description: tasksToDescriptionText(newTasks),
              }))}
              placeholder="Describe a specific job item..."
            />
          </div>
        )}
      </FormModal>

      {/* ── Delete Confirmation Modal ───────────────────────────────────── */}
      <FormModal
        isOpen={deleteModalOpen}
        onClose={() => { setDeleteModalOpen(false); setJobToDelete(null); }}
        title="Delete Work Order"
        onSubmit={handleConfirmDelete}
        submitLabel={isDeleting ? "Deleting..." : "Yes, Delete Work Order"}
        submitVariant="danger"
      >
        {jobToDelete && (
          <div className="space-y-3 text-xs text-slate-700">
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
              <AlertTriangle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <h4 className="font-extrabold text-red-900 text-sm">Permanent Deletion Warning</h4>
                <p className="mt-1 text-red-700 font-medium">
                  Are you sure you want to delete <strong className="font-black text-red-900">&ldquo;{formatJobDisplayTitle(jobToDelete)}&rdquo;</strong>?
                </p>
                <p className="mt-1 text-red-600 text-[11px]">
                  This will remove the job, its scheduling tokens, and all associated material logs. This action cannot be undone.
                </p>
              </div>
            </div>
          </div>
        )}
      </FormModal>

      {/* ── Work Order Details Modal (Spacious 5-Stage Workflow UI) ─────────── */}
      <FormModal
        isOpen={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        title={formatJobDisplayTitle(selectedJob)}
        maxWidth="max-w-5xl"
      >
        {selectedJob && (
          <div className="space-y-4 text-xs">

            {/* Top Subtitle Bar */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-700">
                  Work Order #{selectedJob.jobNumber || selectedJob.id}
                </span>
                <span className="text-[11px] text-slate-400">•</span>
                <span className="text-[11px] font-semibold text-slate-500">
                  Created: {selectedJob.createdAt || 'Recent'}
                </span>
              </div>
              <span className="px-3 py-1 rounded-xl bg-blue-50 text-[#00204a] font-black text-xs border border-blue-200 shadow-2xs">
                {selectedJob.section}
              </span>
            </div>

            {isJobOverdueInCompleted(selectedJob) && (
              <div className="p-3 bg-red-50 border border-red-300 rounded-xl flex items-center justify-between gap-3 text-red-900">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={18} className="text-red-600 shrink-0" />
                  <div>
                    <p className="text-xs font-black">Invoice Overdue Alert: In Completed Jobs &gt; 2 Days</p>
                    <p className="text-[11px] text-red-700 font-medium">This job was completed more than 48 hours ago and has not been moved to Invoiced.</p>
                  </div>
                </div>
                {isOfficeAdmin && (
                  <button
                    type="button"
                    onClick={() => handleSectionChange(selectedJob.id, 'Invoiced')}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-xs shrink-0 cursor-pointer"
                  >
                    Move to Invoiced
                  </button>
                )}
              </div>
            )}

            {selectedJob.pmNoReplyEscalatedAt && (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between gap-3 text-amber-900">
                <div className="flex items-center gap-2">
                  <span className="text-base">⚠️</span>
                  <div>
                    <p className="font-bold text-xs">Tenant 3-Day No-Reply Escalated</p>
                    <p className="text-[11px] text-amber-800">
                      Automated escalation notification was sent to Property Manager ({selectedJob.managerEmail || 'on file'}) on {new Date(selectedJob.pmNoReplyEscalatedAt).toLocaleString()}.
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-extrabold shrink-0">
                  ESCALATED
                </span>
              </div>
            )}

            {/* Rescheduled Appointment Notice Banner */}
            {selectedJob.cancellationReason && (
              <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-950 shadow-2xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-black text-xs text-amber-950">
                    <AlertTriangle size={15} className="text-amber-700 shrink-0" />
                    <span>Appointment Rescheduled Notice ({selectedJob.cancellationType === 'TENANT_CANCELLED' ? 'Tenant Request' : 'Office / Staff'})</span>
                  </div>
                  <p className="text-xs font-semibold text-amber-900 italic">
                    &ldquo;{selectedJob.cancellationReason}&rdquo;
                  </p>
                  {selectedJob.previousAppointmentDate && (
                    <p className="text-[11px] text-amber-800 font-medium">
                      Previous appointment was: <strong>{selectedJob.previousAppointmentDate}</strong> ({selectedJob.previousAppointmentTime || 'slot pending'})
                    </p>
                  )}
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-200 text-amber-950 text-[10px] font-black border border-amber-300 shrink-0">
                  RESCHEDULED
                </span>
              </div>
            )}

            {/* 5-Stage Visual Workflow Stepper Bar */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-2.5 shadow-2xs">
              <div className="grid grid-cols-5 gap-1.5 text-center text-[11px]">
                {[
                  { stage: 'Quotes', step: 1, label: '1. Photo Request', icon: '📸', desc: 'Tenant SMS' },
                  { stage: 'READY_TO_QUOTE', step: 2, label: '2. Review & Price', icon: '💷', desc: 'Total Charge (£)' },
                  { stage: 'Completed Quotes', step: 3, label: selectedJob?.managerApprovalStatus === 'APPROVED' ? '3. Manager Approved' : '3. Manager Approval', icon: selectedJob?.managerApprovalStatus === 'APPROVED' ? '✅' : '📩', desc: selectedJob?.managerApprovalStatus === 'APPROVED' ? 'Approved - Assign Staff' : 'Quote Sent / Approval' },
                  { stage: 'Jobs Waiting Booking', step: 4, label: '4. Tenant Booking', icon: '📅', desc: 'Calendar Slot' },
                  { stage: 'Jobs', step: 5, label: '5. Confirmed Job', icon: '🔧', desc: 'Scheduled' },
                ].map((s) => {
                  const stageOrder = ['Quotes', 'READY_TO_QUOTE', 'Completed Quotes', 'Jobs Waiting Booking', 'Jobs', 'Completed Jobs', 'Invoiced'];
                  const currentIdx = stageOrder.findIndex(st => isJobInStage(selectedJob.section, st));
                  const thisIdx = stageOrder.findIndex(st => isJobInStage(s.stage, st));
                  const isCurrent = isJobInStage(selectedJob.section, s.stage);
                  const isCompleted = thisIdx !== -1 && currentIdx !== -1 && thisIdx < currentIdx;

                  return (
                    <div
                      key={s.step}
                      className={`p-2 rounded-xl transition-all ${
                        isCurrent
                          ? 'bg-[#00204a] text-white shadow-sm ring-2 ring-blue-400 font-black'
                          : isCompleted
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold'
                          : 'bg-white text-slate-400 border border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>{isCompleted ? '✓' : s.icon}</span>
                        <span className="truncate">{s.label}</span>
                      </div>
                      <span className={`text-[10px] block truncate mt-0.5 ${isCurrent ? 'text-blue-200 font-semibold' : isCompleted ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {s.desc}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Stage Action / Guidance Banner */}
            {selectedJob.section === 'Quotes' && (() => {
              const isManagerResident = (
                (selectedJob.managerName && selectedJob.tenantName && selectedJob.managerName.trim().toLowerCase() === selectedJob.tenantName.trim().toLowerCase()) ||
                /(haart|danielle|wheeler|zack|abbas|martin\s*&\s*co)/i.test(selectedJob.tenantName || '') ||
                selectedJob.tenantName === 'Resident (Awaiting Details)'
              );
              const cleanTenant = isManagerResident ? 'Resident (Awaiting Details)' : (selectedJob.tenantName || 'Tenant');
              const isLandline = /^(01|02|\+441|\+442)/.test((selectedJob.contactPhone || '').replace(/[\s-]/g, '')) || selectedJob.isLandline;

              return (
                <div className={`p-3.5 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-2xs border ${isLandline ? 'bg-amber-50/80 border-amber-200' : 'bg-cyan-50 border-cyan-200'}`}>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md font-black text-[10px] tracking-wide ${isLandline ? 'bg-amber-200 text-amber-900' : 'bg-cyan-200 text-cyan-900'}`}>
                        STEP 1 ACTIVE
                      </span>
                      <h4 className={`font-extrabold text-xs ${isLandline ? 'text-amber-950' : 'text-cyan-950'}`}>
                        {isLandline ? 'UK Landline Detected — SMS Protected' : 'Waiting for Tenant to Upload Photos'}
                      </h4>
                    </div>
                    <p className={`text-[11px] leading-snug ${isLandline ? 'text-amber-900' : 'text-cyan-800'}`}>
                      {isLandline ? (
                        <span>
                          ⚠️ <strong>UK Landline ({selectedJob.contactPhone})</strong> detected. Automated SMS is blocked for landlines to prevent failed dispatches. Please ask agency for tenant mobile number or upload photos directly.
                        </span>
                      ) : (
                        <span>
                          An SMS has been sent to the tenant (<strong>{cleanTenant}</strong>). Once they upload photos via the link, this card automatically moves to <strong>&quot;Ready to Quote&quot;</strong>.
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}/quote-request/${selectedJob.secureToken}`;
                        window.open(url, '_blank');
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-cyan-700 hover:bg-cyan-800 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                      title="Open Tenant Photo Upload page in a new tab"
                    >
                      <ExternalLink size={12} /> Test Tenant Upload Page
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}/quote-request/${selectedJob.secureToken}`;
                        navigator.clipboard.writeText(url);
                        showToast('✓ Photo upload link copied to clipboard!');
                      }}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-cyan-900 bg-white border border-cyan-300 hover:bg-cyan-100 transition-all flex items-center gap-1 shadow-2xs cursor-pointer"
                    >
                      <Copy size={12} /> Copy Link
                    </button>
                    {isLandline ? (
                      <button
                        type="button"
                        disabled={true}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold text-amber-900 bg-amber-200 border border-amber-300 opacity-80 cursor-not-allowed flex items-center gap-1.5 shadow-2xs"
                        title="UK Landlines cannot receive SMS. Please obtain a mobile number (07...)."
                      >
                        <span>🚫 Landline (SMS Blocked)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={remindingQuoteId === selectedJob.id}
                        onClick={() => handleResendQuoteReminder(selectedJob.id)}
                        className="px-3 py-1.5 rounded-xl text-xs font-black text-cyan-950 bg-cyan-200 hover:bg-cyan-300 border border-cyan-300 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                        title="Send another quote photo request reminder SMS to tenant"
                      >
                        <Bell size={13} className={remindingQuoteId === selectedJob.id ? 'animate-bounce' : ''} />
                        <span>{remindingQuoteId === selectedJob.id ? 'Sending SMS...' : '🔔 Send Photo Reminder SMS'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await handleSectionChange(selectedJob.id, 'READY_TO_QUOTE');
                        setSelectedJob(prev => prev ? { ...prev, section: 'READY_TO_QUOTE' } : null);
                      }}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-all cursor-pointer"
                    title="Skip photo step if already known"
                  >
                    Skip Photos ➔
                  </button>
                </div>
              </div>
            );
          })()}

            {(selectedJob.section === 'READY_TO_QUOTE' || selectedJob.section === 'Ready to Quote') && (
              <div className="p-4 rounded-2xl bg-violet-50 border border-violet-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-2xs">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-violet-200 text-violet-900 font-black text-[10px] tracking-wide">
                      STEP 2: PREPARE &amp; SEND QUOTE
                    </span>
                    <h4 className="font-extrabold text-violet-950 text-xs">Photos Uploaded! Enter Quote Price &amp; Send to Manager</h4>
                  </div>
                  <div className="bg-white/80 p-2.5 rounded-xl border border-violet-200 text-[11px] text-violet-900 leading-snug space-y-1">
                    <p className="font-medium">1. Review the photos uploaded by the tenant.</p>
                    <p className="font-medium">2. Enter the amount in <strong>Total Job Charge (£)</strong> (e.g. £150) and click <strong>Save Price</strong>.</p>
                    <p className="font-medium">3. Click <strong>&quot;Send Quote to Property Manager&quot;</strong> — the manager receives a formal quote email with the photos and price.</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={sendingQuoteToManager}
                  onClick={handleSendQuoteToManager}
                  className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-violet-700 hover:bg-violet-800 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer flex-shrink-0 disabled:opacity-50"
                >
                  <Mail size={13} /> {sendingQuoteToManager ? 'Sending Quote...' : 'Send Quote to Property Manager'}
                </button>
              </div>
            )}

            {selectedJob.section === 'Completed Quotes' && (
              <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-400 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-md font-black text-[10px] tracking-wide flex items-center gap-1 shadow-xs ${selectedJob.managerApprovalStatus === 'APPROVED' ? 'bg-emerald-600 text-white' : selectedJob.managerApprovalStatus === 'REJECTED' ? 'bg-rose-600 text-white' : 'bg-emerald-200 text-emerald-900'}`}>
                      <CheckCircle2 size={12} /> {selectedJob.managerApprovalStatus === 'APPROVED' ? 'MANAGER APPROVED ✓' : selectedJob.managerApprovalStatus === 'REJECTED' ? 'QUOTE REJECTED ✕' : 'STEP 3: AWAITING APPROVAL'}
                    </span>
                    <h4 className="font-extrabold text-emerald-950 text-xs">
                      {selectedJob.managerApprovalStatus === 'APPROVED'
                        ? 'Quote Approved by Manager! Next: Assign Staff & Send Booking Link'
                        : selectedJob.managerApprovalStatus === 'REJECTED'
                          ? 'Quote Rejected by Property Manager via Email'
                          : 'Quote Sent to Manager — Waiting for Approval'}
                    </h4>
                  </div>

                  {selectedJob.managerApprovalStatus === 'APPROVED' ? (
                    <div className="bg-white p-3 rounded-xl border border-emerald-300 text-xs text-emerald-950 shadow-2xs space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-700 font-extrabold flex items-center gap-1">
                          <CheckCircle2 size={13} className="text-emerald-600" /> Manager Approval Confirmed:
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold italic">
                          &ldquo;{selectedJob.managerApprovalNotes || 'Approved, please proceed.'}&rdquo;
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-medium pt-0.5">
                        <strong>Next Step:</strong> Select a technician below (e.g. <strong>☑ Kavell Lewis</strong>) and click <strong>&quot;Move to Jobs Waiting Booking &amp; Send SMS&quot;</strong>.
                      </p>
                    </div>
                  ) : selectedJob.managerApprovalStatus === 'REJECTED' ? (
                    <div className="bg-rose-50 p-3 rounded-xl border border-rose-300 text-xs text-rose-950 shadow-2xs space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-rose-700 font-extrabold flex items-center gap-1">
                          ✕ Quote Declined / Rejected:
                        </span>
                        <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-900 font-bold italic">
                          &ldquo;{selectedJob.managerApprovalNotes || 'Rejected by Property Manager.'}&rdquo;
                        </span>
                      </div>
                      <p className="text-[11px] text-rose-800 font-medium pt-0.5">
                        Please review the property manager feedback before revising quote.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-200 text-[11px] text-emerald-900 leading-snug space-y-1">
                      <p className="font-medium">1. Wait for Property Manager approval reply by email (e.g. <em>&quot;Approved, please proceed&quot;</em>).</p>
                      <p className="font-medium">2. Once received, click below to mark as approved, then select a technician.</p>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await jobService.updateJobStatus(selectedJob.id, {
                              manager_approval_status: 'APPROVED',
                              manager_approval_notes: 'Approved, please proceed.'
                            });
                            setSelectedJob(prev => prev ? { ...prev, managerApprovalStatus: 'APPROVED', managerApprovalNotes: 'Approved, please proceed.' } : null);
                            setJobs(prev => prev.map(j => j.id === selectedJob.id ? { ...j, managerApprovalStatus: 'APPROVED', managerApprovalNotes: 'Approved, please proceed.' } : j));
                            showToast('✓ Quote marked as Approved by Property Manager.');
                          } catch(e) {
                            showToast(e.message || 'Error updating approval status');
                          }
                        }}
                        className="mt-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black inline-flex items-center gap-1 shadow-2xs cursor-pointer"
                      >
                        <Check size={11} /> Mark Manager Approved Now
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const hasContractor = selectedJob && (selectedJob.assignedStaffId || (selectedJob.assignedStaffIds && selectedJob.assignedStaffIds.length > 0));
                    const ok = await handleSectionChange(selectedJob.id, 'Jobs Waiting Booking');
                    if (ok) {
                      setSelectedJob(null);
                      showToast(
                        hasContractor
                          ? '✓ Work order moved to Jobs Waiting Booking. SMS booking link sent to tenant.'
                          : '✓ Work order moved to Jobs Waiting Booking (Auto-assignment active). SMS booking link sent to tenant.'
                      );
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-emerald-700 hover:bg-emerald-800 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer flex-shrink-0"
                >
                  <CheckCircle2 size={15} /> Move to Jobs Waiting Booking &amp; Send SMS
                </button>
              </div>
            )}

            {(selectedJob.section === 'Jobs Waiting Booking' || selectedJob.section === 'Waiting Job Booking') && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-2xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-amber-200 text-amber-900 font-black text-[10px] tracking-wide">
                      STEP 4 ACTIVE
                    </span>
                    <h4 className="font-extrabold text-amber-950 text-xs">Calendar Booking Link Sent to Tenant</h4>
                  </div>
                  <p className="text-[11px] text-amber-800 leading-snug">
                    The booking link has been sent to the tenant by SMS. As soon as the tenant picks a slot, this card automatically moves to <strong>&quot;Jobs&quot;</strong>.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => copyJobLink(selectedJob)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <Copy size={13} /> Copy Booking Link
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/booking/${selectedJob.secureToken}`;
                      window.open(url, '_blank');
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <ExternalLink size={13} /> Test Booking Page
                  </button>
                  <button
                    type="button"
                    disabled={remindingBookingId === selectedJob.id}
                    onClick={() => handleResendBookingReminder(selectedJob.id)}
                    className="px-3 py-1.5 rounded-xl text-xs font-black text-amber-950 bg-amber-200 hover:bg-amber-300 border border-amber-300 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                    title="Send another booking reminder SMS to tenant"
                  >
                    <Bell size={13} className={remindingBookingId === selectedJob.id ? 'animate-bounce' : ''} />
                    <span>{remindingBookingId === selectedJob.id ? 'Sending SMS...' : '🔔 Send Reminder SMS'}</span>
                  </button>
                </div>
              </div>
            )}

            {selectedJob.section === 'Jobs' && (
              <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-3 shadow-2xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-blue-200 text-blue-900 font-black text-[10px] tracking-wide">
                      STEP 5 ACTIVE
                    </span>
                    <h4 className="font-extrabold text-blue-950 text-xs">Job Booked &amp; Scheduled on Staff Calendar</h4>
                  </div>
                  <p className="text-[11px] text-blue-800 leading-snug">
                    Appointment: <strong>{resolveJobSchedule(selectedJob).display}</strong>. Staff will perform the job and upload completion photos &amp; materials report.
                  </p>
                </div>
              </div>
            )}

            {/* 2-Column Responsive Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">

              {/* ── Left Column: Basic Details & Description (col-span-5) ──────── */}
              <div className="lg:col-span-5 space-y-4">

                {/* Clean Data Details Grid */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider pb-1 border-b border-slate-200">
                    📋 Work Order Details
                  </h4>
                  {(() => {
                    const matchedTenant = tenants.find(t => {
                      const tName = (t.full_name || t.name || '').trim().toLowerCase();
                      const jTenantName = (selectedJob.tenantName || selectedJob.residentName || '').trim().toLowerCase();
                      const tPhone = (t.phone || '').replace(/\D/g, '');
                      const jPhone = (selectedJob.contactPhone || '').replace(/\D/g, '');

                      return (
                        (selectedJob.tenantId && String(t.id) === String(selectedJob.tenantId)) ||
                        (tName && jTenantName && (tName === jTenantName || tName.includes(jTenantName) || jTenantName.includes(tName))) ||
                        (tPhone && jPhone && (tPhone === jPhone || tPhone.endsWith(jPhone) || jPhone.endsWith(tPhone)))
                      );
                    });
                    const tenantEmailVal = selectedJob.contactEmail || selectedJob.tenantEmail || selectedJob.residentEmail || selectedJob.email || matchedTenant?.email || '—';
                    const scheduleInfo = resolveJobSchedule(selectedJob);

                    // Manager as tenant guard
                    const isManagerResident = (
                      (selectedJob.managerName && selectedJob.tenantName && selectedJob.managerName.trim().toLowerCase() === selectedJob.tenantName.trim().toLowerCase()) ||
                      /(haart|danielle|wheeler|zack|abbas|martin\s*&\s*co)/i.test(selectedJob.tenantName || '') ||
                      selectedJob.tenantName === 'Resident (Awaiting Details)'
                    );
                    const cleanTenantDisplay = isManagerResident ? 'Resident (Awaiting Details)' : (selectedJob.tenantName || '—');

                    const phonesList = Array.isArray(selectedJob.contactPhones) && selectedJob.contactPhones.length > 0
                      ? selectedJob.contactPhones
                      : (selectedJob.contactPhone ? [{ name: '', phone: selectedJob.contactPhone }] : []);
                    const hasAnyMobile = phonesList.some(p => !/^(01|02|\+441|\+442)/.test((p.phone || '').replace(/[\s-]/g, '')));
                    const isLandline = phonesList.length > 0 && !hasAnyMobile;
                    const cleanPhoneDisplay = phonesList.length > 0
                      ? phonesList.map(p => `${p.name ? `${p.name}: ` : ''}${p.phone}${/^(01|02|\+441|\+442)/.test((p.phone || '').replace(/[\s-]/g, '')) ? ' (Landline)' : ''}`).join(', ')
                      : '—';

                    // Full Address reconstruction
                    let cleanAddress = selectedJob.address || '—';
                    if (cleanAddress && !/\d+/.test(cleanAddress) && selectedJob.title && /\d+\s+[A-Za-z]+/.test(selectedJob.title)) {
                      const streetMatch = selectedJob.title.match(/\d+[\s\w]+?(?=\s*-\s*|\s*\/|\s*,|$)/);
                      if (streetMatch && !cleanAddress.toLowerCase().includes(streetMatch[0].toLowerCase())) {
                        cleanAddress = `${streetMatch[0].trim()}, ${cleanAddress}`;
                      }
                    }

                    return [
                      { label: 'Work Order Sent By:', value: selectedJob.managerName || '—' },
                      { label: 'Manager Email:', value: selectedJob.managerEmail || '—', highlight: true },
                      { label: 'Full Address:', value: cleanAddress },
                      { label: 'Tenant Name:', value: cleanTenantDisplay, amber: isManagerResident },
                      { label: 'Tenant Phone:', value: cleanPhoneDisplay, highlight: !isLandline, amber: isLandline },
                      { label: 'Tenant Email:', value: tenantEmailVal, highlight: tenantEmailVal !== '—' },
                      { label: 'Hours Required:', value: `${getEffectiveDurationHours(selectedJob.scheduledTimeSlot, selectedJob.durationHours)}h`, amber: true },
                      { label: 'Assigned Staff:', value: selectedJob.assignedStaffName ? `👤 ${selectedJob.assignedStaffName}` : '—', highlight: true },
                      { label: 'Scheduled Date:', value: scheduleInfo.display, green: scheduleInfo.hasSchedule },
                      { label: 'Priority:', value: selectedJob.priority || 'NORMAL', badge: true },
                      { label: 'Current Stage:', value: selectedJob.section, stageBadge: true },
                    ].map(row => (
                      <div key={row.label} className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-slate-500 font-semibold w-36 flex-shrink-0">{row.label}</span>
                        {row.stageBadge ? (
                          <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-800 font-extrabold border border-blue-200">{row.value}</span>
                        ) : row.badge ? (
                          <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${row.value === 'URGENT' ? 'bg-red-100 text-red-800 border border-red-200' :
                              row.value === 'HIGH' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                                'bg-slate-200 text-slate-800'
                            }`}>{row.value}</span>
                        ) : (
                          <span className={`font-bold text-right truncate ${row.green ? 'text-emerald-700' : row.highlight ? 'text-blue-700 font-mono' : row.amber ? 'text-amber-700' : 'text-slate-900'}`}>
                            {row.value}
                          </span>
                        )}
                      </div>
                    ));
                  })()}
                </div>

                {/* Parts Order Status & Staff Notes */}
                <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-amber-900 font-black uppercase tracking-wider text-[11px]">
                      📦 Parts Status & Staff Notes
                    </p>
                    <button
                      type="button"
                      disabled={savingJobExtras}
                      onClick={handleSaveJobExtras}
                      className="px-3 py-1 rounded-lg bg-[#00204a] hover:bg-[#001738] text-white text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50"
                    >
                      {savingJobExtras ? 'Saving...' : 'Save Notes & Parts'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Parts Order Status</label>
                      <select
                        value={partStatusDraft}
                        onChange={(e) => setPartStatusDraft(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#00204a]"
                      >
                        <option value="">None</option>
                        <option value="Item Ordered">📦 Item Ordered</option>
                        <option value="Item Delivered">✅ Item Delivered</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Ordered Item Name (Optional)</label>
                      <input
                        type="text"
                        value={partItemDraft}
                        onChange={(e) => setPartItemDraft(e.target.value)}
                        placeholder="e.g. Boiler Valve"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-[#00204a]"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <StaffNotesHeader count={Array.isArray(selectedJob.staffNotesHistory) ? selectedJob.staffNotesHistory.length : (selectedJob.staffNotes ? 1 : 0)} />
                    <StaffNotesHistoryList notes={selectedJob.staffNotesHistory} fallbackText={selectedJob.staffNotes} />
                    <textarea
                      rows={2}
                      value={staffNotesDraft}
                      onChange={(e) => setStaffNotesDraft(e.target.value)}
                      placeholder="Write a new staff note (appended with your name & timestamp)..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a]"
                    />
                  </div>
                </div>

                {/* Work Description / Job Boxes */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                      {Array.isArray(selectedJob.jobTasks) && selectedJob.jobTasks.length > 0 ? 'Job Checklist Boxes:' : 'Work Description:'}
                    </p>
                    {Array.isArray(selectedJob.jobTasks) && selectedJob.jobTasks.length > 0 && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200">
                        {selectedJob.jobTasks.filter(t => t.completed).length}/{selectedJob.jobTasks.length} Done
                      </span>
                    )}
                  </div>
                  {Array.isArray(selectedJob.jobTasks) && selectedJob.jobTasks.length > 0 ? (
                    <div className="space-y-1.5">
                      {selectedJob.jobTasks.map((t, idx) => (
                        <div
                          key={t.id || idx}
                          className={`p-2.5 rounded-xl border flex items-start gap-2 text-xs font-medium shadow-2xs ${
                            t.completed
                              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                              : 'bg-white border-slate-200 text-slate-800'
                          }`}
                        >
                          {t.completed ? (
                            <CheckSquare size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Square size={15} className="text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1 min-w-0">
                            <span className={t.completed ? 'line-through text-emerald-900' : ''}>{t.text}</span>
                            {t.completed && t.completedBy && (
                              <span className="block text-[10px] text-emerald-700 font-semibold mt-0.5">
                                ✓ Ticked by {t.completedBy}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-white text-slate-800 leading-relaxed border border-slate-200 whitespace-pre-line font-medium shadow-2xs">
                      {selectedJob.description || 'No description provided.'}
                    </div>
                  )}
                </div>

              </div>

              {/* ── Right Column: Photos, Pricing, Staff Allocation (col-span-7) ─── */}
              <div className="lg:col-span-7 space-y-4">

                {/* Attached Photos & Evidence (Resident + Admin Uploads + Contractor) */}
                {(() => {
                  const rawPhotos = [
                    ...(selectedJob.customerPhotos || []),
                    ...(selectedJob.completionPhotos || []),
                    ...(selectedJob.attachedPhotos || []),
                    ...(selectedJob.residentPhotos || []),
                    ...((selectedJob.photoUrls || []).map((url, i) => ({ file_path: url, file_name: `Photo ${i + 1}` }))),
                  ];
                  const uniquePhotos = [];
                  const seen = new Set();
                  for (const p of rawPhotos) {
                    const path = p.filePath || p.file_path || (typeof p === 'string' ? p : '');
                    if (path && !seen.has(path)) {
                      seen.add(path);
                      uniquePhotos.push({
                        id: p.id || path,
                        filePath: path,
                        fileName: p.fileName || p.file_name || 'Photo',
                        mediaType: p.mediaType || p.media_type || 'PHOTO',
                        createdAt: p.createdAt || p.created_at
                      });
                    }
                  }

                  return (
                    <div className="p-4 rounded-2xl bg-violet-50/90 border border-violet-200 space-y-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-black text-violet-900 uppercase tracking-wider flex items-center gap-1.5">
                            <ImageIcon size={15} className="text-violet-700" /> Attached Photos &amp; Evidence ({uniquePhotos.length})
                          </h4>
                          <p className="text-[10px] text-violet-700">Resident issue photos, contractor evidence &amp; office reference photos</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={uniquePhotos.length === 0}
                            onClick={() => handleDownloadAllPhotos(uniquePhotos)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 transition-all shadow-xs ${
                              uniquePhotos.length > 0
                                ? 'bg-violet-600 hover:bg-violet-700 text-white cursor-pointer'
                                : 'bg-violet-100 text-violet-400 border border-violet-200 cursor-not-allowed'
                            }`}
                            title={uniquePhotos.length > 0 ? "Download all photos with 1 click" : "No photos uploaded yet"}
                          >
                            <Download size={12} />
                            <span>Download All ({uniquePhotos.length})</span>
                          </button>
                          <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-violet-200 text-violet-950 border border-violet-300">
                            {uniquePhotos.length} {uniquePhotos.length === 1 ? 'PHOTO' : 'PHOTOS'}
                          </span>
                        </div>
                      </div>

                      {uniquePhotos.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                          {uniquePhotos.map((photo, idx) => {
                            const imgUrl = resolveMediaUrl(photo.filePath);
                            return (
                              <div
                                key={photo.id || idx}
                                className="group relative rounded-xl overflow-hidden border border-violet-200 bg-white hover:border-violet-500 hover:shadow-md transition-all block shadow-2xs"
                              >
                                <a
                                  href={imgUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="Click to view full image in new tab"
                                  className="block"
                                >
                                  <div className="h-28 w-full bg-slate-100 flex items-center justify-center overflow-hidden">
                                    {photo.mediaType === 'VIDEO' ? (
                                      <video src={imgUrl} className="w-full h-full object-cover" />
                                    ) : (
                                      <img
                                        src={imgUrl}
                                        alt={photo.fileName || `Photo ${idx + 1}`}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                        onError={(e) => {
                                          e.target.onerror = null;
                                          e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%2394a3b8" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
                                        }}
                                      />
                                    )}
                                  </div>
                                </a>
                                <div className="p-1.5 bg-white border-t border-slate-100 flex items-center justify-between gap-1">
                                  <span className="text-[10px] font-semibold text-slate-700 truncate max-w-[100px]" title={photo.fileName}>
                                    {photo.fileName || `Photo ${idx + 1}`}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadAllPhotos([photo])}
                                      className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-violet-700 transition-colors cursor-pointer"
                                      title="Download this photo"
                                    >
                                      <Download size={11} />
                                    </button>
                                    <a
                                      href={imgUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-violet-700 transition-colors"
                                      title="Open full view"
                                    >
                                      <ExternalLink size={11} />
                                    </a>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-xl bg-white border border-dashed border-violet-200 text-center text-slate-400">
                          <p className="text-xs font-medium">No photos attached to this work order yet.</p>
                        </div>
                      )}

                      {/* Admin Photo Upload Button across ANY section */}
                      <div className="pt-2 border-t border-violet-200/80 flex items-center gap-2">
                        <label className="flex-1 cursor-pointer">
                          <div className="py-2 px-3 border border-dashed border-violet-400 bg-white hover:bg-violet-100/60 rounded-xl text-center text-xs font-bold text-violet-800 flex items-center justify-center gap-2 transition-colors shadow-2xs">
                            <Camera size={14} className="text-violet-600" />
                            <span>{uploadingPhotos ? 'Uploading Photos to Cloud...' : '+ Upload Photos (Contractor & Office Team can see)'}</span>
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={uploadingPhotos}
                            onChange={handleAdminPhotoUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })()}

                {/* Financial Summary & Quote Pricing (Admin Only) */}
                {user?.roleKey === 'office-admin' && (() => {
                  const revenue = selectedJob.quoteAmount != null ? parseFloat(selectedJob.quoteAmount) : null;
                  const materialCost = selectedJob.totalMaterialCost != null ? parseFloat(selectedJob.totalMaterialCost) : 0;
                  const profit = revenue != null ? revenue - materialCost : null;
                  const margin = revenue != null && revenue > 0 ? ((profit / revenue) * 100).toFixed(1) : null;
                  const isProfit = profit != null && profit >= 0;

                  return (
                    <div className="p-4 rounded-2xl bg-emerald-50/90 border border-emerald-200 space-y-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <h4 className="text-emerald-900 font-black text-xs flex items-center gap-1.5 uppercase tracking-wider">
                          <PoundSterling size={15} className="text-emerald-700" /> Financial Summary &amp; Quote Price
                        </h4>
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-200/60 px-2 py-0.5 rounded-md">
                          👉 Enter price in &apos;Ready to Quote&apos;
                        </span>
                      </div>

                      {/* Total Job Charge input */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                        <label className="text-emerald-950 text-xs font-extrabold w-44 flex-shrink-0">
                          Total Job Charge (£):
                        </label>
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={quoteInput}
                            onChange={e => setQuoteInput(e.target.value)}
                            className="flex-1 bg-white border border-emerald-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 shadow-2xs"
                            placeholder="e.g. 150.00"
                          />
                          <button
                            type="button"
                            onClick={handleSaveQuote}
                            disabled={savingQuote}
                            className="px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 transition-colors disabled:opacity-50 cursor-pointer flex-shrink-0 shadow-sm"
                          >
                            {savingQuote ? 'Saving...' : 'Save Price'}
                          </button>
                        </div>
                      </div>

                      {/* Read-only financial breakdown */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-emerald-200/70">
                        <div className="bg-white rounded-xl p-2.5 text-center border border-emerald-100 shadow-2xs">
                          <p className="text-[10px] text-slate-500 font-bold mb-0.5">Revenue</p>
                          <p className="text-emerald-700 font-black text-sm">£{revenue != null ? revenue.toFixed(2) : '0.00'}</p>
                        </div>
                        <div className="bg-white rounded-xl p-2.5 text-center border border-emerald-100 shadow-2xs">
                          <p className="text-[10px] text-slate-500 font-bold mb-0.5">Material Cost</p>
                          <p className="text-amber-700 font-black text-sm">£{materialCost.toFixed(2)}</p>
                        </div>
                        <div className="bg-white rounded-xl p-2.5 text-center border border-emerald-100 shadow-2xs">
                          <p className="text-[10px] text-slate-500 font-bold mb-0.5">Profit / Loss</p>
                          <p className={`font-black text-sm flex items-center justify-center gap-1 ${isProfit ? 'text-emerald-700' : 'text-red-600'}`}>
                            {isProfit ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                            {profit != null ? `£${profit.toFixed(2)}` : '£0.00'}
                          </p>
                        </div>
                        <div className="bg-white rounded-xl p-2.5 text-center border border-emerald-100 shadow-2xs">
                          <p className="text-[10px] text-slate-500 font-bold mb-0.5">Profit Margin</p>
                          <p className={`font-black text-sm ${isProfit ? 'text-emerald-700' : 'text-red-600'}`}>
                            {margin != null ? `${margin}%` : '—'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Staff Allocation & Travel Optimization */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <label className="block text-xs font-black text-slate-800 uppercase tracking-wider">
                        📅 Allocate Job to Staff Calendar (Technician):
                      </label>
                      <p className="text-[10px] text-blue-700 font-bold">
                        👉 Assign the technician here after the Manager approves the quote. The tenant will see this technician&apos;s available slots.
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium">
                      Multi-select supported
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 bg-white border border-slate-200 rounded-xl p-3 max-h-36 overflow-y-auto shadow-2xs">
                    {staffList.filter(s => s.role !== 'Office Team' && s.role !== 'Office Admin').map(s => {
                      const staffId = s.profileId || s.id;
                      const isSelected = selectedJob.assignedStaffIds?.includes(staffId) || String(selectedJob.assignedStaffId) === String(staffId);
                      return (
                        <label key={staffId} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg transition-colors">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={async (e) => {
                              const checked = e.target.checked;
                              const numStaffId = Number(String(staffId).replace(/^(stf-|usr-)/i, ''));
                              let currentIds = (selectedJob.assignedStaffIds || (selectedJob.assignedStaffId ? [selectedJob.assignedStaffId] : []))
                                .map(id => Number(String(id).replace(/^(stf-|usr-)/i, '')))
                                .filter(Boolean);
                              let newStaffIds = checked
                                ? [...currentIds.filter(id => id !== numStaffId), numStaffId]
                                : currentIds.filter(id => id !== numStaffId);

                              try {
                                await jobService.updateJobStatus(selectedJob.id, { 
                                  assignedStaffIds: newStaffIds,
                                  assignedStaffId: newStaffIds.length > 0 ? newStaffIds[0] : null
                                });
                                await loadPipelineData();

                                const updatedNames = staffList.filter(st => {
                                  const sNum = Number(String(st.profileId || st.id).replace(/^(stf-|usr-)/i, ''));
                                  return newStaffIds.includes(sNum);
                                }).map(st => st.name);
                                setSelectedJob(prev => ({
                                  ...prev,
                                  assignedStaffIds: newStaffIds,
                                  assignedStaffNames: updatedNames,
                                  assignedStaffName: updatedNames.length > 0 ? updatedNames[0] : null
                                }));
                                showToast('✓ Technicians updated.');
                              } catch (err) {
                                showToast(err.message || 'Failed to update assigned staff.', 'error');
                              }
                            }}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-[#00204a] focus:ring-[#00204a]"
                          />
                          <span className="text-xs font-semibold text-slate-800 truncate">👤 {s.name}</span>
                        </label>
                      );
                    })}
                  </div>

                  {/* Smart Suggestions */}
                  <div className="p-2.5 bg-indigo-50 border border-indigo-200 rounded-xl space-y-1">
                    <h5 className="text-indigo-900 font-extrabold text-[10px] flex items-center gap-1.5 uppercase tracking-wider">
                      📍 Smart Suggestion (Radius Optimization)
                    </h5>
                    <div className="flex items-start gap-1.5 text-[11px]">
                      <span className="text-base">🤖</span>
                      {loadingSuggestion ? (
                        <p className="text-indigo-700 flex items-center gap-1 font-medium">
                          <Loader2 size={11} className="animate-spin" /> Calling Google Maps API for drive times...
                        </p>
                      ) : suggestion ? (
                        <p className="text-indigo-900 leading-snug">
                          Recommend <span className="font-bold bg-indigo-100 text-indigo-950 px-1 py-0.5 rounded">{suggestion.staff.name}</span>. Currently <strong>{suggestion.driveTimeText}</strong> ({suggestion.distanceText}) away.
                        </p>
                      ) : (
                        <p className="text-indigo-700 leading-snug">
                          No travel optimization suggestions available at this time.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Technician Completion Evidence (if completed/invoiced) */}
                {((selectedJob.completionPhotos && selectedJob.completionPhotos.length > 0) || selectedJob.completionReport) && (
                  <div className="p-4 rounded-2xl bg-emerald-50/90 border border-emerald-200 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                        <CheckCircle2 size={15} className="text-emerald-700" /> Technician Completion Evidence
                      </h4>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!selectedJob.completionPhotos || selectedJob.completionPhotos.length === 0}
                          onClick={() => handleDownloadAllPhotos(selectedJob.completionPhotos)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 transition-all shadow-xs ${
                            selectedJob.completionPhotos && selectedJob.completionPhotos.length > 0
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                              : 'bg-emerald-100 text-emerald-400 border border-emerald-200 cursor-not-allowed'
                          }`}
                          title={selectedJob.completionPhotos && selectedJob.completionPhotos.length > 0 ? "Download all completion proof photos with 1 click" : "No completion photos"}
                        >
                          <Download size={12} />
                          <span>Download All ({selectedJob.completionPhotos?.length || 0})</span>
                        </button>
                        <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-950 border border-emerald-300">
                          {selectedJob.completionReport?.completionStatus || 'COMPLETED'}
                        </span>
                      </div>
                    </div>

                    {(selectedJob.completionReports && selectedJob.completionReports.length > 0) ? (
                      <div className="space-y-2.5">
                        {selectedJob.completionReports.map((rep, rIdx) => (
                          <div key={`p-rep-${rep.id || rIdx}`} className="p-3 rounded-xl bg-white border border-emerald-200 space-y-2 shadow-2xs">
                            <div className="flex items-center justify-between flex-wrap gap-1.5 text-[11px] font-semibold text-emerald-950">
                              <span>
                                👤 {selectedJob.completionReports.length > 1 ? `Visit #${selectedJob.completionReports.length - rIdx} — ` : 'Completed by: '}
                                <strong>{rep.staffName || selectedJob.assignedStaffName || 'Technician'}</strong>
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                                  {rep.completionStatus || 'COMPLETED'}
                                </span>
                                {rep.completedAt && (
                                  <span className="text-[10px] text-slate-600">📅 {new Date(rep.completedAt).toLocaleString()}</span>
                                )}
                              </div>
                            </div>
                            {rep.workReportSummary && (
                              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 text-xs leading-relaxed font-medium whitespace-pre-wrap">
                                {rep.workReportSummary}
                              </div>
                            )}
                            {rep.photos && rep.photos.length > 0 && (
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                                {rep.photos.map((photo, pIdx) => {
                                  const rawUrl = photo.filePath || photo.file_path || '';
                                  const imgUrl = resolveMediaUrl(rawUrl);
                                  const fileName = photo.fileName || photo.file_name || ('Photo ' + (pIdx + 1));
                                  return (
                                    <a
                                      key={`vrp-${photo.id || pIdx}`}
                                      href={imgUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="relative rounded-lg overflow-hidden border border-emerald-200 bg-slate-100 aspect-square block hover:shadow-md transition-all"
                                      title={`${photo.mediaType || 'PHOTO'}: ${fileName}`}
                                    >
                                      {(photo.mediaType === 'VIDEO' || photo.media_type === 'VIDEO') ? (
                                        <video src={imgUrl} className="w-full h-full object-cover" />
                                      ) : (
                                        <img src={imgUrl} alt={fileName} loading="lazy" className="w-full h-full object-cover" />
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
                    ) : (
                      <>
                        {(selectedJob.completionReport?.completedAt || selectedJob.completionReport?.staffName) && (
                          <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-950 bg-white/80 rounded-xl p-2 border border-emerald-200">
                            <span>👤 Completed by: <strong>{selectedJob.completionReport?.staffName || selectedJob.assignedStaffName || 'Technician'}</strong></span>
                            {selectedJob.completionReport?.completedAt && (
                              <span>📅 {new Date(selectedJob.completionReport.completedAt).toLocaleString()}</span>
                            )}
                          </div>
                        )}

                        {selectedJob.completionReport?.workReportSummary && (
                          <div className="space-y-1">
                            <p className="text-[11px] font-bold text-emerald-950">Technician Report Notes:</p>
                            <div className="p-2.5 rounded-xl bg-white border border-emerald-200 text-slate-800 text-xs leading-relaxed font-medium">
                              {selectedJob.completionReport.workReportSummary}
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {/* Contractor Completion Proof Photos Grid */}
                    {selectedJob.completionPhotos && selectedJob.completionPhotos.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-emerald-200/70">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold text-emerald-950 flex items-center gap-1.5">
                            <Camera size={13} className="text-emerald-700" />
                            Work Completion Proof Photos ({selectedJob.completionPhotos.length})
                          </p>
                          <span className="text-[10px] text-emerald-700 font-medium">Click photo to view full size</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                          {selectedJob.completionPhotos.map((photo, idx) => {
                            const rawUrl = photo.filePath || photo.file_path || (typeof photo === 'string' ? photo : '');
                            const imgUrl = resolveMediaUrl(rawUrl);
                            const fileName = photo.fileName || photo.file_name || ('Proof Photo ' + (idx + 1));
                            return (
                              <div
                                key={photo.id || idx}
                                className="group relative rounded-xl overflow-hidden border border-emerald-200 bg-white hover:border-emerald-500 hover:shadow-md transition-all shadow-2xs flex flex-col"
                              >
                                <a
                                  href={imgUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="h-28 w-full bg-slate-100 flex items-center justify-center overflow-hidden cursor-pointer"
                                  title="Click to view full photo in new tab"
                                >
                                  {(photo.mediaType === 'VIDEO' || photo.media_type === 'VIDEO') ? (
                                    <video src={imgUrl} className="w-full h-full object-cover" />
                                  ) : (
                                    <img
                                      src={imgUrl}
                                      alt={fileName}
                                      loading="lazy"
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                      onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23059669" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
                                      }}
                                    />
                                  )}
                                </a>
                                <div className="p-1.5 bg-white border-t border-slate-100 flex items-center justify-between gap-1">
                                  <span className="text-[10px] font-semibold text-slate-700 truncate" title={fileName}>
                                    {fileName}
                                  </span>
                                  <div className="flex items-center gap-1 flex-shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDownloadAllPhotos([photo]);
                                      }}
                                      className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded transition-colors cursor-pointer"
                                      title="Download individual photo"
                                    >
                                      <Download size={11} />
                                    </button>
                                    <a
                                      href={imgUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded transition-colors"
                                      title="Open full size"
                                    >
                                      <ExternalLink size={11} />
                                    </a>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>

            {/* ── Unified Full Stage, Reschedule & Visit History Timeline (with Photos & Reports) ── */}
            {selectedJob.jobTimeline && selectedJob.jobTimeline.length > 0 ? (
              <JobHistoryTimeline timeline={selectedJob.jobTimeline} />
            ) : (
              ((selectedJob.appointmentHistory && selectedJob.appointmentHistory.length > 0) || (selectedJob.assignmentHistory && selectedJob.assignmentHistory.length > 0) || selectedJob.cancellationReason) && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <History size={14} className="text-blue-700" /> Appointment, Reschedule &amp; Action History
                  </h4>
                  <span className="text-[10px] font-bold text-slate-500">
                    {(selectedJob.appointmentHistory?.length || 0) + (selectedJob.assignmentHistory?.length || 0) + (selectedJob.cancellationReason ? 1 : 0)} Events Logged
                  </span>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {/* Current Active Cancellation/Reschedule if not in appointmentHistory */}
                  {selectedJob.cancellationReason && (!selectedJob.appointmentHistory || !selectedJob.appointmentHistory.some(a => a.reason === selectedJob.cancellationReason)) && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                      <AlertTriangle size={14} className="text-amber-700 shrink-0 mt-0.5" />
                      <div className="flex-1 space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-[11px] text-amber-900">
                            Rescheduled ({selectedJob.cancellationType === 'TENANT_CANCELLED' ? 'Tenant Request' : 'Office / Staff'})
                          </span>
                          <span className="text-[10px] text-amber-700 font-semibold">{selectedJob.cancelledAt || 'Recent'}</span>
                        </div>
                        <p className="italic font-medium text-amber-900 text-[11px]">
                          &ldquo;{selectedJob.cancellationReason}&rdquo;
                        </p>
                        {selectedJob.previousAppointmentDate && (
                          <p className="text-[10px] text-amber-800">
                            Previous slot: {selectedJob.previousAppointmentDate} ({selectedJob.previousAppointmentTime || 'time slot'})
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Appointment History Logs */}
                  {selectedJob.appointmentHistory && selectedJob.appointmentHistory.map((ah, idx) => (
                    <div key={`ah-${ah.id || idx}`} className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 flex items-start gap-2 shadow-2xs">
                      <span className="text-sm shrink-0">
                        {ah.actionType === 'CANCELLATION' ? '🔄' : ah.actionType === 'RESCHEDULE' ? '📅' : '⚡'}
                      </span>
                      <div className="flex-1 space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[11px] text-slate-900">
                            {ah.actionType === 'CANCELLATION'
                              ? `Rescheduled / Cancelled (${ah.cancellationType === 'TENANT_CANCELLED' ? 'Tenant' : 'Office'})`
                              : ah.actionType === 'RESCHEDULE'
                                ? 'Calendar Reschedule'
                                : 'Calendar Dispatch'}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">
                            {ah.timestamp ? new Date(ah.timestamp).toLocaleString() : ''}
                          </span>
                        </div>
                        {ah.reason && (
                          <p className="text-[11px] text-slate-700 italic font-medium">
                            Reason: &ldquo;{ah.reason}&rdquo;
                          </p>
                        )}
                        {(ah.previousDate || ah.newDate) && (
                          <p className="text-[10px] text-slate-500">
                            {ah.previousDate && `From: ${ah.previousDate} (${ah.previousTime || ''}) `}
                            {ah.newDate && `➔ To: ${ah.newDate} (${ah.newTime || ''})`}
                          </p>
                        )}
                        <p className="text-[9px] text-slate-400">
                          By: {ah.performedByName || 'Admin'} ({ah.performedByRole || 'STAFF'})
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* Assignment History Logs */}
                  {selectedJob.assignmentHistory && selectedJob.assignmentHistory.map((log, idx) => (
                    <div key={`assign-${log.id || idx}`} className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 flex items-start gap-2 shadow-2xs">
                      <span className="text-sm shrink-0">👤</span>
                      <div className="flex-1 space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[11px] text-slate-900">
                            Staff Assigned: {log.technician?.name || 'Contractor'}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">
                            {log.timestamp ? new Date(log.timestamp).toLocaleString() : ''}
                          </span>
                        </div>
                        {log.reason && (
                          <p className="text-[10px] text-slate-600">
                            Rule: {log.reason}
                          </p>
                        )}
                        <p className="text-[9px] text-slate-400">
                          Type: {log.assignmentType} • Assigned by: {log.assignedBy || 'System'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              )
            )}

            {/* ── Tenant Communication Proof (SMS & Email Logs) ── ALWAYS SHOWN ── */}
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare size={14} className="text-indigo-700" /> Tenant Contact Proof &amp; Dispatch History
                </h4>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  selectedJob.communicationLogs && selectedJob.communicationLogs.length > 0
                    ? 'text-indigo-700 bg-indigo-100/90 border-indigo-200'
                    : 'text-slate-500 bg-slate-100 border-slate-200'
                }`}>
                  {selectedJob.communicationLogs && selectedJob.communicationLogs.length > 0
                    ? `${selectedJob.communicationLogs.length} Contact Proof${selectedJob.communicationLogs.length > 1 ? 's' : ''} Logged`
                    : 'No messages logged yet'}
                </span>
              </div>
              <p className="text-[10px] text-indigo-700/80 font-medium leading-relaxed">
                📋 Every SMS &amp; Email sent to this tenant is permanently recorded here. Take a screenshot of this section to send proof to the agency.
              </p>

              {selectedJob.communicationLogs && selectedJob.communicationLogs.length > 0 ? (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {selectedJob.communicationLogs.map((cLog, idx) => (
                    <div key={`cLog-${cLog.id || idx}`} className="p-2.5 rounded-xl bg-white border border-indigo-100 text-xs text-slate-800 flex items-start gap-2 shadow-2xs">
                      <span className="text-sm shrink-0">
                        {cLog.channel === 'SMS' ? '📱' : '📧'}
                      </span>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between flex-wrap gap-1">
                          <span className="font-bold text-[11px] text-slate-900">
                            {cLog.channel === 'SMS' ? '📱 SMS' : '📧 Email'} → {cLog.recipient || 'Tenant'}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">
                            {cLog.sentAt ? new Date(cLog.sentAt).toLocaleString('en-GB', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit', second:'2-digit' }) : ''}
                          </span>
                        </div>
                        {cLog.title && (
                          <p className="text-[10px] font-semibold text-indigo-800">
                            {cLog.title}
                          </p>
                        )}
                        {(cLog.message || cLog.message_body) && (
                          <p className="text-[11px] text-slate-700 bg-slate-50/80 p-2 rounded-lg border border-slate-100 font-sans leading-relaxed whitespace-pre-wrap">
                            {cLog.message || cLog.message_body}
                          </p>
                        )}
                        <div className="flex items-center gap-2 text-[10px] flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full font-bold uppercase tracking-wide text-[9px] ${
                            cLog.status === 'SENT' || cLog.status === 'DELIVERED'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : cLog.status === 'FAILED'
                              ? 'bg-red-100 text-red-800 border border-red-300'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}>
                            {cLog.status === 'SENT' || cLog.status === 'DELIVERED' ? '✓' : cLog.status === 'FAILED' ? '✗' : '⏳'} {cLog.status || 'SENT'}
                          </span>
                          {cLog.provider && (
                            <span className="text-slate-400 text-[9px] font-medium">via {cLog.provider}</span>
                          )}
                          {(cLog.provider_message_id || cLog.id) && (
                            <span className="text-slate-400 text-[9px]">Proof ID: #{cLog.provider_message_id || cLog.id}</span>
                          )}
                          {cLog.error && (
                            <span className="text-red-500 text-[9px]">⚠️ {cLog.error}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-white/70 border border-dashed border-indigo-200 text-center space-y-1">
                  <p className="text-[11px] text-slate-500 font-medium">No messages have been dispatched for this job yet.</p>
                  <p className="text-[10px] text-slate-400">SMS/Email records will appear here automatically once sent via the system.</p>
                </div>
              )}
            </div>

            {/* Bottom Modal Actions */}
            <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-[11px] text-slate-500 font-medium">
                Tip: Card advances through 5 stages automatically as Tenant &amp; Manager interact.
              </div>
              <div className="flex items-center gap-2">
                {(selectedJob.section === 'Jobs' || selectedJob.section === 'Completed Jobs' || selectedJob.section === 'Invoiced' || selectedJob.assignedStaffId || (selectedJob.assignedStaffIds && selectedJob.assignedStaffIds.length > 0)) && (
                  (() => {
                    const hasPhotos = (selectedJob.completionPhotos && selectedJob.completionPhotos.length > 0);
                    const hasReport = !!selectedJob.completionReport;
                    if (hasPhotos && hasReport) {
                      return (
                        <div className="px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-900 bg-emerald-50 border border-emerald-300 flex items-center gap-1.5 shadow-2xs">
                          <CheckCircle2 size={13} className="text-emerald-600" />
                          <span>Photos &amp; Report Uploaded</span>
                        </div>
                      );
                    }
                    const buttonLabel = (!hasPhotos && hasReport)
                      ? '🔔 Remind Contractor (Photos Missing)'
                      : (hasPhotos && !hasReport)
                        ? '🔔 Remind Contractor (Report Missing)'
                        : '🔔 Remind Contractor for Photos & Report';
                    return (
                      <button
                        type="button"
                        disabled={remindingContractor}
                        onClick={() => handleRemindContractor(selectedJob.id)}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-300 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50 shadow-2xs"
                        title="Send instant SMS reminder to contractor & enable daily reminders until photos/report uploaded"
                      >
                        <Bell size={13} className={remindingContractor ? 'animate-bounce' : ''} />
                        <span>{remindingContractor ? 'Sending...' : buttonLabel}</span>
                      </button>
                    );
                  })()
                )}

                <button
                  type="button"
                  onClick={() => setSelectedJob(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

          </div>
        )}
      </FormModal>

      {/* ── Create New Resident Modal ───────────────────────────────────── */}
      <FormModal
        isOpen={createResidentOpen}
        onClose={() => setCreateResidentOpen(false)}
        title="Add New Resident"
        onSubmit={handleCreateResident}
        submitLabel={savingResident ? "Saving..." : "Save Resident"}
      >
        <div className="space-y-4">
          <FormField
            label="Full Name *"
            name="name"
            value={residentForm.name}
            onChange={e => setResidentForm({ ...residentForm, name: e.target.value })}
            placeholder="e.g. Robert Fox"
          />
          <MultiPhoneEditor
            label="Phone Number(s) *"
            phones={residentForm.additionalPhones}
            onChange={(newPhones) => setResidentForm({
              ...residentForm,
              additionalPhones: newPhones,
              phone: newPhones[0]?.phone || '',
            })}
            placeholder="e.g. +44 7700 900123"
          />
          <FormField
            label="Email Address (Optional)"
            name="email"
            value={residentForm.email}
            onChange={e => setResidentForm({ ...residentForm, email: e.target.value })}
            placeholder="e.g. robert.fox@example.com"
          />
          <FormField
            label="Full Property Address *"
            name="address"
            value={residentForm.address}
            onChange={e => setResidentForm({ ...residentForm, address: e.target.value })}
            placeholder="e.g. Apt 3110 Fabrick Square, B12 0AF"
          />
        </div>
      </FormModal>

      <AnimatePresence>
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </AnimatePresence>

      {/* Standalone 1-Page Printable Invoice Target */}
      <PrintableInvoice job={selectedJob} />
    </div>
  );
}
