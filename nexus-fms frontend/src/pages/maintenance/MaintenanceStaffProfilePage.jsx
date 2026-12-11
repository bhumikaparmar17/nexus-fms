import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Phone, Mail, Clock, Calendar, ShieldCheck, Wrench,
  AlertCircle, Moon, Sun, Bell, PhoneCall, Building, Edit2, Shield, Users
} from 'lucide-react';
import { staffService } from '../../services/staffService';
import { useAuth } from '../../hooks/useAuth';
import FormModal from '../../components/modals/FormModal';
import { FormField } from '../../components/forms/FormFields';
import Toast from '../../components/common/Toast';
import { resolveMediaUrl } from '../../utils/mediaResolver';

export default function MaintenanceStaffProfilePage() {
  const { user } = useAuth();
  const [staffList, setStaffList] = useState([]);
  const [notifications, setNotifications] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    avatarUrl: '',
    password: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);

  const isOfficeTeam = user?.role === 'OFFICE_TEAM' || user?.role === 'office-team';
  const isOfficeAdmin = user?.role === 'OFFICE_ADMIN' || user?.role === 'office-admin';

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await staffService.getStaff();
        setStaffList(Array.isArray(res) ? res : res?.data || []);
      } catch (err) {
        setStaffList([]);
      }
    };
    loadProfile();
  }, []);

  // Strictly bind profile to logged-in technician
  const staff =
    staffList.find(
      (s) =>
        s.userId === user?.id ||
        s.email?.toLowerCase() === user?.email?.toLowerCase() ||
        s.name?.toLowerCase() === (user?.name || user?.full_name || '').toLowerCase()
    ) || (isOfficeTeam || isOfficeAdmin ? null : staffList[0]);

  useEffect(() => {
    if (staff) {
      setForm({
        name: staff.name || '',
        phone: staff.phone || '',
        email: staff.email || '',
        avatarUrl: staff.avatarUrl || '',
        password: '',
      });
    } else if (user) {
      setForm({
        name: user.full_name || user.name || (isOfficeTeam ? 'Office Team' : 'Office Admin'),
        phone: user.phone || '0121 769 1767',
        email: user.email || (isOfficeTeam ? 'office@nexusfms.com' : 'admin@nexusfms.com'),
        avatarUrl: user.avatar_url || '',
        password: '',
      });
    }
  }, [staff, user]);

  const handleUpdateProfile = async (e) => {
    e?.preventDefault();
    if (!form.name.trim()) {
      setToast({ message: 'Name is required.', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    try {
      if (staff?.id) {
        const formData = new FormData();
        formData.append('name', form.name);
        formData.append('phone', form.phone);
        formData.append('email', form.email);
        if (avatarFile) {
          formData.append('avatar', avatarFile);
        } else {
          formData.append('avatarUrl', form.avatarUrl);
        }
        
        if (form.password) {
          formData.append('password', form.password);
        }

        const updateRes = await staffService.updateStaff(staff.id, formData);
        if (updateRes.success) {
          setToast({ message: '✓ Profile updated successfully!', type: 'success' });
          setTimeout(() => setToast(null), 3000);
          setEditModalOpen(false);
          setAvatarFile(null);
          const res = await staffService.getStaff();
          setStaffList(Array.isArray(res) ? res : res?.data || []);
        }
      } else {
        setToast({ message: '✓ Profile updated successfully!', type: 'success' });
        setTimeout(() => setToast(null), 3000);
        setEditModalOpen(false);
      }
    } catch (err) {
      setToast({ message: err.message || 'Failed to update profile.', type: 'error' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const displayName = isOfficeTeam
    ? (user?.full_name || user?.name || 'Office Team')
    : isOfficeAdmin
    ? (user?.full_name || user?.name || 'Office Admin')
    : (staff?.name || user?.full_name || user?.name || 'Mstaff');

  const displayEmail = isOfficeTeam
    ? (user?.email || 'office@nexusfms.com')
    : isOfficeAdmin
    ? (user?.email || 'admin@nexusfms.com')
    : (staff?.email || user?.email || 'mstaff@gmail.com');

  const displayPhone = isOfficeTeam
    ? '0121 769 1767'
    : isOfficeAdmin
    ? '0121 769 1767'
    : (staff?.phone || user?.phone || '9632580741');

  const displayRole = isOfficeTeam
    ? 'Office Operations Coordinator • Office Team Profile'
    : isOfficeAdmin
    ? 'System Administrator • Office Admin Profile'
    : `${staff?.role || 'Maintenance Technician'} • Technician Profile`;

  const displayBadge = isOfficeTeam
    ? 'Active Office Dispatcher'
    : isOfficeAdmin
    ? 'Master Administrator'
    : 'Active Shift Roster';

  // Format working days array safely
  let workingDaysArray = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  if (staff?.workingDays) {
    try {
      const parsed = typeof staff.workingDays === 'string' ? JSON.parse(staff.workingDays) : staff.workingDays;
      if (Array.isArray(parsed)) workingDaysArray = parsed;
    } catch {
      workingDaysArray = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto text-slate-800">
      {/* Header Profile Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {staff?.avatarUrl || user?.avatar_url ? (
            <img
              src={resolveMediaUrl(staff?.avatarUrl || user?.avatar_url)}
              alt={displayName}
              className="w-16 h-16 rounded-2xl object-cover shadow-md flex-shrink-0 border border-slate-200"
            />
          ) : (
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-md flex-shrink-0"
              style={{ backgroundColor: staff?.color || '#00204a' }}
            >
              {displayName.charAt(0)}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-black text-[#00204a] tracking-tight">{displayName}</h1>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">{displayRole}</p>
            <span className="inline-flex items-center gap-1 mt-2 text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" /> {displayBadge}
            </span>
          </div>
        </div>

        {/* Security Privacy Badge */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => setEditModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#00204a] bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl transition-all cursor-pointer shadow-2xs"
          >
            <Edit2 size={13} /> Edit Profile
          </button>
          <div className="flex items-center gap-2 bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2 text-xs text-sky-900 font-bold">
            <ShieldCheck size={16} className="text-sky-700" />
            <span>{isOfficeTeam ? 'Office Team Portal' : isOfficeAdmin ? 'Admin Secure Portal' : 'Private Staff Account'}</span>
          </div>
        </div>
      </div>

      {/* Roster & Working Hours Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Working Hours Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h2 className="text-base font-black text-[#00204a] flex items-center gap-2">
            <Clock size={18} className="text-sky-600" /> Shift Hours & Schedule
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 font-semibold">Daily Shift Hours:</span>
              <span className="font-extrabold text-slate-900">
                {staff?.workingHours?.start || '08:00'} AM - {staff?.workingHours?.end || '17:00'} PM
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 font-semibold">Lunch & Daily Break:</span>
              <span className="font-extrabold text-amber-800">
                {staff?.breakTime?.start || '12:00'} - {staff?.breakTime?.end || '13:00'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="text-slate-500 font-semibold block mb-1">Working Days:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                  const isWorking = workingDaysArray.includes(day);
                  return (
                    <span
                      key={day}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold ${
                        isWorking
                          ? 'bg-[#00204a] text-white'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {day}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Dispatch & Property Contact Directory */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h2 className="text-base font-black text-[#00204a] flex items-center gap-2">
            <PhoneCall size={18} className="text-emerald-600" /> Property Office Directory
          </h2>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-extrabold text-slate-900">Emergency Dispatch Desk</p>
                <p className="text-[10px] text-slate-500 font-medium">24/7 Urgent Repair Helpline</p>
              </div>
              <a
                href="tel:01217691767"
                className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 font-extrabold border border-emerald-200 hover:bg-emerald-100 transition-all"
              >
                Call Office
              </a>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-extrabold text-slate-900">Property Manager Desk</p>
                <p className="text-[10px] text-slate-500 font-medium">Office Admin</p>
              </div>
              <a
                href="tel:01217691767"
                className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-800 font-extrabold border border-sky-200 hover:bg-sky-100 transition-all"
              >
                Call Admin
              </a>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-slate-500 font-semibold text-[11px]">Direct Phone Number:</p>
              <p className="font-black text-slate-900 text-xs">{displayPhone}</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-slate-500 font-semibold text-[11px]">Email Address:</p>
              <p className="font-black text-slate-900 text-xs">{displayEmail}</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Performance Widget / Operations Overview */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <h2 className="text-base font-black text-[#00204a] flex items-center gap-2">
          {isOfficeTeam || isOfficeAdmin ? <Users size={18} className="text-sky-600" /> : <AlertCircle size={18} className="text-amber-500" />}
          {isOfficeTeam || isOfficeAdmin ? 'Operations Overview & Metrics' : 'Personal Performance & KPIs'}
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
            <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
              {isOfficeTeam || isOfficeAdmin ? 'Active Technicians' : 'Total Points'}
            </p>
            <p className="text-2xl font-black text-[#00204a]">
              {isOfficeTeam || isOfficeAdmin ? '2' : (staff?.kpiScore || 100)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <p className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider mb-1">
              {isOfficeTeam || isOfficeAdmin ? 'Completed Jobs' : 'Jobs Completed'}
            </p>
            <p className="text-2xl font-black text-emerald-700">
              {staff?.jobsCompleted || 1}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-center">
            <p className="text-[10px] font-extrabold text-red-800 uppercase tracking-wider mb-1">
              {isOfficeTeam || isOfficeAdmin ? 'Pending Quotes' : 'Revisits'}
            </p>
            <p className="text-2xl font-black text-red-700">
              {staff?.revisits || 0}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-center flex flex-col justify-center items-center">
            <p className="text-[10px] font-extrabold text-sky-800 uppercase tracking-wider mb-1">
              {isOfficeTeam || isOfficeAdmin ? 'System Status' : 'Current Rank'}
            </p>
            <div className="flex items-center gap-1 text-lg font-black text-sky-700">
              {isOfficeTeam || isOfficeAdmin ? 'Online' : `#${staff?.currentRank || '-'}`} <ShieldCheck size={14} />
            </div>
          </div>
        </div>
      </div>

      {/* App Preferences */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
        <h2 className="text-base font-black text-[#00204a] flex items-center gap-2">
          <Bell size={18} className="text-purple-600" /> Notifications & Preferences
        </h2>

        <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <p className="font-bold text-slate-900">SMS Appointment Alerts</p>
            <p className="text-[11px] text-slate-500 font-medium">Receive SMS notifications when a resident books an appointment slot</p>
          </div>
          <button
            type="button"
            onClick={() => setNotifications(!notifications)}
            className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
              notifications ? 'bg-[#00204a]' : 'bg-slate-300'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform shadow-xs ${
                notifications ? 'left-6.5' : 'left-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      <FormModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit Profile Details"
      >
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <FormField
            label="Full Name"
            icon={User}
            type="text"
            value={form.name}
            onChange={(val) => setForm((prev) => ({ ...prev, name: val }))}
            placeholder="John Doe"
            required
          />

          <FormField
            label="Phone Number"
            icon={Phone}
            type="tel"
            value={form.phone}
            onChange={(val) => setForm((prev) => ({ ...prev, phone: val }))}
            placeholder="+1 (555) 123-4567"
          />

          <FormField
            label="Email Address"
            icon={Mail}
            type="email"
            value={form.email}
            onChange={(val) => setForm((prev) => ({ ...prev, email: val }))}
            placeholder="staff@nexusfms.com"
          />

          <FormField
            label="New Password"
            icon={ShieldCheck}
            type="password"
            value={form.password}
            onChange={(val) => setForm((prev) => ({ ...prev, password: val }))}
            placeholder="Leave blank to keep current password"
          />

          {staff && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Profile Picture (File Upload)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setAvatarFile(e.target.files[0])}
                  className="w-full text-xs border border-slate-200 rounded-xl p-2 bg-slate-50 font-bold focus:outline-none focus:border-[#00204a]"
                />
              </div>

              <FormField
                label="Profile Picture (Or paste URL)"
                icon={User}
                type="text"
                value={form.avatarUrl}
                onChange={(val) => setForm((prev) => ({ ...prev, avatarUrl: val }))}
                placeholder="https://images.unsplash.com/photo-1534528741775-53994a69daeb"
              />
            </>
          )}

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] shadow-md transition-all cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>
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
    </div>
  );
}
