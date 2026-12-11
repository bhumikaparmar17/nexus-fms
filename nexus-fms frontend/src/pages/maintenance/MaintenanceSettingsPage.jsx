import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Building2, Phone, Mail, Clock, Calendar, Shield, Bell,
  Save, Check, Sparkles, MessageSquare, Sliders, Globe, RefreshCw, Key,
  Cloud, Eye, EyeOff, CheckCircle2, AlertCircle
} from 'lucide-react';
import { slideInBottom, staggerContainer, staggerItem } from '../../utils/motionVariants';
import { settingsService } from '../../services/settingsService';
import { staffService } from '../../services/staffService';
import { jobService } from '../../services/jobService';

export default function MaintenanceSettingsPage() {
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState({
    companyName: 'Nexus FMS Ltd.',
    tagline: 'Facility Management System • nexusfms.com',
    supportPhone: '0121 769 1767',
    supportEmail: 'Info@nexusfms.com',
    businessHoursStart: '08:00',
    businessHoursEnd: '18:00',
    defaultDuration: '1.5',
    autoExpiryDays: '7',
    smsEnabled: true,
    emailEnabled: true,
    autoAssignStaff: false,
    requirePhotoUpload: true,
    reminderHoursBefore: '24',
    cloudinaryEnabled: false,
    cloudinaryCloudName: '',
    cloudinaryApiKey: '',
    cloudinaryApiSecret: '',
    googleReviewLink: '',
    invoiceRemindersEnabled: true,
  });

  const [testingCloudinary, setTestingCloudinary] = useState(false);
  const [cloudinaryTestResult, setCloudinaryTestResult] = useState(null);
  const [showApiSecret, setShowApiSecret] = useState(false);

  const [loading, setLoading] = useState(true);
  const [systemStatus, setSystemStatus] = useState({
    activeTechnicians: 0,
    dailyJobTarget: 0,
    pipelineColumns: 0,
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await settingsService.getSettings();
        if (res.success && res.data) {
          setSettings(prev => ({ ...prev, ...res.data }));
        }
      } catch (err) {
        console.error('Failed to fetch settings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
    // Fetch real system status data
    const fetchSystemStatus = async () => {
      try {
        const [staffRes, jobRes] = await Promise.all([
          staffService.getStaff(),
          jobService.getJobs(),
        ]);
        const staffList = Array.isArray(staffRes) ? staffRes : staffRes?.data || [];
        const jobList = Array.isArray(jobRes) ? jobRes : jobRes?.data || [];
        const activeTechnicians = staffList.filter(s => s.isActive !== false).length;
        const PIPELINE_STAGES = ['Quotes', 'Completed Quotes', 'Jobs Waiting Booking', 'Jobs', 'Completed Jobs', 'Invoiced'];
        const usedStages = new Set(jobList.map(j => j.section).filter(Boolean));
        const pipelineColumns = PIPELINE_STAGES.filter(s => usedStages.has(s)).length || PIPELINE_STAGES.length;
        const activeJobs = jobList.filter(j => j.section === 'Jobs' || j.section === 'Jobs Waiting Booking').length;
        const dailyJobTarget = Math.max(activeJobs, activeTechnicians * 3);
        setSystemStatus({ activeTechnicians, dailyJobTarget, pipelineColumns });
      } catch (err) {
        console.warn('System status fetch failed:', err);
      }
    };
    fetchSystemStatus();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await settingsService.updateSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error('Failed to save settings:', err);
      alert('Failed to save settings.');
    }
  };

  const toggleSetting = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleTestCloudinary = async () => {
    if (!settings.cloudinaryCloudName || !settings.cloudinaryApiKey || !settings.cloudinaryApiSecret) {
      setCloudinaryTestResult({
        success: false,
        message: 'Please fill in Cloud Name, API Key, and API Secret before testing connection.',
      });
      return;
    }

    setTestingCloudinary(true);
    setCloudinaryTestResult(null);

    try {
      const res = await settingsService.testCloudinary({
        cloudName: settings.cloudinaryCloudName,
        apiKey: settings.cloudinaryApiKey,
        apiSecret: settings.cloudinaryApiSecret,
      });

      if (res && res.success) {
        setCloudinaryTestResult({
          success: true,
          message: res.message || 'Connection verified! Cloudinary credentials are valid.',
        });
      } else {
        setCloudinaryTestResult({
          success: false,
          message: res?.error || 'Connection failed. Please check your credentials.',
        });
      }
    } catch (err) {
      setCloudinaryTestResult({
        success: false,
        message: err.response?.data?.error || err.message || 'Failed to connect to Cloudinary.',
      });
    } finally {
      setTestingCloudinary(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500 font-medium">Loading settings...</div>;
  }

  return (
    <div className="space-y-8 max-w-6xl pb-12 text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#00204a] tracking-tight leading-tight">
            System Settings & Preferences
          </h1>
          <p className="text-sm sm:text-base text-slate-500 mt-1 font-medium">
            Manage company branding, resident booking defaults, notifications, and technician rules
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.03, y: -1 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleSave}
          type="button"
          className="flex items-center justify-center gap-2.5 px-6 py-3 rounded-2xl text-sm font-bold text-white bg-[#00204a] hover:bg-[#001738] shadow-md transition-all cursor-pointer flex-shrink-0"
        >
          {saved ? <Check size={18} /> : <Save size={18} />}
          <span>{saved ? 'Settings Saved!' : 'Save All Changes'}</span>
        </motion.button>
      </div>

      {saved && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm font-bold flex items-center justify-between shadow-sm"
        >
          <div className="flex items-center gap-2.5">
            <Check size={20} className="text-emerald-600" />
            <span>All system configurations and resident link defaults have been updated successfully.</span>
          </div>
          <button onClick={() => setSaved(false)} className="text-emerald-700 hover:text-slate-900 font-black">✕</button>
        </motion.div>
      )}

      {/* Main Settings Grid */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 lg:grid-cols-3 gap-8"
      >
        {/* Left 2 Columns: Main Settings Forms */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Card 1: Company & Support Branding */}
          <motion.div variants={staggerItem} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200 text-[#00204a] flex items-center justify-center font-black">
                <Building2 size={22} />
              </div>
              <div>
                <h2 className="text-lg font-black text-[#00204a]">Company Profile & Branding</h2>
                <p className="text-xs text-slate-500 font-medium">Identity shown on resident SMS and Email portal invitations</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Company Name</label>
                <div className="relative">
                  <Building2 size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={settings.companyName}
                    onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">System Tagline</label>
                <div className="relative">
                  <Globe size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={settings.tagline}
                    onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Support Helpline Phone</label>
                <div className="relative">
                  <Phone size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={settings.supportPhone}
                    onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Support Contact Email</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={settings.supportEmail}
                    onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Google Review Link (Included in Automated Invoice Messages)</label>
                <input
                  type="url"
                  value={settings.googleReviewLink || ''}
                  onChange={(e) => setSettings({ ...settings, googleReviewLink: e.target.value })}
                  placeholder="https://g.page/r/your-google-review-link"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a] focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                <div>
                  <p className="text-xs font-bold text-slate-800">Automated Invoice Messages (Max 2)</p>
                  <p className="text-[11px] text-slate-500">Automatically send up to 2 invoice follow-ups with Google Review link when a job is Invoiced</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.invoiceRemindersEnabled !== false}
                  onChange={(e) => setSettings({ ...settings, invoiceRemindersEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#00204a] cursor-pointer"
                />
              </div>
            </div>
          </motion.div>

          {/* Card 2: Booking Engine & Duration Rules */}
          <motion.div variants={staggerItem} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center font-black">
                <Clock size={22} />
              </div>
              <div>
                <h2 className="text-lg font-black text-[#00204a]">Resident Booking Rules & Shift Defaults</h2>
                <p className="text-xs text-slate-500 font-medium">Slot calculation defaults and link expiration policies</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Default Job Duration</label>
                <select
                  value={settings.defaultDuration}
                  onChange={(e) => setSettings({ ...settings, defaultDuration: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a] cursor-pointer"
                >
                  <option value="0.5">30 Minutes (0.5h)</option>
                  <option value="1.0">1.0 Hour</option>
                  <option value="1.5">1.5 Hours (Recommended)</option>
                  <option value="2.0">2.0 Hours</option>
                  <option value="3.0">3.0 Hours</option>
                  <option value="4.0">4.0 Hours (Half Day)</option>
                </select>
                <p className="text-xs text-slate-400 mt-1.5 font-medium">Default estimated duration pre-selected in link generator</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Booking Link Expiry Period</label>
                <select
                  value={settings.autoExpiryDays}
                  onChange={(e) => setSettings({ ...settings, autoExpiryDays: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a] cursor-pointer"
                >
                  <option value="1">1 Day (Urgent Jobs)</option>
                  <option value="3">3 Days</option>
                  <option value="7">7 Days (Default Standard)</option>
                  <option value="14">14 Days</option>
                  <option value="30">30 Days</option>
                </select>
                <p className="text-xs text-slate-400 mt-1.5 font-medium">Links auto-deactivate after this timeframe</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Technician Daily Shift Starts</label>
                <input
                  type="time"
                  value={settings.businessHoursStart}
                  onChange={(e) => setSettings({ ...settings, businessHoursStart: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Technician Daily Shift Ends</label>
                <input
                  type="time"
                  value={settings.businessHoursEnd}
                  onChange={(e) => setSettings({ ...settings, businessHoursEnd: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a]"
                />
              </div>
            </div>
          </motion.div>

          {/* Card 3: Automation & Notification Toggles */}
          <motion.div variants={staggerItem} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-11 h-11 rounded-2xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center font-black">
                <Bell size={22} />
              </div>
              <div>
                <h2 className="text-lg font-black text-[#00204a]">Notifications & Automated Alerts</h2>
                <p className="text-xs text-slate-500 font-medium">Control automated SMS/Email dispatch behavior</p>
              </div>
            </div>

            <div className="space-y-4 divide-y divide-slate-100">
              {/* Toggle 1 */}
              <div className="pt-2 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-extrabold text-slate-900">SMS Notifications Gateway</p>
                  <p className="text-xs text-slate-500">Send text messages with booking and quote links directly to resident mobile</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSetting('smsEnabled')}
                  className={`w-14 h-8 rounded-full p-1 transition-colors cursor-pointer flex-shrink-0 ${
                    settings.smsEnabled ? 'bg-[#00204a]' : 'bg-slate-300'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform ${
                    settings.smsEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              {/* Toggle 2 */}
              <div className="pt-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-extrabold text-slate-900">Email Confirmations & Reminders</p>
                  <p className="text-xs text-slate-500">Send confirmation receipts and calendar invitations to resident email address</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSetting('emailEnabled')}
                  className={`w-14 h-8 rounded-full p-1 transition-colors cursor-pointer flex-shrink-0 ${
                    settings.emailEnabled ? 'bg-[#00204a]' : 'bg-slate-300'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform ${
                    settings.emailEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              {/* Toggle 3 */}
              <div className="pt-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-extrabold text-slate-900">Mandatory Photo Proof for Quotes</p>
                  <p className="text-xs text-slate-500">Require residents to attach at least 1 photo when submitting quote requests</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSetting('requirePhotoUpload')}
                  className={`w-14 h-8 rounded-full p-1 transition-colors cursor-pointer flex-shrink-0 ${
                    settings.requirePhotoUpload ? 'bg-[#00204a]' : 'bg-slate-300'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform ${
                    settings.requirePhotoUpload ? 'translate-x-6' : 'translate-x-0'
                  }`} />
                </button>
              </div>
            </div>
          </motion.div>

          {/* Card 4: Cloud Storage & Media (Cloudinary) */}
          <motion.div variants={staggerItem} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center font-black">
                  <Cloud size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-black text-[#00204a]">Cloud Storage & Media (Cloudinary)</h2>
                  <p className="text-xs text-slate-500 font-medium">Store resident repair photos, technician completion proof, and avatars on Cloudinary CDN</p>
                </div>
              </div>

              <div>
                {settings.cloudinaryEnabled && settings.cloudinaryCloudName && settings.cloudinaryApiKey ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Cloudinary CDN Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                    <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                    Local Server Fallback
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-6">
              {/* Cloudinary Master Switch Toggle */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-sm font-extrabold text-slate-900">Enable Cloudinary Media Storage</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    When active, all uploaded photos and videos are stored on Cloudinary. If turned off or credentials are empty, files safely save to local server disk (<code className="font-mono text-slate-700">/uploads/</code>).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSetting('cloudinaryEnabled')}
                  className={`w-14 h-8 rounded-full p-1 transition-colors cursor-pointer flex-shrink-0 ${
                    settings.cloudinaryEnabled ? 'bg-[#00204a]' : 'bg-slate-300'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform ${
                    settings.cloudinaryEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              {/* Credential Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">Cloud Name</label>
                  <div className="relative">
                    <Cloud size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="e.g. dxyz1234"
                      value={settings.cloudinaryCloudName || ''}
                      onChange={(e) => setSettings({ ...settings, cloudinaryCloudName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">API Key</label>
                  <div className="relative">
                    <Key size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="e.g. 987654321012345"
                      value={settings.cloudinaryApiKey || ''}
                      onChange={(e) => setSettings({ ...settings, cloudinaryApiKey: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">API Secret</label>
                  <div className="relative">
                    <Key size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showApiSecret ? 'text' : 'password'}
                      placeholder="e.g. abcd_1234efgh..."
                      value={settings.cloudinaryApiSecret || ''}
                      onChange={(e) => setSettings({ ...settings, cloudinaryApiSecret: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-11 py-3 text-sm text-slate-800 font-medium focus:outline-none focus:border-[#00204a] focus:bg-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiSecret(!showApiSecret)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showApiSecret ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Test Connection Button & Result */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handleTestCloudinary}
                  disabled={testingCloudinary}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-[#00204a] bg-sky-50 hover:bg-sky-100 border border-sky-200 shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw size={14} className={testingCloudinary ? 'animate-spin' : ''} />
                  <span>{testingCloudinary ? 'Testing Cloudinary Connection...' : 'Test Connection'}</span>
                </button>

                <p className="text-[11px] text-slate-400 font-medium">
                  Remember to click <strong className="text-slate-600">Save All Changes</strong> at the top to store your configuration.
                </p>
              </div>

              {cloudinaryTestResult && (
                <div className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5 ${
                  cloudinaryTestResult.success 
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-300' 
                    : 'bg-rose-50 text-rose-800 border border-rose-300'
                }`}>
                  {cloudinaryTestResult.success ? <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> : <AlertCircle size={16} className="text-rose-600 shrink-0" />}
                  <span>{cloudinaryTestResult.message}</span>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Right 1 Column: System Information & Status Sidebar */}
        <div className="space-y-6">
          
          {/* Card: Live Portal Preview Card */}
          <motion.div variants={staggerItem} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-[#00204a] flex items-center gap-2">
              <Sparkles size={18} className="text-sky-600" /> Live Resident Card Preview
            </h3>
            <p className="text-xs text-slate-500">Preview how your company header will appear on public booking links:</p>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#00204a] flex items-center justify-center text-white font-black text-base shadow-xs">
                  N
                </div>
                <div>
                  <p className="text-sm font-black text-[#00204a]">{settings.companyName}</p>
                  <p className="text-[11px] text-slate-500 font-medium">{settings.tagline}</p>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200 space-y-1 text-xs text-slate-700">
                <p>📞 Support: <span className="text-slate-900 font-bold">{settings.supportPhone}</span></p>
                <p>✉️ Email: <span className="text-sky-800 font-bold">{settings.supportEmail}</span></p>
              </div>
            </div>
          </motion.div>

          {/* Card: System Health & Capacity */}
          <motion.div variants={staggerItem} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-[#00204a] flex items-center gap-2">
              <Shield size={18} className="text-emerald-600" /> Nexus FMS System Status
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 font-medium">Technicians Active</span>
                <span className="font-extrabold text-emerald-800">{systemStatus.activeTechnicians} Staff Member{systemStatus.activeTechnicians !== 1 ? 's' : ''}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 font-medium">Daily Job Target</span>
                <span className="font-extrabold text-sky-800">~{systemStatus.dailyJobTarget} Jobs / Day</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 font-medium">Asana Pipeline Sync</span>
                <span className="font-extrabold text-amber-800">{systemStatus.pipelineColumns} Active Columns</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 font-medium">Token Security</span>
                <span className="font-extrabold text-purple-800">Crypto UUID Active</span>
              </div>
            </div>
          </motion.div>

        </div>
      </motion.div>
    </div>
  );
}

