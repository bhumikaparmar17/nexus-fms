import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon, User, MapPin, Search, Clock, Wrench, ArrowRight, Pencil, CheckCircle2, Phone, Mail, AlertTriangle } from 'lucide-react';
import { jobService } from '../../services/jobService';
import { calendarService } from '../../services/calendarService';
import { staffService } from '../../services/staffService';
import FormModal from '../../components/modals/FormModal';
import { FormField, SelectField } from '../../components/forms/FormFields';
import Toast from '../../components/common/Toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Pagination from '../../components/common/Pagination';

const TIME_SLOTS = [
  { value: '08:00 - 09:30', label: '08:00 - 09:30 AM' },
  { value: '09:30 - 11:00', label: '09:30 - 11:00 AM' },
  { value: '11:00 - 12:30', label: '11:00 - 12:30 PM' },
  { value: '13:00 - 14:30', label: '01:00 - 02:30 PM' },
  { value: '14:30 - 16:00', label: '02:30 - 04:00 PM' },
  { value: '16:00 - 17:30', label: '04:00 - 05:30 PM' },
];

// Helper to normalize any date into YYYY-MM-DD for <input type="date" />
const getISODate = (val) => {
  if (!val) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  const d = new Date(val);
  if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
  const match = String(val).match(/(\d{4})-(\d{2})-(\d{2})/);
  return match ? match[0] : '';
};

// Helper to sanitize staff ID (remove prefixes like stf- or usr-)
const cleanStaffId = (id) => (id !== null && id !== undefined && id !== '') ? String(id).replace(/^(stf-|usr-)/, '') : '';

export default function OfficeBookingsPage() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedJob, setSelectedJob] = useState(null);
  
  // Reschedule Modal State
  const [rescheduleJob, setRescheduleJob] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({
    date: '',
    timeSlot: '08:00 - 09:30',
    staffId: '',
  });
  const [savingReschedule, setSavingReschedule] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [jobsRes, staffRes, calRes] = await Promise.all([
        jobService.getJobs(),
        staffService.getStaff().catch(() => ({ data: [] })),
        calendarService.getCalendar().catch(() => ({})),
      ]);
      const allJobs = Array.isArray(jobsRes) ? jobsRes : jobsRes?.data || [];
      const directStaff = Array.isArray(staffRes) ? staffRes : staffRes?.data || [];
      const calStaff = calRes?.staff || (calRes?.data && calRes?.data?.staff) || [];
      const combinedStaff = directStaff.length > 0 ? directStaff : calStaff;
      
      // Only show jobs relevant to scheduling (exclude Quotes, Completed Quotes, Completed Jobs)
      const bookingJobs = allJobs.filter(j => 
        j.section === 'Jobs Waiting Booking' || j.section === 'Jobs'
      );
      setJobs(bookingJobs);
      setStaffList(combinedStaff);
    } catch (err) {
      showToast('⚠ Could not load bookings.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadData();
      setLoading(false);
    };
    init();
  }, [loadData]);

  const openRescheduleModal = (job, e) => {
    e?.stopPropagation();
    setRescheduleJob(job);
    const assignedId = cleanStaffId(job.assignedStaffId || (job.assignedStaffIds && job.assignedStaffIds[0]));
    setRescheduleForm({
      date: getISODate(job.scheduledDate) || new Date().toISOString().split('T')[0],
      timeSlot: job.scheduledTimeSlot || '08:00 - 09:30',
      staffId: assignedId,
    });
  };

  const getSlotOptions = (currentSlot) => {
    const defaultSlots = [...TIME_SLOTS];
    if (!currentSlot) return defaultSlots;
    const exists = defaultSlots.some(
      s => s.value === currentSlot || s.label === currentSlot || s.value.startsWith(currentSlot)
    );
    if (!exists) {
      return [{ value: currentSlot, label: `📅 ${currentSlot} (Booked Slot)` }, ...defaultSlots];
    }
    return defaultSlots;
  };

  const getStaffOptions = (job) => {
    const currentAssignedId = cleanStaffId(job?.assignedStaffId || (job?.assignedStaffIds && job?.assignedStaffIds[0]));
    const baseOptions = staffList.map(s => {
      const sId = cleanStaffId(s.profileId || s.id);
      return {
        value: sId,
        label: `👤 ${s.name} (${s.role || s.roleTitle || 'Technician'})`,
      };
    });

    if (currentAssignedId && !baseOptions.some(opt => opt.value === currentAssignedId)) {
      baseOptions.unshift({
        value: currentAssignedId,
        label: `👤 ${job?.assignedStaffName || 'Assigned Technician'} (Current)`,
      });
    }

    return [
      { value: '', label: '-- Keep / Unassign --' },
      ...baseOptions,
    ];
  };

  const handleSaveReschedule = async (e) => {
    e?.preventDefault();
    if (!rescheduleForm.date) {
      showToast('Please select a date.', 'error');
      return;
    }

    setSavingReschedule(true);
    try {
      const updatePayload = {
        scheduled_date: rescheduleForm.date,
        scheduled_time_slot: rescheduleForm.timeSlot,
        assignedStaffId: rescheduleForm.staffId ? Number(rescheduleForm.staffId) : null,
        assignedStaffIds: rescheduleForm.staffId ? [Number(rescheduleForm.staffId)] : [],
      };

      await jobService.updateJobStatus(rescheduleJob.id, updatePayload);
      await loadData();
      
      setRescheduleJob(null);
      if (selectedJob && selectedJob.id === rescheduleJob.id) {
        setSelectedJob(null);
      }
      showToast('✓ Appointment moved and rescheduled successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to reschedule appointment.', 'error');
    } finally {
      setSavingReschedule(false);
    }
  };

  const [sortOrder, setSortOrder] = useState('booking-oldest');

  useEffect(() => {
    setCurrentPage(1);
  }, [search, sortOrder]);

  const filteredJobs = jobs.filter(j =>
    (j.title || '').toLowerCase().includes(search.toLowerCase()) ||
    (j.tenantName || '').toLowerCase().includes(search.toLowerCase()) ||
    (j.jobNumber || '').toLowerCase().includes(search.toLowerCase()) ||
    (j.address || '').toLowerCase().includes(search.toLowerCase())
  );

  const sortedJobs = [...filteredJobs].sort((a, b) => {
    if (sortOrder === 'booking-oldest' || sortOrder === 'booking-newest') {
      const getBookingMs = (job) => {
        const d = getISODate(job.scheduledDate);
        if (!d) return null;
        const slotStart = (job.scheduledTimeSlot || '00:00').split('-')[0].trim();
        const dt = new Date(`${d}T${slotStart.length === 5 ? slotStart : '00:00'}:00`);
        return Number.isNaN(dt.getTime()) ? new Date(d).getTime() : dt.getTime();
      };
      const tA = getBookingMs(a);
      const tB = getBookingMs(b);
      if (tA === null && tB === null) return Number(a.id || 0) - Number(b.id || 0);
      if (tA === null) return 1;
      if (tB === null) return -1;
      const diff = tA !== tB ? tA - tB : Number(a.id || 0) - Number(b.id || 0);
      return sortOrder === 'booking-oldest' ? diff : -diff;
    }
    const cA = (a.createdAtRaw || a.createdAt) ? new Date(a.createdAtRaw || a.createdAt).getTime() : 0;
    const cB = (b.createdAtRaw || b.createdAt) ? new Date(b.createdAtRaw || b.createdAt).getTime() : 0;
    const diff = cA !== cB ? cA - cB : Number(a.id || 0) - Number(b.id || 0);
    return sortOrder === 'uploaded-oldest' ? diff : -diff;
  });

  const paginatedJobs = sortedJobs.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="space-y-4 max-w-7xl mx-auto text-slate-800">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#00204a] tracking-tight flex items-center gap-2.5">
            <CalendarIcon size={24} className="text-blue-500 flex-shrink-0" />
            <span>Operational Bookings</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">
            View active bookings, pending requests, and manually move/reschedule appointments
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by ID, tenant, title..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white"
            />
          </div>

          <select
            value={sortOrder}
            onChange={e => setSortOrder(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#00204a] cursor-pointer flex-shrink-0"
            title="Sort bookings"
          >
            <option value="booking-oldest">Booking Date: Oldest → Newest</option>
            <option value="booking-newest">Booking Date: Newest → Oldest</option>
            <option value="uploaded-oldest">Uploaded Date: Oldest → Newest</option>
            <option value="uploaded-newest">Uploaded Date: Newest → Oldest</option>
          </select>

          <button
            type="button"
            onClick={() => navigate('/office/calendar')}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] shadow-sm transition-all cursor-pointer flex items-center gap-1.5 flex-shrink-0"
          >
            <CalendarIcon size={14} />
            <span>Dispatch Calendar</span>
          </button>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner message="Loading operational bookings & schedules..." />
        ) : filteredJobs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <CalendarIcon size={48} className="mx-auto mb-3 opacity-50 text-slate-300" />
            <p className="font-semibold text-slate-600">No active bookings found.</p>
            <p className="text-xs text-slate-400 mt-1">Jobs in Waiting Booking or Jobs stage will appear here.</p>
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                  <th className="p-4">Job ID & Title</th>
                  <th className="p-4">Resident / Property</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Scheduled Date</th>
                  <th className="p-4">Technician</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {paginatedJobs.map(job => (
                  <tr 
                    key={job.id} 
                    onClick={() => setSelectedJob(job)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="p-4">
                      <div className="font-bold text-[#00204a]">{job.jobNumber}</div>
                      <div className="text-xs text-slate-500 font-medium truncate max-w-[200px]">{job.title}</div>
                    </td>
                    <td className="p-4 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <User size={12} className="text-slate-400" /> {job.tenantName || 'Resident'}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin size={12} className="text-slate-400" /> <span className="truncate max-w-[200px]">{job.address || '—'}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                        job.section === 'Jobs' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {job.section === 'Jobs' ? <Wrench size={12}/> : <Clock size={12}/>}
                        {job.section === 'Jobs' ? 'Booked' : 'Waiting Booking'}
                      </span>
                    </td>
                    <td className="p-4">
                      {job.scheduledDate ? (
                        <div className="text-xs font-bold text-slate-700">
                          📅 {job.scheduledDate} <br/>
                          <span className="text-slate-500 font-medium">{job.scheduledTimeSlot || 'Time TBD'} ({job.durationHours}h)</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Unscheduled</span>
                      )}
                    </td>
                    <td className="p-4 text-xs font-bold text-slate-700">
                      👤 {job.assignedStaffName || 'Unassigned'}
                    </td>
                    <td className="p-4 text-right" onClick={e => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={(e) => openRescheduleModal(job, e)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-all cursor-pointer flex items-center gap-1 ml-auto"
                        title="Move / Reschedule Appointment"
                      >
                        <Pencil size={12} />
                        <span>Move / Reschedule</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <Pagination
              currentPage={currentPage}
              totalItems={filteredJobs.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </div>
          </>
        )}
      </div>

      {/* ── Booking Details Modal ───────────────────────────────────────── */}
      <FormModal
        isOpen={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        title={selectedJob?.jobNumber || 'Booking Details'}
      >
        {selectedJob && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <h3 className="font-black text-sm text-slate-800">{selectedJob.title}</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-500 font-semibold mb-1">Resident</p>
                  <p className="font-bold text-slate-700 flex items-center gap-1">
                    <User size={13} className="text-slate-400" /> {selectedJob.tenantName || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 font-semibold mb-1">Contact Phone</p>
                  <p className="font-bold text-slate-700 flex items-center gap-1">
                    <Phone size={13} className="text-slate-400" /> {selectedJob.contactPhone || '—'}
                  </p>
                </div>
                {selectedJob.contactEmail && (
                  <div className="col-span-2">
                    <p className="text-slate-500 font-semibold mb-1">Contact Email</p>
                    <p className="font-bold text-slate-700 flex items-center gap-1">
                      <Mail size={13} className="text-slate-400" /> {selectedJob.contactEmail}
                    </p>
                  </div>
                )}
                <div className="col-span-2">
                  <p className="text-slate-500 font-semibold mb-1">Property Address</p>
                  <p className="font-bold text-slate-700 flex items-center gap-1">
                    <MapPin size={13} className="text-slate-400" /> {selectedJob.address || '—'}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-100 space-y-3">
              <h3 className="font-black text-sm text-blue-900 flex items-center gap-1.5">
                <CalendarIcon size={16} /> Schedule Information
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-blue-700/70 font-semibold mb-1">Status</p>
                  <p className="font-bold text-blue-900">{selectedJob.section}</p>
                </div>
                <div>
                  <p className="text-blue-700/70 font-semibold mb-1">Duration</p>
                  <p className="font-bold text-blue-900">{selectedJob.durationHours} hours</p>
                </div>
                <div>
                  <p className="text-blue-700/70 font-semibold mb-1">Assigned Technician</p>
                  <p className="font-bold text-blue-900">👤 {selectedJob.assignedStaffName || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-blue-700/70 font-semibold mb-1">Scheduled Date & Time</p>
                  <p className="font-bold text-blue-900">
                    {selectedJob.scheduledDate ? `📅 ${selectedJob.scheduledDate} (${selectedJob.scheduledTimeSlot || 'TBD'})` : 'Unscheduled'}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const target = selectedJob;
                  setSelectedJob(null);
                  openRescheduleModal(target);
                }}
                className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Pencil size={13} />
                <span>Move / Reschedule Appointment</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedJob(null);
                  navigate('/office/calendar');
                }}
                className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Open Dispatch Calendar</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        )}
      </FormModal>

      {/* ── Move / Reschedule Appointment Modal ─────────────────────────── */}
      <FormModal
        isOpen={!!rescheduleJob}
        onClose={() => setRescheduleJob(null)}
        title={`Reschedule Appointment: ${rescheduleJob?.jobNumber || ''}`}
        onSubmit={handleSaveReschedule}
        submitLabel={savingReschedule ? "Saving..." : "Save & Move Appointment"}
      >
        {rescheduleJob && (
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
              <p className="font-bold text-slate-800">{rescheduleJob.title}</p>
              <p className="text-slate-500 font-medium">Resident: {rescheduleJob.tenantName} • {rescheduleJob.address}</p>
            </div>

            <FormField
              label="New Appointment Date *"
              name="date"
              type="date"
              value={rescheduleForm.date}
              onChange={e => setRescheduleForm({ ...rescheduleForm, date: e.target.value })}
              required
            />

            <SelectField
              label="New Appointment Time Slot *"
              name="timeSlot"
              value={rescheduleForm.timeSlot}
              onChange={e => setRescheduleForm({ ...rescheduleForm, timeSlot: e.target.value })}
              options={getSlotOptions(rescheduleJob?.scheduledTimeSlot)}
            />

            <SelectField
              label="Assign Technician"
              name="staffId"
              value={String(rescheduleForm.staffId || '')}
              onChange={e => setRescheduleForm({ ...rescheduleForm, staffId: e.target.value })}
              options={getStaffOptions(rescheduleJob)}
            />
          </div>
        )}
      </FormModal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
