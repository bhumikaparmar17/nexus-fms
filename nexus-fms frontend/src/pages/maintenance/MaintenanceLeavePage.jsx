import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  RefreshCw,
  AlertCircle,
  Users,
  Save,
  Trash2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { leaveService } from '../../services/leaveService';

function getTodayStr() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatDateUK(val) {
  if (!val) return '—';
  const raw = String(val).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const [y, m, d] = raw.split('-');
  return `${d}/${m}/${y}`;
}

function previewLeaveDays(startStr, endStr) {
  if (!startStr || !endStr || endStr < startStr) return 0;
  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);
  const curr = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));
  let total = 0;
  let weekdays = 0;
  while (curr <= end && total < 366) {
    total++;
    const dow = curr.getUTCDay();
    if (dow !== 0 && dow !== 6) weekdays++;
    curr.setUTCDate(curr.getUTCDate() + 1);
  }
  return weekdays > 0 ? weekdays : total;
}

const STATUS_BADGES = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  CANCELLED: 'bg-slate-100 text-slate-500 border-slate-200',
};

export default function MaintenanceLeavePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'OFFICE_ADMIN' || user?.role === 'SUPER_ADMIN' || user?.roleKey === 'office-admin';

  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [activeTab, setActiveTab] = useState(isAdmin ? 'approvals' : 'my-leave');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [migrationPending, setMigrationPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Staff self-service state
  const [mySummary, setMySummary] = useState(null);
  const [startDate, setStartDate] = useState(getTodayStr());
  const [endDate, setEndDate] = useState(getTodayStr());
  const [reason, setReason] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  // Admin state
  const [adminRequests, setAdminRequests] = useState([]);
  const [staffBalances, setStaffBalances] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [reviewNotesMap, setReviewNotesMap] = useState({});
  const [reviewingId, setReviewingId] = useState(null);
  const [allowanceDrafts, setAllowanceDrafts] = useState({});
  const [savingAllowanceId, setSavingAllowanceId] = useState(null);

  const loadLeaveData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setErrorMsg('');

    try {
      if (isAdmin) {
        const [adminRes, myRes] = await Promise.all([
          leaveService.getAdminOverview(selectedYear, 'ALL'),
          leaveService.getMySummary(selectedYear).catch(() => null),
        ]);
        setMigrationPending(false);
        const overview = adminRes?.data || {};
        setAdminRequests(Array.isArray(overview.requests) ? overview.requests : []);
        const balances = Array.isArray(overview.staffBalances) ? overview.staffBalances : [];
        setStaffBalances(balances);
        const nextDrafts = {};
        balances.forEach((b) => {
          nextDrafts[b.staffId] = String(b.allowanceDays);
        });
        setAllowanceDrafts(nextDrafts);
        if (myRes?.data) setMySummary(myRes.data);
      } else {
        const myRes = await leaveService.getMySummary(selectedYear);
        setMigrationPending(false);
        setMySummary(myRes?.data || null);
      }
    } catch (err) {
      if (err?.response?.data?.migrationRequired) {
        setMigrationPending(true);
      } else {
        setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to load annual leave data.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin, selectedYear]);

  useEffect(() => {
    loadLeaveData(false);
  }, [loadLeaveData]);

  const estimatedDays = useMemo(() => previewLeaveDays(startDate, endDate), [startDate, endDate]);

  const filteredAdminRequests = useMemo(() => {
    if (statusFilter === 'ALL') return adminRequests;
    return adminRequests.filter((r) => r.status === statusFilter);
  }, [adminRequests, statusFilter]);

  const pendingCount = useMemo(
    () => adminRequests.filter((r) => r.status === 'PENDING').length,
    [adminRequests]
  );

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!startDate || !endDate) {
      setErrorMsg('Please select both Start Date and End Date.');
      return;
    }
    if (endDate < startDate) {
      setErrorMsg('End date cannot be earlier than start date.');
      return;
    }

    setSubmittingRequest(true);
    try {
      await leaveService.createRequest({
        startDate,
        endDate,
        reason: reason.trim(),
      });
      setSuccessMsg('Annual leave request submitted and sent to Admin for approval.');
      setReason('');
      await loadLeaveData(true);
    } catch (err) {
      if (err?.response?.data?.migrationRequired) {
        setMigrationPending(true);
      } else {
        setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to submit leave request.');
      }
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleCancelRequest = async (id) => {
    setCancellingId(id);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await leaveService.cancelRequest(id);
      setSuccessMsg('Leave request cancelled.');
      await loadLeaveData(true);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to cancel leave request.');
    } finally {
      setCancellingId(null);
    }
  };

  const handleReviewDecision = async (reqId, decision) => {
    setReviewingId(reqId);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const note = (reviewNotesMap[reqId] || '').trim();
      await leaveService.reviewRequest(reqId, decision, note);
      setSuccessMsg(`Leave request ${decision.toLowerCase()} successfully.`);
      setReviewNotesMap((prev) => ({ ...prev, [reqId]: '' }));
      await loadLeaveData(true);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err?.message || `Failed to ${decision.toLowerCase()} request.`);
    } finally {
      setReviewingId(null);
    }
  };

  const handleSaveAllowance = async (staffId) => {
    const val = Number(allowanceDrafts[staffId]);
    if (Number.isNaN(val) || val < 0 || val > 365) {
      setErrorMsg('Please enter a valid annual leave allowance between 0 and 365 days.');
      return;
    }
    setSavingAllowanceId(staffId);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await leaveService.updateAllowance(staffId, val, selectedYear);
      setSuccessMsg('Annual leave allowance updated.');
      await loadLeaveData(true);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to update leave allowance.');
    } finally {
      setSavingAllowanceId(null);
    }
  };

  const yearOptions = [currentYear - 1, currentYear, currentYear + 1];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#00204a] text-white flex items-center justify-center shadow-sm">
              <CalendarDays size={20} />
            </span>
            <span>Annual Leave</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            {isAdmin
              ? 'Allocate annual leave allowances, track staff balances, and approve or reject leave requests.'
              : 'View your available annual leave balance, submit leave requests, and track Admin approvals.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 focus:outline-none focus:border-[#00204a]"
          >
            {yearOptions.map((yr) => (
              <option key={yr} value={yr}>Year {yr}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadLeaveData(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Migration Pending Notice (Safe zero-DB-change guard) */}
      {migrationPending && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3">
          <ShieldAlert size={20} className="text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-extrabold text-sm">Annual Leave Database Migration Pending</p>
            <p className="font-medium text-amber-900">
              The Annual Leave frontend and backend APIs are ready, but the database tables have not been created yet to protect live production data.
              When approved, run <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono text-[11px]">nexus-fms backend/scripts/migrate-annual-leave.sql</code> after taking a database backup.
            </p>
          </div>
        </div>
      )}

      {/* Alerts */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><AlertCircle size={15} /> {errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')} className="text-red-500 hover:text-red-700 cursor-pointer"><X size={14} /></button>
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><CheckCircle2 size={15} /> {successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-emerald-600 hover:text-emerald-800 cursor-pointer"><X size={14} /></button>
        </div>
      )}

      {/* Admin Tabs */}
      {isAdmin && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('approvals')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'approvals' ? 'bg-[#00204a] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Clock size={14} />
            <span>Approval Queue</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-amber-950">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('allowances')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'allowances' ? 'bg-[#00204a] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Users size={14} />
            <span>Staff Allowances ({staffBalances.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('my-leave')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'my-leave' ? 'bg-[#00204a] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <CalendarDays size={14} />
            <span>My Leave</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-2 text-slate-400">
          <div className="w-7 h-7 rounded-full border-2 border-slate-200 border-t-[#00204a] animate-spin" />
          <span className="text-xs font-semibold">Loading annual leave...</span>
        </div>
      ) : (
        <>
          {/* ADMIN TAB 1: APPROVAL QUEUE */}
          {isAdmin && activeTab === 'approvals' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-sm font-extrabold text-slate-900">Staff Leave Requests ({selectedYear})</h2>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        statusFilter === st ? 'bg-[#00204a] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {filteredAdminRequests.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500 font-medium">
                  No leave requests found for {selectedYear}.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredAdminRequests.map((req) => {
                    const isPending = req.status === 'PENDING';
                    const isBusy = reviewingId === req.id;
                    return (
                      <div key={req.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-sm text-slate-900">{req.staffName}</span>
                            {req.staffCode && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">{req.staffCode}</span>
                            )}
                            <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${STATUS_BADGES[req.status] || STATUS_BADGES.PENDING}`}>
                              {req.status}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-[#00204a]">
                            {formatDateUK(req.startDate)} → {formatDateUK(req.endDate)} ({req.daysRequested} {req.daysRequested === 1 ? 'day' : 'days'})
                          </p>
                          {req.reason && (
                            <p className="text-xs text-slate-600 font-medium">Reason: {req.reason}</p>
                          )}
                          {req.reviewNotes && (
                            <p className="text-[11px] text-slate-500 italic">
                              Admin note: {req.reviewNotes} {req.reviewedByName ? `— ${req.reviewedByName}` : ''}
                            </p>
                          )}
                        </div>

                        {isPending && (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                            <input
                              type="text"
                              value={reviewNotesMap[req.id] || ''}
                              onChange={(e) => setReviewNotesMap((prev) => ({ ...prev, [req.id]: e.target.value }))}
                              placeholder="Optional note..."
                              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReviewDecision(req.id, 'APPROVED')}
                              className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-1"
                            >
                              <CheckCircle2 size={14} /> Approve
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReviewDecision(req.id, 'REJECTED')}
                              className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-1"
                            >
                              <XCircle size={14} /> Reject
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ADMIN TAB 2: STAFF LEAVE ALLOWANCES */}
          {isAdmin && activeTab === 'allowances' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <h2 className="text-sm font-extrabold text-slate-900">Staff Annual Leave Allowances ({selectedYear})</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Set each staff member&apos;s annual leave quota. Approved requests deduct automatically from their remaining balance.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Staff Member</th>
                      <th className="py-3 px-4">Allocated Days</th>
                      <th className="py-3 px-4">Approved Used</th>
                      <th className="py-3 px-4">Pending</th>
                      <th className="py-3 px-4">Remaining Balance</th>
                      <th className="py-3 px-4 text-right">Update Allowance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {staffBalances.map((s) => (
                      <tr key={s.staffId} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">{s.staffName}</p>
                          <p className="text-[10px] text-slate-400">{s.staffCode} • {s.roleTitle}</p>
                        </td>
                        <td className="py-3 px-4 font-extrabold text-slate-800">{s.allowanceDays} days</td>
                        <td className="py-3 px-4 font-bold text-emerald-700">{s.approvedDays} days</td>
                        <td className="py-3 px-4 font-bold text-amber-700">{s.pendingDays} days</td>
                        <td className="py-3 px-4">
                          <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-900 border border-sky-200 font-extrabold">
                            {s.remainingDays} days left
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <input
                              type="number"
                              min="0"
                              max="365"
                              step="0.5"
                              value={allowanceDrafts[s.staffId] ?? String(s.allowanceDays)}
                              onChange={(e) => setAllowanceDrafts((prev) => ({ ...prev, [s.staffId]: e.target.value }))}
                              className="w-20 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#00204a]"
                            />
                            <button
                              type="button"
                              disabled={savingAllowanceId === s.staffId}
                              onClick={() => handleSaveAllowance(s.staffId)}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] disabled:opacity-50 cursor-pointer inline-flex items-center gap-1"
                            >
                              <Save size={12} /> {savingAllowanceId === s.staffId ? 'Saving...' : 'Save'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STAFF SELF-SERVICE VIEW (OR ADMIN "MY LEAVE" TAB) */}
          {(!isAdmin || activeTab === 'my-leave') && (
            <div className="space-y-6">
              {/* Balance KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Annual Allowance</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">{mySummary?.allowanceDays ?? 28} <span className="text-xs font-semibold text-slate-400">days</span></p>
                </div>
                <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-2xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Approved Used</p>
                  <p className="text-2xl font-extrabold text-emerald-700 mt-1">{mySummary?.approvedDays ?? 0} <span className="text-xs font-semibold text-emerald-500">days</span></p>
                </div>
                <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-2xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Pending Approval</p>
                  <p className="text-2xl font-extrabold text-amber-800 mt-1">{mySummary?.pendingDays ?? 0} <span className="text-xs font-semibold text-amber-600">days</span></p>
                </div>
                <div className="bg-white rounded-2xl border border-sky-200/80 p-4 shadow-2xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">Remaining Balance</p>
                  <p className="text-2xl font-extrabold text-[#00204a] mt-1">{mySummary?.remainingDays ?? 28} <span className="text-xs font-semibold text-sky-600">days</span></p>
                </div>
              </div>

              {/* Request Annual Leave Form */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-4">
                  <Plus size={16} className="text-[#00204a]" />
                  Request Annual Leave
                </h2>
                <form onSubmit={handleSubmitRequest} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Start Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        if (endDate && e.target.value > endDate) setEndDate(e.target.value);
                      }}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      End Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      min={startDate}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Reason / Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g. Family holiday"
                      className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
                    />
                  </div>
                  <div className="md:col-span-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <span className="text-xs font-bold text-slate-600">
                      Estimated Leave Days: <strong className="text-[#00204a]">{estimatedDays} {estimatedDays === 1 ? 'day' : 'days'}</strong>
                      {mySummary && estimatedDays > mySummary.availableAfterPending && (
                        <span className="ml-2 text-red-600">(Exceeds available balance of {mySummary.availableAfterPending} days)</span>
                      )}
                    </span>
                    <button
                      type="submit"
                      disabled={submittingRequest || migrationPending || estimatedDays <= 0}
                      className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <CalendarDays size={14} />
                      <span>{submittingRequest ? 'Submitting...' : 'Submit Leave Request'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* My Leave Requests History */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                <div className="p-4 border-b border-slate-100">
                  <h2 className="text-sm font-extrabold text-slate-900">My Leave Requests ({selectedYear})</h2>
                </div>
                {!mySummary?.requests || mySummary.requests.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500 font-medium">
                    You have not submitted any leave requests for {selectedYear}.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                          <th className="py-3 px-4">Dates</th>
                          <th className="py-3 px-4">Days</th>
                          <th className="py-3 px-4">Reason</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Admin Note</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {mySummary.requests.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                              {formatDateUK(r.startDate)} → {formatDateUK(r.endDate)}
                            </td>
                            <td className="py-3 px-4 font-extrabold text-[#00204a]">{r.daysRequested}</td>
                            <td className="py-3 px-4 text-slate-600">{r.reason || '—'}</td>
                            <td className="py-3 px-4">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${STATUS_BADGES[r.status] || STATUS_BADGES.PENDING}`}>
                                {r.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-500 italic">{r.reviewNotes || '—'}</td>
                            <td className="py-3 px-4 text-right">
                              {r.status === 'PENDING' ? (
                                <button
                                  type="button"
                                  disabled={cancellingId === r.id}
                                  onClick={() => handleCancelRequest(r.id)}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 disabled:opacity-50 cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Trash2 size={12} /> {cancellingId === r.id ? 'Cancelling...' : 'Cancel'}
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
