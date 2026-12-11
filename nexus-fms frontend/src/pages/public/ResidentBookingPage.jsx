import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar as CalendarIcon, Clock, MapPin, User, CheckCircle2,
  AlertCircle, RefreshCw, XCircle, ChevronRight, ShieldCheck, Loader2, Mail
} from 'lucide-react';
import { publicPortalService } from '../../services/publicPortalService';

const getLondonTodayStr = () => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/London',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().split('T')[0];
  }
};

export default function ResidentBookingPage() {
  const { secureToken } = useParams();

  const [validation, setValidation] = useState(null);
  const [request, setRequest] = useState(null);

  // Booking Flow State
  const [selectedDate, setSelectedDate] = useState(() => getLondonTodayStr());
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);

  // UI Modes: 'VIEW', 'RESCHEDULE', 'CANCEL'
  const [mode, setMode] = useState('VIEW');
  const [cancelReason, setCancelReason] = useState('');
  const [actionSuccess, setActionSuccess] = useState(null);

  const loadRequestData = useCallback(async () => {
    try {
      const res = await publicPortalService.getPublicRequestInfo(secureToken);
      if (res.data) {
        setValidation({ valid: true });
        setRequest(res.data);
        if (res.data.earliestDate) {
          const today = getLondonTodayStr();
          if (res.data.earliestDate > today) {
            setSelectedDate(res.data.earliestDate);
          }
        }
      } else {
        setValidation({ valid: false, state: 'INVALID_TOKEN', message: 'Invalid or expired booking link.' });
      }
    } catch (err) {
      setValidation({
        valid: false,
        state: err.data?.state || (err.status === 410 ? 'EXPIRED_TOKEN' : 'INVALID_TOKEN'),
        message: err.message || 'Invalid or expired secure token link.',
      });
    }
  }, [secureToken]);

  // Load and Validate Token
  useEffect(() => {
    loadRequestData();
  }, [loadRequestData]);

  // Re-calculate duration-based slots whenever selectedDate or request changes
  const [availabilityMessage, setAvailabilityMessage] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [aiJobCategory, setAiJobCategory] = useState('');

  useEffect(() => {
    const fetchSlots = async () => {
      if (secureToken && selectedDate) {
        setBookingError('');
        try {
          const slotsRes = await publicPortalService.getPublicAvailableSlots(secureToken, selectedDate);
          const rawSlots = slotsRes?.availability?.availableSlots || slotsRes?.availableSlots || [];
          const availMsg = slotsRes?.availability?.message || slotsRes?.message || '';
          setAvailabilityMessage(availMsg);

          // Deduplicate slots by timeSlot so tenant sees clean unique time slots without duplicate staff entries
          const uniqueSlotsMap = new Map();
          for (const s of rawSlots) {
            const timeSlotKey = s.timeSlot || s.label || s.startTime;
            if (!timeSlotKey) continue;

            if (!uniqueSlotsMap.has(timeSlotKey)) {
              uniqueSlotsMap.set(timeSlotKey, {
                ...s,
                timeSlot: timeSlotKey,
                label: s.label || timeSlotKey,
                assignedStaffId: s.assignedStaffId || null,
              });
            } else if (s.assignedStaffId && !uniqueSlotsMap.get(timeSlotKey).assignedStaffId) {
              uniqueSlotsMap.set(timeSlotKey, {
                ...s,
                timeSlot: timeSlotKey,
                label: s.label || timeSlotKey,
                assignedStaffId: s.assignedStaffId,
              });
            }
          }

          setAvailableSlots(Array.from(uniqueSlotsMap.values()));
          setSelectedSlot(null);
        } catch (err) {
          setAvailableSlots([]);
          setAvailabilityMessage(err.message || 'Unable to load available slots for this date. Please select another date.');
        }
      }
    };
    fetchSlots();
  }, [secureToken, selectedDate]);

  // Handle Confirm Booking
  const handleConfirmBooking = async () => {
    if (!selectedSlot) return;
    setBookingError('');

    try {
      const timeSlotStr = typeof selectedSlot === 'string' ? selectedSlot : (selectedSlot.timeSlot || selectedSlot.startTime);
      const staffIdVal = typeof selectedSlot === 'object' ? selectedSlot.assignedStaffId : null;

      await publicPortalService.confirmPublicBooking(secureToken, {
        selectedDate,
        selectedTimeSlot: timeSlotStr,
        assignedStaffId: staffIdVal,
      });

      setActionSuccess('Booking confirmed successfully!');
      await loadRequestData();
      setMode('VIEW');
    } catch (err) {
      setBookingError(err.message || 'This slot is no longer available. Please select another slot.');
    }
  };

  // Handle Reschedule Submit
  const handleConfirmReschedule = async () => {
    if (!selectedSlot) return;

    try {
      const timeSlotStr = typeof selectedSlot === 'string' ? selectedSlot : (selectedSlot.timeSlot || selectedSlot.startTime);
      const staffIdVal = typeof selectedSlot === 'object' ? selectedSlot.assignedStaffId : null;

      await publicPortalService.confirmPublicBooking(secureToken, {
        selectedDate,
        selectedTimeSlot: timeSlotStr,
        assignedStaffId: staffIdVal,
        isReschedule: true,
      });

      setActionSuccess('Appointment rescheduled successfully!');
      await loadRequestData();
      setMode('VIEW');
    } catch (err) {
      alert(err.message || 'Slot unavailable.');
    }
  };

  // Handle Cancel Submit
  const handleConfirmCancel = async () => {
    setBookingError('');
    try {
      await publicPortalService.cancelPublicBooking(secureToken, cancelReason);
      setActionSuccess('Appointment cancelled and slot released. You may select a new date/time below.');
      setCancelReason('');
      await loadRequestData();
      setMode('VIEW');
    } catch (err) {
      alert(err.message || 'Could not cancel appointment. Please try again.');
    }
  };


  if (!validation) {
    return (
      <div className="min-h-screen bg-[#080c14] flex items-center justify-center p-4">
        <p className="text-sm text-slate-400 font-medium">Validating booking link...</p>
      </div>
    );
  }

  // Handle Token States: Invalid, Expired, Revoked
  if (!validation.valid && validation.state === 'EXPIRED_TOKEN') {
    return <PublicErrorCard title="Booking Link Expired" message={validation.message || 'This booking link has expired. Please contact your property manager to receive a new link.'} />;
  }

  if (!validation.valid && validation.state === 'REVOKED_TOKEN') {
    return <PublicErrorCard title="Link Deactivated" message={validation.message || 'This maintenance booking link has been deactivated.'} />;
  }

  const req = request || validation.request;
  if (!validation.valid || !req) {
    return <PublicErrorCard title="Invalid Booking Link" message={validation.message || 'This booking link does not exist or is invalid. Please contact your property manager for a new link.'} />;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 select-none flex flex-col justify-between">
      {/* Mobile-First Header */}
      <header className="bg-[#00204a] border-b border-[#001738] sticky top-0 z-30 px-4 py-3.5 shadow-md">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-[#00204a] font-black text-xs shadow-xs">
              NEX
            </div>
            <div>
              <p className="text-white font-black text-sm leading-tight">Nexus FMS</p>
              <p className="text-sky-200/70 text-[10px] font-medium">Facility Management System • nexusfms.com</p>
            </div>
          </div>
          <span className="flex items-center gap-1 text-[11px] font-bold text-sky-200 bg-white/10 px-2.5 py-1 rounded-full border border-white/20">
            <ShieldCheck size={12} /> Secure Token
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-md w-full mx-auto p-4 flex-1 my-auto">
        <AnimatePresence mode="wait">
          {actionSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center justify-between shadow-xs"
            >
              <span>{actionSuccess}</span>
              <button onClick={() => setActionSuccess(null)} className="text-emerald-700 hover:text-slate-900 font-bold">✕</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Card Container */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xl space-y-5">
          {/* Job Overview Header */}
          <div className="space-y-3 pb-4 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Maintenance Job Details</span>
              <span className="text-xs font-black text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                ⏱ {req.durationHours} Hours Duration
              </span>
            </div>

            <h1 className="text-lg font-black text-[#00204a] leading-snug">{req.description}</h1>

            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <User size={14} className="text-slate-400 flex-shrink-0" />
                <span className="font-semibold text-slate-900">{req.tenantName}</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin size={14} className="text-slate-400 flex-shrink-0 mt-0.5" />
                <span className="text-slate-600 leading-tight">{req.address}</span>
              </div>
            </div>
          </div>

          {/* STATE A: BOOKED -> Show Summary & Options ONLY if active date is booked and stage is not waiting for booking */}
          {req.status !== 'WAITING_FOR_BOOKING' && (req.status === 'BOOKED' || req.status === 'RESCHEDULED') && req.bookingDetails?.date && mode === 'VIEW' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 size={16} /> Appointment Confirmed
                  </span>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {req.status}
                  </span>
                </div>

                <div className="space-y-2 text-xs border-t border-emerald-200 pt-3 font-medium">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Date:</span>
                    <span className="text-slate-900 font-bold">{req.bookingDetails?.date || req.selectedDate || req.scheduledDate || 'Confirmed'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Time Slot:</span>
                    <span className="text-slate-900 font-bold">{req.bookingDetails?.timeSlot || req.selectedTimeSlot || req.scheduledTimeSlot || 'Scheduled Slot'} ({req.durationHours}h)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Service:</span>
                    <span className="text-[#00204a] font-bold">Nexus Maintenance Service</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => setMode('RESCHEDULE')}
                  className="py-3 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw size={14} /> Reschedule
                </button>
                <button
                  onClick={() => setMode('CANCEL')}
                  className="py-3 px-3 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <XCircle size={14} /> Cancel Job
                </button>
              </div>
            </div>
          )}

          {/* STATE B: CANCELLED */}
          {req.status === 'CANCELLED' && mode === 'VIEW' && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-center space-y-2">
              <XCircle size={32} className="mx-auto text-red-600" />
              <h2 className="text-base font-black text-red-900">Booking Cancelled</h2>
              <p className="text-xs text-slate-600 font-medium">
                This maintenance job has been cancelled. Contact your property manager to request a new link.
              </p>
            </div>
          )}

          {/* STATE C: WAITING_FOR_BOOKING OR RESCHEDULE MODE -> Render Slot Selector */}
          {(req.status === 'WAITING_FOR_BOOKING' || !req.bookingDetails?.date || mode === 'RESCHEDULE') && (
            <div className="space-y-4">
              {/* Friendly notice if previous booking was rescheduled */}
              {(req.previousAppointmentDate || req.cancellationReason) && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 font-medium space-y-1">
                  <div className="flex items-center gap-1.5 font-extrabold text-amber-900">
                    <span className="text-sm">⚠️</span> Rescheduled Appointment
                  </div>
                  <p className="text-[11px] text-amber-900 leading-relaxed">
                    Your previous appointment {req.previousAppointmentDate ? <span>on <strong>{req.previousAppointmentDate}</strong> {req.previousAppointmentTime ? `(${req.previousAppointmentTime})` : ''}</span> : ''} was removed{req.cancellationReason ? ` (${req.cancellationReason})` : ''}. Please select a convenient new date and time slot below.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-[#00204a] uppercase tracking-wider">
                  {mode === 'RESCHEDULE' || req.previousAppointmentDate ? 'Select New Date & Slot' : 'Select Booking Date & Time'}
                </h3>
                {mode === 'RESCHEDULE' && req.bookingDetails?.date && (
                  <button onClick={() => setMode('VIEW')} className="text-xs text-slate-500 hover:text-slate-800 underline font-bold">
                    Back to Summary
                  </button>
                )}
              </div>

              {/* Date Input */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  min={req.earliestDate || getLondonTodayStr()}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#00204a] focus:bg-white"
                />
              </div>

              {/* Available Duration-Based Slots */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] font-bold text-slate-700">
                    Available Slots ({availableSlots.length} available)
                  </label>
                  <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                    ⏱ {req.durationHours || 2}h Duration
                  </span>
                </div>

                {availableSlots.length === 0 ? (
                  <div className="p-4 text-center rounded-2xl bg-amber-50/90 border border-dashed border-amber-300 text-xs text-amber-950 font-medium space-y-1.5">
                    <AlertCircle size={22} className="mx-auto text-amber-600 mb-1" />
                    <p className="font-bold text-amber-950 text-xs">
                      {availabilityMessage || 'No Available Slots On This Date'}
                    </p>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Maintenance staff is not scheduled or is unavailable on this date. Please select another date from the picker above.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {availableSlots.map((slot, i) => {
                      const isEcoSlot = i === 0;
                      const isSelected = selectedSlot === slot || (selectedSlot && (
                        slot.slotId && selectedSlot.slotId 
                          ? selectedSlot.slotId === slot.slotId 
                          : (selectedSlot.timeSlot === slot.timeSlot)
                      ));
                      const label = slot.label || slot.timeSlot;
                      
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                            isSelected
                              ? 'bg-[#00204a] text-white border-[#00204a] shadow-lg ring-2 ring-[#00204a]/30'
                              : isEcoSlot 
                                ? 'bg-indigo-50/70 border-indigo-200 text-slate-800 hover:bg-indigo-100/80 hover:border-indigo-300' 
                                : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100 hover:border-slate-300'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 mb-1.5">
                              <div className="flex items-center gap-1.5">
                                <Clock size={13} className={isSelected ? 'text-sky-300' : 'text-slate-500'} />
                                <span className={`text-xs font-black tracking-tight ${isSelected ? 'text-white' : 'text-slate-900'}`}>{label}</span>
                              </div>
                              {isEcoSlot && (
                                <span className={`px-1.5 py-0.5 text-[8px] font-black tracking-wider rounded-md uppercase ${isSelected ? 'bg-sky-400/20 text-sky-200' : 'bg-indigo-100 text-indigo-700 border border-indigo-200'}`}>
                                  ✨ Recommended
                                </span>
                              )}
                            </div>

                            <p className={`text-[10px] font-medium ${isSelected ? 'text-sky-200/80' : 'text-slate-500'}`}>
                              {req.durationHours ? `${req.durationHours} Hours Appointment` : 'Confirmed Slot'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Submit Confirmation Button */}
              {bookingError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{bookingError}</span>
                </div>
              )}
              {mode === 'RESCHEDULE' ? (
                <button
                  disabled={!selectedSlot}
                  onClick={handleConfirmReschedule}
                  className={`w-full py-3.5 rounded-xl text-xs font-extrabold text-white transition-all cursor-pointer ${
                    selectedSlot
                      ? 'bg-[#00204a] hover:bg-[#001738] shadow-md'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Confirm Reschedule
                </button>
              ) : (
                <button
                  disabled={!selectedSlot}
                  onClick={handleConfirmBooking}
                  className={`w-full py-3.5 rounded-xl text-xs font-extrabold text-white transition-all cursor-pointer ${
                    selectedSlot
                      ? 'bg-[#00204a] hover:bg-[#001738] shadow-md'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Confirm Booking Appointment
                </button>
              )}
            </div>
          )}

          {/* STATE D: CANCEL FORM */}
          {mode === 'CANCEL' && (
            <div className="space-y-4">
              <h3 className="text-xs font-black text-red-900 uppercase tracking-wider">Cancel Maintenance Appointment</h3>
              <p className="text-xs text-slate-600 font-medium">
                Are you sure you want to cancel this appointment? Your slot will be released back to the calendar.
              </p>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Reason for cancellation (Optional)</label>
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Issue resolved / Not at home"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-red-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => setMode('VIEW')}
                  className="py-3 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition-colors"
                >
                  Keep Booking
                </button>
                <button
                  onClick={handleConfirmCancel}
                  className="py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition-colors shadow-xs"
                >
                  Confirm Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Footer */}
      <footer className="text-center text-[11px] text-slate-500 py-4 px-4 border-t border-slate-200">
        © 2026 Nexus FMS • Facility Management System • nexusfms.com
      </footer>
    </div>
  );
}

// Standalone Public Error Component
function PublicErrorCard({ title, message }) {
  return (
    <div className="min-h-screen bg-[#080c14] flex items-center justify-center p-4 select-none">
      <div className="max-w-sm w-full bg-[#0e1526] border border-red-500/30 rounded-3xl p-6 text-center space-y-4 shadow-2xl">
        <AlertCircle size={40} className="mx-auto text-red-400" />
        <h1 className="text-lg font-bold text-white">{title}</h1>
        <p className="text-xs text-slate-300 leading-relaxed">{message}</p>
        <div className="pt-2">
          <span className="text-[11px] text-slate-500 font-mono">Nexus FMS Security System</span>
        </div>
      </div>
    </div>
  );
}
