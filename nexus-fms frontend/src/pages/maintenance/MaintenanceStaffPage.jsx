import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { UserCheck, Clock, AlertCircle, Plus, Edit2, Trash2, Phone, Mail, Loader2, MapPin, ExternalLink, Utensils, Calendar } from 'lucide-react';
import { staffService } from '../../services/staffService';
import { useAuth } from '../../hooks/useAuth';
import FormModal from '../../components/modals/FormModal';
import { FormField, SelectField } from '../../components/forms/FormFields';
import Toast from '../../components/common/Toast';
import { staggerContainer, staggerItem } from '../../utils/motionVariants';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Pagination from '../../components/common/Pagination';
import { resolveMediaUrl } from '../../utils/mediaResolver';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const STAFF_ROLE_OPTIONS = [
  { value: 'Maintenance Technician', label: 'Maintenance Technician' },
  { value: 'Office Team', label: 'Office Team' },
  { value: 'Admin', label: 'Admin' },
];

function formatBlockDate(dStr) {
  if (!dStr) return '';
  const parts = String(dStr).split('T')[0].split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return dStr;
}

function getStaffLeaveInfo(staff) {
  let unavail = staff.unavailable;
  if (typeof unavail === 'string') {
    try { unavail = JSON.parse(unavail); } catch { unavail = []; }
  }
  if (!Array.isArray(unavail) || unavail.length === 0) return null;

  const validDates = [];
  const objBlocks = [];

  unavail.forEach(item => {
    if (typeof item === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item)) {
      validDates.push(item);
    } else if (typeof item === 'object' && item !== null) {
      objBlocks.push(item);
      if (item.date) validDates.push(item.date);
      if (item.endDate) validDates.push(item.endDate);
    }
  });

  validDates.sort();
  if (validDates.length === 0) return null;

  const todayStr = new Date().toISOString().split('T')[0];
  const maxDate = validDates[validDates.length - 1];

  if (maxDate >= todayStr) {
    const minDate = validDates[0];
    const fmt = (d) => {
      const parts = d.split('-');
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    };
    const dateRangeStr = minDate === maxDate ? fmt(maxDate) : `${fmt(minDate)} - ${fmt(maxDate)}`;
    const timedBlocks = unavail.filter(d => typeof d === 'object' && d?.startTime);
    const customReason = objBlocks.slice().reverse().find(b => b.reason && b.reason !== 'Scheduled Leave')?.reason;
    const primaryReason = customReason || objBlocks[objBlocks.length - 1]?.reason || 'Scheduled Leave';

    return {
      isOnLeave: true,
      minDate,
      maxDate,
      formattedMax: dateRangeStr,
      count: unavail.length,
      hasTimeBlocks: timedBlocks.length > 0,
      reason: primaryReason,
    };
  }
  return null;
}

function formatPhoneNumber(phone) {
  if (!phone) return '';
  let clean = String(phone).trim().replace(/[\s\-\(\)]/g, '');
  if (!clean) return '';
  if (clean.startsWith('+')) return clean;
  if (clean.startsWith('00')) return '+' + clean.substring(2);
  if (/^07\d{9}$/.test(clean)) return '+44' + clean.substring(1);
  if (/^44\d{10}$/.test(clean)) return '+' + clean;
  if (/^[6-9]\d{9}$/.test(clean)) return '+91' + clean;
  if (/^0[6-9]\d{9}$/.test(clean)) return '+91' + clean.substring(1);
  if (/^91[6-9]\d{9}$/.test(clean)) return '+' + clean;
  if (/^\d{10}$/.test(clean)) return '+91' + clean;
  return clean;
}

export default function MaintenanceStaffPage() {
  const { user } = useAuth();
  const isOfficeAdmin = user?.role === 'OFFICE_ADMIN' || user?.roleKey === 'office-admin';
  const isAdmin = isOfficeAdmin || user?.role === 'OFFICE_TEAM' || user?.roleKey === 'office-team';

  const [staffList, setStaffList] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);

  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  const handleAddressChange = async (val) => {
    setForm(prev => ({ ...prev, homeAddress: val }));
    if (!val || val.length < 3) {
      setAddressSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(val)}&format=json&limit=5&addressdetails=1`);
      const data = await res.json();
      setAddressSuggestions(data || []);
      setShowSuggestions(true);
    } catch (e) {
      console.warn('Nominatim error:', e);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(async (position) => {
      const { latitude, longitude } = position.coords;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
        const data = await res.json();
        if (data && data.display_name) {
          setForm(prev => ({
            ...prev,
            homeAddress: data.display_name,
            homePostcode: data.address?.postcode || prev.homePostcode || ''
          }));
        }
      } catch (err) {
        alert("Failed to reverse-geocode current location.");
      }
    }, (err) => {
      alert("Error getting location: " + err.message);
    });
  };

  useEffect(() => {
    const handleMessage = async (e) => {
      if (e.data && e.data.type === 'MAP_COORDINATES_SELECTED') {
        const { lat, lng } = e.data;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
          const data = await res.json();
          if (data && data.display_name) {
            setForm(prev => ({
              ...prev,
              homeAddress: data.display_name,
              homePostcode: data.address?.postcode || prev.homePostcode || ''
            }));
          }
        } catch (err) {
          console.warn('Reverse geocode error:', err);
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: '',
    phone: '',
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    startTime: '08:00',
    endTime: '17:00',
    breakStartTime: '12:00',
    breakEndTime: '13:00',
    leaveFrom: '',
    leaveTo: '',
    clearLeave: false,
    color: '#009bf2',
    homeAddress: '',
    homePostcode: '',
    blockedPeriods: [],
  });

  // State for adding a new blocked date/time period
  const [newBlockDate, setNewBlockDate] = useState('');
  const [newBlockEndDate, setNewBlockEndDate] = useState('');
  const [newBlockIsFullDay, setNewBlockIsFullDay] = useState(true);
  const [newBlockStartTime, setNewBlockStartTime] = useState('09:00');
  const [newBlockEndTime, setNewBlockEndTime] = useState('13:00');
  const [newBlockReason, setNewBlockReason] = useState('');

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await staffService.getStaff();
      const list = Array.isArray(res) ? res : res?.data || [];
      setStaffList(list);
    } catch (err) {
      setError(err.message || 'Failed to load staff profiles from server');
      setStaffList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const openAddModal = () => {
    setEditingStaff(null);
    setForm({
      name: '',
      email: '',
      password: '',
      role: 'Maintenance Technician',
      phone: '',
      workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: '08:00',
      endTime: '17:00',
      breakStartTime: '12:00',
      breakEndTime: '13:00',
      leaveFrom: '',
      leaveTo: '',
      clearLeave: false,
      color: '#009bf2',
      homeAddress: '',
      homePostcode: '',
      blockedPeriods: [],
    });
    setNewBlockDate('');
    setNewBlockEndDate('');
    setNewBlockReason('');
    setModalOpen(true);
  };

  const openEditModal = (staff) => {
    setEditingStaff(staff);
    let currentRole = staff.role || 'Maintenance Technician';
    const lower = currentRole.toLowerCase();
    if (lower.includes('admin')) {
      currentRole = 'Admin';
    } else if (lower.includes('office')) {
      currentRole = 'Office Team';
    } else {
      currentRole = 'Maintenance Technician';
    }

    let unavail = staff.unavailable;
    if (typeof unavail === 'string') {
      try { unavail = JSON.parse(unavail); } catch { unavail = []; }
    }
    const parsedBlocks = [];
    if (Array.isArray(unavail) && unavail.length > 0) {
      const objBlocks = unavail.filter(d => typeof d === 'object' && d !== null);
      const stringDates = unavail.filter(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();

      // 1. Add all structured object blocks (preserves custom reason and date range!)
      objBlocks.forEach((b, idx) => {
        parsedBlocks.push({
          id: `block-${idx}-${Date.now()}`,
          date: b.date,
          endDate: b.endDate || b.date,
          isFullDay: Boolean(b.isFullDay || !b.startTime),
          startTime: b.startTime || '',
          endTime: b.endTime || '',
          reason: b.reason || (b.startTime ? 'Blocked Hours' : 'Full Day Block'),
        });
      });

      // 2. For legacy string dates that aren't already covered by an object block:
      const coveredDates = new Set();
      parsedBlocks.forEach(b => {
        if (b.isFullDay && b.date) {
          try {
            let c = new Date(b.date + 'T00:00:00');
            const e = new Date((b.endDate || b.date) + 'T00:00:00');
            while (c <= e) {
              coveredDates.add(c.toISOString().split('T')[0]);
              c.setDate(c.getDate() + 1);
            }
          } catch {
            coveredDates.add(b.date);
          }
        }
      });

      const uncoveredStrings = stringDates.filter(d => !coveredDates.has(d));
      if (uncoveredStrings.length > 0) {
        parsedBlocks.push({
          id: `leave-legacy-${Date.now()}`,
          date: uncoveredStrings[0],
          endDate: uncoveredStrings[uncoveredStrings.length - 1],
          isFullDay: true,
          startTime: '',
          endTime: '',
          reason: 'Scheduled Leave',
        });
      }
    }

    setForm({
      name: staff.name || '',
      email: staff.email || '',
      password: '',
      role: currentRole,
      phone: staff.phone || '',
      workingDays: staff.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: staff.workingHours?.start || '08:00',
      endTime: staff.workingHours?.end || '17:00',
      breakStartTime: staff.breakTime?.start || '12:00',
      breakEndTime: staff.breakTime?.end || '13:00',
      leaveFrom: '',
      leaveTo: '',
      clearLeave: false,
      color: staff.color || '#009bf2',
      homeAddress: staff.homeAddress || staff.home_address || '',
      homePostcode: staff.homePostcode || staff.home_postcode || '',
      blockedPeriods: parsedBlocks,
    });
    setNewBlockDate('');
    setNewBlockEndDate('');
    setNewBlockReason('');
    setModalOpen(true);
  };

  const handleAddBlockedPeriod = () => {
    if (!newBlockDate) {
      alert('Please select a date to block.');
      return;
    }
    const finalEnd = newBlockEndDate && newBlockEndDate >= newBlockDate ? newBlockEndDate : newBlockDate;
    const finalReason = newBlockReason.trim() || (newBlockIsFullDay ? 'Scheduled Leave' : 'Blocked Hours');
    const newEntry = {
      id: `custom-${Date.now()}-${Math.random()}`,
      date: newBlockDate,
      endDate: finalEnd,
      isFullDay: newBlockIsFullDay,
      startTime: newBlockIsFullDay ? '' : newBlockStartTime,
      endTime: newBlockIsFullDay ? '' : newBlockEndTime,
      reason: finalReason,
    };
    setForm(prev => {
      const filtered = (prev.blockedPeriods || []).filter(item => item.date !== newBlockDate);
      return {
        ...prev,
        blockedPeriods: [...filtered, newEntry],
        clearLeave: false,
      };
    });
    setNewBlockDate('');
    setNewBlockEndDate('');
    setNewBlockReason('');
  };

  const handleRemoveBlockedPeriod = (idToRemove) => {
    setForm(prev => ({
      ...prev,
      blockedPeriods: (prev.blockedPeriods || []).filter(item => item.id !== idToRemove),
    }));
  };

  const toggleDay = (day) => {
    if (form.workingDays.includes(day)) {
      setForm({ ...form, workingDays: form.workingDays.filter((d) => d !== day) });
    } else {
      setForm({ ...form, workingDays: [...form.workingDays, day] });
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!form.name.trim()) {
      alert('Staff Full Name is mandatory.');
      return;
    }
    if (!form.phone.trim()) {
      alert('Phone Number is mandatory.');
      return;
    }

    setSaving(true);
    try {
      const formattedPhone = formatPhoneNumber(form.phone);
      const formData = new FormData();
      formData.append('full_name', form.name.trim());
      formData.append('email', form.email.trim());
      if (form.password) {
        formData.append('password', form.password);
      }
      formData.append('phone', formattedPhone);
      formData.append('role_title', form.role.trim() || 'Maintenance Technician');
      
      // Also pass system role for portal login permissions
      let systemRole = 'maintenance-staff';
      const roleLower = (form.role || '').toLowerCase();
      if (roleLower.includes('admin')) {
        systemRole = 'office-admin';
      } else if (roleLower.includes('office')) {
        systemRole = 'office-team';
      }
      formData.append('role', systemRole);

      formData.append('color', form.color);
      formData.append('workingDays', JSON.stringify(form.workingDays));
      formData.append('startTime', form.startTime);
      formData.append('endTime', form.endTime);
      formData.append('breakStartTime', form.breakStartTime || '12:00');
      formData.append('breakEndTime', form.breakEndTime || '13:00');

      // Blocked dates & time slots
      const allBlockedPeriods = [...(form.blockedPeriods || [])];

      // Auto-include pending input block if user filled fields but didn't click '+ Add Block'
      if (newBlockDate) {
        const finalEnd = newBlockEndDate && newBlockEndDate >= newBlockDate ? newBlockEndDate : newBlockDate;
        const finalReason = newBlockReason.trim() || (newBlockIsFullDay ? 'Scheduled Leave' : 'Blocked Hours');
        const filtered = allBlockedPeriods.filter(item => item.date !== newBlockDate);
        filtered.push({
          id: `auto-block-${Date.now()}`,
          date: newBlockDate,
          endDate: finalEnd,
          isFullDay: newBlockIsFullDay,
          startTime: newBlockIsFullDay ? '' : newBlockStartTime,
          endTime: newBlockIsFullDay ? '' : newBlockEndTime,
          reason: finalReason,
        });
        allBlockedPeriods.length = 0;
        allBlockedPeriods.push(...filtered);
      }

      const finalUnavailable = [];
      allBlockedPeriods.forEach((item) => {
        if (item.isFullDay) {
          // Store rich object so reason and date range are strictly preserved
          finalUnavailable.push({
            date: item.date,
            endDate: item.endDate || item.date,
            isFullDay: true,
            reason: item.reason || 'Full Day Block',
          });

          // Also add expanded individual date strings for backwards compatibility
          if (item.endDate && item.endDate !== item.date) {
            try {
              let curr = new Date(item.date + 'T00:00:00');
              const end = new Date(item.endDate + 'T00:00:00');
              while (curr <= end) {
                const dStr = curr.toISOString().split('T')[0];
                if (!finalUnavailable.includes(dStr)) {
                  finalUnavailable.push(dStr);
                }
                curr.setDate(curr.getDate() + 1);
              }
            } catch {
              if (!finalUnavailable.includes(item.date)) finalUnavailable.push(item.date);
            }
          } else {
            if (!finalUnavailable.includes(item.date)) finalUnavailable.push(item.date);
          }
        } else {
          finalUnavailable.push({
            date: item.date,
            startTime: item.startTime,
            endTime: item.endTime,
            reason: item.reason || 'Blocked Hours',
          });
        }
      });

      if (form.clearLeave || finalUnavailable.length === 0) {
        formData.append('clearLeave', 'true');
        formData.append('unavailableDates', JSON.stringify([]));
      } else {
        formData.append('unavailableDates', JSON.stringify(finalUnavailable));
      }

      if (form.homeAddress.trim()) {
        formData.append('home_address', form.homeAddress.trim());
      }
      if (form.homePostcode.trim()) {
        formData.append('home_postcode', form.homePostcode.trim());
      }
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      if (editingStaff) {
        await staffService.updateStaff(editingStaff.id, formData);
      } else {
        await staffService.addStaff(formData);
      }
      await loadStaff();
      setModalOpen(false);
      setAvatarFile(null);
    } catch (err) {
      alert(err.message || 'Failed to save staff member.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (staffId) => {
    if (window.confirm('Are you sure you want to delete this staff member? This will also delete their login account.')) {
      try {
        await staffService.deleteStaff(staffId);
        await loadStaff();
      } catch (err) {
        alert(err.message || 'Failed to delete staff member.');
      }
    }
  };

  return (
    <div className="space-y-6 text-slate-800">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#00204a] tracking-tight">Staff Management</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Configure {staffList.length} maintenance technicians, shift hours, and working schedules</p>
        </div>

        {isOfficeAdmin && (
          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[#00204a] hover:bg-[#001738] shadow-md transition-all cursor-pointer"
          >
            <Plus size={16} /> Add Staff Member
          </motion.button>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-semibold">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <LoadingSpinner message="Loading staff directory..." />
      ) : staffList.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 text-sm">
          No staff members found in directory.
        </div>
      ) : (
        <>
        {/* Staff Cards Grid */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {staffList.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((staff) => {
            const leaveInfo = getStaffLeaveInfo(staff);
            return (
            <motion.div
              key={staff.id}
              variants={staggerItem}
              whileHover={{ scale: 1.02, y: -3, boxShadow: '0 12px 24px rgba(0,32,74,0.08)' }}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden transition-all duration-200 shadow-sm"
            >
              {/* Top Bar Color Accent */}
              <div className="absolute top-0 left-0 right-0 h-1.5" style={{ backgroundColor: staff.color || '#009bf2' }} />

              <div>
                {/* Header Info */}
                <div className="flex items-start justify-between gap-3 mb-3 pt-1">
                  <div className="flex items-center gap-3">
                    {staff.avatarUrl ? (
                      <img
                        src={resolveMediaUrl(staff.avatarUrl)}
                        alt={staff.name}
                        className="w-12 h-12 rounded-2xl object-cover shadow-xs flex-shrink-0 border border-slate-200"
                      />
                    ) : (
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl shadow-xs flex-shrink-0"
                        style={{ backgroundColor: `${staff.color || '#009bf2'}25`, border: `1px solid ${staff.color || '#009bf2'}40`, color: staff.color || '#009bf2' }}
                      >
                        {staff.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-black text-slate-900 leading-tight">{staff.name}</h3>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 font-bold">{staff.role}</p>
                      <span className="inline-block text-[10px] font-mono text-slate-400 mt-0.5">
                        {staff.staffCode}
                      </span>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(staff)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Edit Staff Member"
                      >
                        <Edit2 size={15} />
                      </button>
                      {isOfficeAdmin && (
                        <button
                          onClick={() => handleDelete(staff.id)}
                          className="p-1.5 rounded-lg text-red-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete Staff Member"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Working Hours & Contact */}
                <div className="space-y-2.5 py-3 border-y border-slate-100 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                      <Clock size={14} className="text-slate-400" /> Shift Hours:
                    </span>
                    <span className="text-slate-900 font-black">{staff.workingHours?.start || '08:00'} - {staff.workingHours?.end || '17:00'}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                      <Utensils size={14} className="text-amber-500" /> Lunch Break:
                    </span>
                    <span className="text-amber-900 font-extrabold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60">
                      {staff.breakTime?.start || '12:00'} - {staff.breakTime?.end || '13:00'}
                    </span>
                  </div>

                  {(staff.homeAddress || staff.home_address) && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                        <MapPin size={14} className="text-slate-400" /> Home Address:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-700 font-bold truncate max-w-[140px]" title={staff.homeAddress || staff.home_address}>{staff.homeAddress || staff.home_address}</span>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(staff.homeAddress || staff.home_address)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#00204a] hover:text-sky-800 transition-colors inline-flex items-center shrink-0"
                          title="View on Map"
                        >
                          <ExternalLink size={12} className="inline" />
                        </a>
                      </div>
                    </div>
                  )}

                  {staff.phone && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                        <Phone size={14} className="text-emerald-600" /> Phone:
                      </span>
                      <span className="text-emerald-700 font-bold">{staff.phone}</span>
                    </div>
                  )}

                  {staff.email && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                        <Mail size={14} className="text-sky-600" /> Email:
                      </span>
                      <span className="text-slate-700 font-medium truncate max-w-[140px]">{staff.email}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-500 font-semibold">Duty Status:</span>
                    {leaveInfo ? (
                      <div className="text-right">
                        <span
                          className="text-[10px] font-black text-amber-900 bg-amber-100/90 px-2.5 py-0.5 rounded-full border border-amber-300 inline-flex items-center gap-1 shadow-xs"
                          title={`Blocked: ${leaveInfo.minDate} to ${leaveInfo.maxDate} (${leaveInfo.count} block entries)`}
                        >
                          🚫 {leaveInfo.hasTimeBlocks ? 'Slots Blocked' : 'On Leave'} ({leaveInfo.formattedMax})
                        </span>
                        {leaveInfo.reason && (
                          <span className="block text-[10px] text-amber-800 font-bold mt-0.5 italic truncate max-w-[170px]" title={leaveInfo.reason}>
                            Note: {leaveInfo.reason}
                          </span>
                        )}
                      </div>
                    ) : staff.dutyStatus === 'BUSY' ? (
                      <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        🟡 Busy on Repair
                      </span>
                    ) : staff.dutyStatus === 'BREAK' ? (
                      <span className="text-[10px] font-extrabold text-sky-800 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200">
                        ☕ On Break
                      </span>
                    ) : (
                      <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        🟢 Available / On Duty
                      </span>
                    )}
                  </div>
                </div>

                {/* Working Days Badges */}
                <div className="mt-4">
                  <p className="text-[11px] font-bold text-slate-500 mb-2">Working Days:</p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {ALL_DAYS.map((day) => {
                      const isWorking = staff.workingDays?.includes(day);
                      return (
                        <span
                          key={day}
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
                            isWorking
                              ? 'bg-sky-50 text-sky-800 border-sky-200'
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                          }`}
                        >
                          {day}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
            );
          })}
        </motion.div>
        {staffList.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalItems={staffList.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[4, 8, 12, 24]}
            className="mt-4"
          />
        )}
        </>
      )}

      {/* Add / Edit Staff Modal */}
      <FormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStaff ? `Edit ${editingStaff.name}` : 'Add New Staff Member'}
        onSubmit={handleSubmit}
        submitLabel={saving ? 'Saving...' : editingStaff ? 'Update Staff' : 'Save Staff Member'}
      >
        <div className="space-y-4 text-xs">
          <FormField
            label="Staff Full Name *"
            name="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. John Smith"
          />

          {!editingStaff && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Email Address (Login Username)"
                name="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="technician@nexusfms.com"
              />
              <FormField
                label="Password"
                name="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Leave blank to keep current"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Role"
              name="role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              options={STAFF_ROLE_OPTIONS}
              required
            />
            <FormField
              label="Phone Number *"
              name="phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="e.g. 9999999999 or +91 9999999999"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Profile Picture (File Upload)</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setAvatarFile(e.target.files[0])}
              className="w-full text-xs border border-slate-200 rounded-xl p-2 bg-slate-50 font-bold focus:outline-none focus:border-[#00204a]"
            />
          </div>

          {/* Working Days Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Select Working Days *</label>
            <div className="flex items-center gap-2 flex-wrap">
              {ALL_DAYS.map((day) => {
                const active = form.workingDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#00204a] text-white border-[#00204a]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shift Hours */}
          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Shift Start Time"
              type="time"
              name="startTime"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />
            <FormField
              label="Shift End Time"
              type="time"
              name="endTime"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            />
          </div>

          {/* Lunch Break Hours */}
          <div className="grid grid-cols-2 gap-3 p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl">
            <div className="col-span-2 flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <Utensils size={14} className="text-amber-600" /> Lunch Break (Auto-Blocked from Diary)
            </div>
            <FormField
              label="Lunch Break Start"
              type="time"
              name="breakStartTime"
              value={form.breakStartTime}
              onChange={(e) => setForm({ ...form, breakStartTime: e.target.value })}
            />
            <FormField
              label="Lunch Break End"
              type="time"
              name="breakEndTime"
              value={form.breakEndTime}
              onChange={(e) => setForm({ ...form, breakEndTime: e.target.value })}
            />
          </div>

          {/* Block Dates & Times (Leaves / Unavailable Slots) */}
          <div className="p-3.5 bg-sky-50/70 border border-sky-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#00204a] flex items-center gap-1.5">
                <Calendar size={15} className="text-sky-600" /> Block Dates & Times (Leaves / Unavailable Slots)
              </span>
              {form.blockedPeriods?.length > 0 && (
                <label className="text-[11px] font-bold text-red-600 flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.clearLeave}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setForm(prev => ({
                        ...prev,
                        clearLeave: checked,
                        blockedPeriods: checked ? [] : prev.blockedPeriods,
                      }));
                    }}
                    className="rounded border-red-300 text-red-600"
                  />
                  Clear All Blocks
                </label>
              )}
            </div>

            {/* Sub-form to Add a Blocked Date or Time Slot */}
            <div className="bg-white p-3 rounded-lg border border-sky-100 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700">Add New Blockout</span>
                {/* Toggle: Full Day vs Specific Hours */}
                <div className="inline-flex rounded-md shadow-xs bg-slate-100 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setNewBlockIsFullDay(true)}
                    className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                      newBlockIsFullDay ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Full Day
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewBlockIsFullDay(false)}
                    className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                      !newBlockIsFullDay ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Specific Hours
                  </button>
                </div>
              </div>

              {newBlockIsFullDay ? (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Start Date</label>
                    <input
                      type="date"
                      value={newBlockDate}
                      onChange={(e) => setNewBlockDate(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">End Date (Optional Range)</label>
                    <input
                      type="date"
                      value={newBlockEndDate}
                      min={newBlockDate || undefined}
                      onChange={(e) => setNewBlockEndDate(e.target.value)}
                      placeholder="Same day if blank"
                      className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Date</label>
                    <input
                      type="date"
                      value={newBlockDate}
                      onChange={(e) => setNewBlockDate(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Block From</label>
                    <input
                      type="time"
                      value={newBlockStartTime}
                      onChange={(e) => setNewBlockStartTime(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Block Until</label>
                    <input
                      type="time"
                      value={newBlockEndTime}
                      onChange={(e) => setNewBlockEndTime(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Reason / Note (e.g. Annual Leave, Doctor, Training)"
                  value={newBlockReason}
                  onChange={(e) => setNewBlockReason(e.target.value)}
                  className="flex-1 text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-800 font-medium placeholder-slate-400 focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={handleAddBlockedPeriod}
                  className="px-3 py-1.5 bg-[#00204a] text-white text-xs font-bold rounded-lg hover:bg-[#003166] transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus size={13} /> Add Block
                </button>
              </div>
            </div>

            {/* List of active blocked periods */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Active Blocked Slots ({form.blockedPeriods?.length || 0})
              </label>
              {form.blockedPeriods && form.blockedPeriods.length > 0 ? (
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {form.blockedPeriods.map((block) => {
                    const isRange = block.endDate && block.endDate !== block.date;
                    const dateDisplay = isRange ? `${formatBlockDate(block.date)} to ${formatBlockDate(block.endDate)}` : formatBlockDate(block.date);
                    return (
                      <div
                        key={block.id}
                        className="flex items-center justify-between text-xs bg-white border border-sky-100 rounded-lg px-2.5 py-1.5 shadow-2xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase shrink-0 ${
                              block.isFullDay
                                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                : 'bg-indigo-100 text-indigo-900 border border-indigo-200'
                            }`}
                          >
                            {block.isFullDay ? 'Full Day' : `${block.startTime}-${block.endTime}`}
                          </span>
                          <span className="font-bold text-slate-800 shrink-0">{dateDisplay}</span>
                          {block.reason && (
                            <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded truncate max-w-[200px]" title={block.reason}>
                              {block.reason}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveBlockedPeriod(block.id)}
                          className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded transition-colors cursor-pointer shrink-0 ml-2"
                          title="Remove Block"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 italic">
                  No dates or time slots currently blocked. Staff is open for bookings during normal working hours.
                </p>
              )}
            </div>

            <p className="text-[10px] text-slate-500 font-medium">
              Blocked periods are automatically excluded from the public booking diary and staff calendar.
            </p>
          </div>

          {/* Home Address — used for Smart Suggestions (Radius Optimization) */}
          <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl space-y-3">
            <p className="text-[11px] font-extrabold text-indigo-900 flex items-center gap-1.5 uppercase tracking-wider">
              <MapPin size={12} /> Home Address (for Smart Routing)
            </p>
            <p className="text-[10px] text-indigo-700 font-medium -mt-1">
              Used by AI to recommend the closest technician to each job.
            </p>
            <div className="relative">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Home / Base Address</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.homeAddress}
                  onChange={(e) => handleAddressChange(e.target.value)}
                  placeholder="e.g. 12 Baker Street, London"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a]"
                />
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  className="px-2 py-2 bg-indigo-100 border border-indigo-200 rounded-xl text-indigo-800 font-bold hover:bg-indigo-200 text-xs shrink-0 cursor-pointer"
                  title="Use Current Location"
                >
                  📍 GPS
                </button>
                <button
                  type="button"
                  onClick={() => setMapPickerOpen(!mapPickerOpen)}
                  className="px-2 py-2 bg-emerald-100 border border-emerald-200 rounded-xl text-emerald-800 font-bold hover:bg-emerald-200 text-xs shrink-0 cursor-pointer"
                  title="Select on Map"
                >
                  🗺️ Map
                </button>
              </div>

              {/* Address Suggestions Dropdown */}
              {showSuggestions && addressSuggestions.length > 0 && (
                <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto divide-y divide-slate-100 text-[11px] font-medium text-slate-700">
                  {addressSuggestions.map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setForm(prev => ({
                          ...prev,
                          homeAddress: item.display_name,
                          homePostcode: item.address?.postcode || prev.homePostcode || ''
                        }));
                        setShowSuggestions(false);
                      }}
                      className="px-3 py-2 hover:bg-slate-50 cursor-pointer"
                    >
                      {item.display_name}
                    </div>
                  ))}
                </div>
              )}

              {/* Leaflet IFrame Map Picker */}
              {mapPickerOpen && (
                <div className="mt-2 h-44 rounded-xl overflow-hidden border border-slate-200 relative bg-white">
                  <iframe
                    src="/map-picker.html"
                    className="w-full h-full border-0"
                    title="OSM Map Picker"
                  />
                  <button
                    type="button"
                    onClick={() => setMapPickerOpen(false)}
                    className="absolute top-2 right-2 bg-white/95 border border-slate-200 rounded-lg p-1 text-slate-600 hover:text-slate-900 shadow-sm text-[10px] font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
            <FormField
              label="Home Postcode"
              name="homePostcode"
              value={form.homePostcode}
              onChange={(e) => setForm({ ...form, homePostcode: e.target.value })}
              placeholder="e.g. W1U 6TY"
            />
          </div>
        </div>
      </FormModal>
    </div>
  );
}

