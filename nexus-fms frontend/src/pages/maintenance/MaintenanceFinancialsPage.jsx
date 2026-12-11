import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PoundSterling, TrendingUp, TrendingDown, DollarSign, Boxes,
  Search, Filter, CheckCircle2, Clock, Wrench, FileText,
  ArrowUpRight, ArrowDownRight, Edit2, Check, X, ShieldAlert,
  Calendar, User, MapPin, Eye, AlertTriangle
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { jobService } from '../../services/jobService';
import FormModal from '../../components/modals/FormModal';
import { FormField } from '../../components/forms/FormFields';
import Toast from '../../components/common/Toast';
import { slideInBottom } from '../../utils/motionVariants';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Pagination from '../../components/common/Pagination';
import PrintableInvoice from '../../components/maintenance/PrintableInvoice';

const STAGE_BADGES = {
  'Quotes': 'bg-cyan-50 text-cyan-700 border-cyan-200',
  'READY_TO_QUOTE': 'bg-orange-50 text-orange-700 border-orange-200',
  'Ready to Quote': 'bg-orange-50 text-orange-700 border-orange-200',
  'Completed Quotes': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Jobs Waiting Booking': 'bg-amber-50 text-amber-700 border-amber-200',
  'Jobs': 'bg-blue-50 text-blue-700 border-blue-200',
  'Completed Jobs': 'bg-purple-50 text-purple-700 border-purple-200',
  'Invoiced': 'bg-rose-50 text-rose-700 border-rose-200',
  'Invoice': 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function MaintenanceFinancialsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStage, setSelectedStage] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  
  // Inline edit state for Total Job Charge (£)
  const [editingJobId, setEditingJobId] = useState(null);
  const [editChargeValue, setEditChargeValue] = useState('');
  const [savingCharge, setSavingCharge] = useState(false);

  // Material breakdown modal
  const [materialModalJob, setMaterialModalJob] = useState(null);
  const [materialModalLoading, setMaterialModalLoading] = useState(false);
  const [modalEditingCharge, setModalEditingCharge] = useState(false);
  const [modalChargeValue, setModalChargeValue] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadFinancialData = useCallback(async () => {
    try {
      const res = await jobService.getJobs();
      const allJobs = Array.isArray(res) ? res : res?.data || [];
      setJobs(allJobs);
    } catch (err) {
      showToast('⚠ Failed to load financial job data.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadFinancialData();
      setLoading(false);
    };
    init();
  }, [loadFinancialData]);

  // Start inline editing of Total Job Charge
  const startEditingCharge = (job, e) => {
    e?.stopPropagation();
    setEditingJobId(job.id);
    setEditChargeValue(job.quoteAmount !== null && job.quoteAmount !== undefined ? String(job.quoteAmount) : '0');
  };

  // Save updated Total Job Charge
  const saveJobCharge = async (jobId, e) => {
    e?.stopPropagation();
    const numVal = parseFloat(editChargeValue);
    if (isNaN(numVal) || numVal < 0) {
      showToast('Please enter a valid non-negative amount.', 'error');
      return;
    }

    setSavingCharge(true);
    try {
      await jobService.updateJobStatus(jobId, {
        quote_amount: numVal,
      });
      await loadFinancialData();
      setEditingJobId(null);
      showToast('✓ Total Job Charge updated successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to update job charge.', 'error');
    } finally {
      setSavingCharge(false);
    }
  };

  // Open material breakdown modal — fetch individual line items from completion evidence
  const openMaterialModal = async (job) => {
    setMaterialModalJob({ ...job, materials: [] });
    setMaterialModalLoading(true);
    setModalEditingCharge(false);
    setModalChargeValue(String(job.quoteAmount ?? '0'));
    try {
      const res = await jobService.getJobCompletion(job.id);
      if (res?.data) {
        setMaterialModalJob(prev => prev ? { ...prev, materials: res.data.materials || [] } : null);
      }
    } catch (_) {
      // materials stay as empty; total still shows from job.totalMaterialCost
    } finally {
      setMaterialModalLoading(false);
    }
  };

  // Save charge from inside the breakdown modal
  const saveModalCharge = async () => {
    const numVal = parseFloat(modalChargeValue);
    if (isNaN(numVal) || numVal < 0) { showToast('Please enter a valid amount.', 'error'); return; }
    setSavingCharge(true);
    try {
      await jobService.updateJobStatus(materialModalJob.id, { quote_amount: numVal });
      await loadFinancialData();
      setMaterialModalJob(prev => prev ? { ...prev, quoteAmount: numVal } : null);
      setModalEditingCharge(false);
      showToast('✓ Job charge updated!');
    } catch (err) {
      showToast(err.message || 'Failed to update charge.', 'error');
    } finally {
      setSavingCharge(false);
    }
  };

  // RBAC Access Guard: Only Office Admin
  if (user && user.roleKey !== 'office-admin') {
    return (
      <div className="p-8 max-w-xl mx-auto text-center space-y-4">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto border border-red-200">
          <ShieldAlert size={32} />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Access Restricted</h2>
        <p className="text-xs text-slate-500">
          Financial & Profit/Loss data is strictly restricted to Office Administrators.
        </p>
      </div>
    );
  }

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedStage]);

  // Filter jobs by search and stage
  const filteredJobs = jobs.filter(job => {
    const matchesSearch =
      (job.title || '').toLowerCase().includes(search.toLowerCase()) ||
      (job.jobNumber || '').toLowerCase().includes(search.toLowerCase()) ||
      (job.tenantName || '').toLowerCase().includes(search.toLowerCase()) ||
      (job.address || '').toLowerCase().includes(search.toLowerCase());

    const matchesStage = selectedStage === 'ALL' ||
      job.section === selectedStage ||
      (selectedStage === 'Invoiced' && job.section === 'Invoice') ||
      (selectedStage === 'Invoice' && job.section === 'Invoiced');
    return matchesSearch && matchesStage;
  });

  const paginatedJobs = filteredJobs.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // Calculate Financial Aggregates
  const totalRevenue = jobs.reduce((sum, j) => sum + (parseFloat(j.quoteAmount) || 0), 0);
  const totalMaterialCost = jobs.reduce((sum, j) => sum + (parseFloat(j.totalMaterialCost) || 0), 0);
  const netProfitLoss = totalRevenue - totalMaterialCost;
  const overallMargin = totalRevenue > 0 ? ((netProfitLoss / totalRevenue) * 100).toFixed(1) : '0.0';
  const completedJobsCount = jobs.filter(j => ['Completed Jobs', 'Invoiced', 'Invoice'].includes(j.section)).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto text-slate-800">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#00204a] tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center font-black">
              £
            </span>
            <span>Admin Financials & Profit / Loss Tracking</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Monitor real-time Revenue, Material Costs, Profit/Loss, and Margins across all work orders
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-emerald-500" />
            <span>Formula: Profit = Revenue − Material Cost</span>
          </span>
        </div>
      </div>

      {/* ── Financial KPI Cards ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <motion.div
          variants={slideInBottom}
          initial="hidden"
          animate="visible"
          custom={0}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-start justify-between"
        >
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Revenue</p>
            <h3 className="text-2xl font-black text-[#00204a] mt-1.5">
              £{totalRevenue.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] font-semibold text-slate-500 mt-1 flex items-center gap-1">
              Sum of Total Job Charges
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 font-bold text-lg">
            £
          </div>
        </motion.div>

        {/* Total Material Cost */}
        <motion.div
          variants={slideInBottom}
          initial="hidden"
          animate="visible"
          custom={1}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-start justify-between"
        >
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Material Cost</p>
            <h3 className="text-2xl font-black text-amber-600 mt-1.5">
              £{totalMaterialCost.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] font-semibold text-slate-500 mt-1 flex items-center gap-1">
              <Boxes size={12} className="text-amber-500" />
              Logged parts & supplies
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 font-bold text-lg">
            <Boxes size={20} />
          </div>
        </motion.div>

        {/* Net Profit / Loss */}
        <motion.div
          variants={slideInBottom}
          initial="hidden"
          animate="visible"
          custom={2}
          className={`bg-white border rounded-2xl p-5 shadow-sm flex items-start justify-between ${
            netProfitLoss >= 0 ? 'border-emerald-200' : 'border-red-200'
          }`}
        >
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Net Profit / Loss</p>
            <h3 className={`text-2xl font-black mt-1.5 flex items-center gap-1 ${
              netProfitLoss >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}>
              {netProfitLoss >= 0 ? '+' : '-'}£{Math.abs(netProfitLoss).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <p className={`text-[11px] font-semibold mt-1 flex items-center gap-1 ${
              netProfitLoss >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}>
              {netProfitLoss >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {netProfitLoss >= 0 ? 'Profitable operation' : 'Cost exceeds revenue'}
            </p>
          </div>
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center font-bold ${
            netProfitLoss >= 0
              ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
              : 'bg-red-50 border-red-200 text-red-600'
          }`}>
            {netProfitLoss >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
          </div>
        </motion.div>

        {/* Overall Profit Margin */}
        <motion.div
          variants={slideInBottom}
          initial="hidden"
          animate="visible"
          custom={3}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-start justify-between"
        >
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Profit Margin</p>
            <h3 className="text-2xl font-black text-[#00204a] mt-1.5">
              {overallMargin}%
            </h3>
            <p className="text-[11px] font-semibold text-slate-500 mt-1">
              {completedJobsCount} completed/invoiced jobs logged
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600 font-bold text-sm">
            %
          </div>
        </motion.div>
      </div>

      {/* ── Search & Filter Controls ──────────────────────────────────────── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by Job ID, Resident, Title..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white"
          />
        </div>

        {/* Stage Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: 'All Stages' },
            { id: 'Quotes', label: 'Quotes' },
            { id: 'Jobs Waiting Booking', label: 'Waiting Booking' },
            { id: 'Jobs', label: 'Booked Jobs' },
            { id: 'Completed Jobs', label: 'Completed Jobs' },
            { id: 'Invoiced', label: 'Invoiced' },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedStage(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedStage === tab.id
                  ? 'bg-[#00204a] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Financial Work Orders Table ───────────────────────────────────── */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner message="Loading financial data & revenue breakdown..." />
        ) : filteredJobs.length === 0 ? (
          <div className="p-16 text-center text-slate-400">
            <span className="text-4xl">💷</span>
            <p className="font-bold text-slate-700 text-base mt-2">No work orders match the criteria.</p>
            <p className="text-xs text-slate-400 mt-1">Try resetting the stage filter or search term.</p>
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600 uppercase tracking-wider">
                  <th className="p-4">Job ID & Details</th>
                  <th className="p-4">Resident & Address</th>
                  <th className="p-4">Stage</th>
                  <th className="p-4">Total Job Charge (£)</th>
                  <th className="p-4">Material Cost (£)</th>
                  <th className="p-4">Profit / Loss (£)</th>
                  <th className="p-4">Margin (%)</th>
                  <th className="p-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedJobs.map(job => {
                  const revenue = parseFloat(job.quoteAmount) || 0;
                  const materialCost = parseFloat(job.totalMaterialCost) || 0;
                  const profitLoss = revenue - materialCost;
                  const margin = revenue > 0 ? ((profitLoss / revenue) * 100).toFixed(1) : (revenue === 0 && materialCost === 0 ? '0.0' : '-100.0');
                  const isEditing = editingJobId === job.id;

                  return (
                    <tr key={job.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Job ID & Title */}
                      <td className="p-4">
                        <div className="font-black text-[#00204a] text-sm">{job.jobNumber}</div>
                        <div className="font-bold text-slate-700 truncate max-w-[200px]">{job.title}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{job.durationHours}h required</div>
                      </td>

                      {/* Resident & Address */}
                      <td className="p-4 space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800">
                          <User size={12} className="text-slate-400 flex-shrink-0" />
                          <span className="truncate max-w-[180px]">{job.tenantName || 'Resident'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                          <MapPin size={12} className="text-slate-400 flex-shrink-0" />
                          <span className="truncate max-w-[180px]">{job.address || '—'}</span>
                        </div>
                      </td>

                      {/* Stage Badge */}
                      <td className="p-4">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                          STAGE_BADGES[job.section] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}>
                          {job.section}
                        </span>
                      </td>

                      {/* Total Job Charge (£) — Editable by Admin */}
                      <td className="p-4">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-500">£</span>
                            <input
                              type="number"
                              step="0.01"
                              value={editChargeValue}
                              onChange={e => setEditChargeValue(e.target.value)}
                              className="w-24 bg-white border border-[#00204a] rounded-lg px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={(e) => saveJobCharge(job.id, e)}
                              disabled={savingCharge}
                              className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                              title="Save Charge"
                            >
                              <Check size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingJobId(null)}
                              className="p-1 rounded-lg bg-slate-200 text-slate-600 hover:bg-slate-300 transition-colors cursor-pointer"
                              title="Cancel"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 group">
                            <span className="font-black text-sm text-slate-900">
                              £{revenue.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => startEditingCharge(job, e)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-[#00204a] cursor-pointer p-0.5"
                              title="Edit Total Job Charge"
                            >
                              <Edit2 size={12} />
                            </button>
                          </div>
                        )}
                        <span className="text-[10px] text-slate-400 block font-medium">Revenue</span>
                      </td>

                      {/* Material Cost (£) */}
                      <td className="p-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-black text-sm text-amber-700">
                            £{materialCost.toFixed(2)}
                          </span>
                          {materialCost > 0 && (
                            <button
                              type="button"
                              onClick={() => openMaterialModal(job)}
                              className="text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
                              title="View Material Breakdown"
                            >
                              {job.materials?.length || 1} parts
                            </button>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 block font-medium">Supplies & parts</span>
                      </td>

                      {/* Profit / Loss (£) */}
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-black text-xs border ${
                          profitLoss >= 0
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}>
                          {profitLoss >= 0 ? '+' : '-'}£{Math.abs(profitLoss).toFixed(2)}
                        </span>
                      </td>

                      {/* Margin (%) */}
                      <td className="p-4">
                        <div className="font-black text-slate-900 text-xs">
                          {revenue > 0 ? `${margin}%` : '—'}
                        </div>
                        {revenue > 0 && (
                          <div className="w-16 bg-slate-100 rounded-full h-1.5 mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                parseFloat(margin) >= 50
                                  ? 'bg-emerald-500'
                                  : parseFloat(margin) >= 20
                                  ? 'bg-blue-500'
                                  : parseFloat(margin) >= 0
                                  ? 'bg-amber-500'
                                  : 'bg-red-500'
                              }`}
                              style={{ width: `${Math.max(0, Math.min(100, parseFloat(margin)))}%` }}
                            />
                          </div>
                        )}
                      </td>

                      {/* Action Details */}
                      <td className="p-4 text-right">
                        {materialCost > 0 ? (
                          <button
                            type="button"
                            onClick={() => openMaterialModal(job)}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <Eye size={12} />
                            <span>Breakdown</span>
                          </button>
                        ) : (
                          <span className="text-slate-300 text-xs italic">No parts</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredJobs.length > 0 && (
            <div className="p-4 border-t border-slate-100 bg-slate-50/50">
              <Pagination
                currentPage={currentPage}
                totalItems={filteredJobs.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          )}
          </>
        )}
      </div>

      {/* ── Material Cost Breakdown Modal ─────────────────────────────────── */}
      <FormModal
        isOpen={!!materialModalJob}
        onClose={() => { setMaterialModalJob(null); setModalEditingCharge(false); }}
        title={`Material Costs Breakdown: ${materialModalJob?.jobNumber || ''}`}
      >
        {materialModalJob && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <h4 className="font-extrabold text-sm text-slate-900">{materialModalJob.title}</h4>
              <p className="text-slate-500 font-medium">Resident: {materialModalJob.tenantName} • {materialModalJob.address}</p>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="p-3">Material / Item</th>
                    <th className="p-3 text-center">Quantity</th>
                    <th className="p-3 text-right">Unit Cost (£)</th>
                    <th className="p-3 text-right">Total (£)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {materialModalLoading ? (
                    <tr>
                      <td colSpan="4" className="p-4 text-center text-slate-400 font-medium">
                        <span className="inline-flex items-center gap-2"><svg className="animate-spin w-4 h-4 text-amber-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg> Loading materials...</span>
                      </td>
                    </tr>
                  ) : materialModalJob.materials && materialModalJob.materials.length > 0 ? (
                    materialModalJob.materials.map((m, idx) => (
                      <tr key={m.id || idx} className="hover:bg-slate-50">
                        <td className="p-3 font-semibold text-slate-800">
                          {m.materialName || m.itemName || m.item_name || 'Material Item'}
                        </td>
                        <td className="p-3 text-center font-bold text-slate-700">
                          {m.quantity}
                        </td>
                        <td className="p-3 text-right text-slate-600 font-medium">
                          £{parseFloat(m.unitCost || m.unit_cost || 0).toFixed(2)}
                        </td>
                        <td className="p-3 text-right font-black text-amber-700">
                          £{parseFloat(m.totalCost || m.total_cost || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="p-4 text-center text-slate-400 font-medium italic">
                        No individual line items found. Total cost logged as a single entry.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 font-bold border-t border-slate-200">
                    <td colSpan="3" className="p-3 text-right text-slate-700 font-black">
                      Total Material Cost:
                    </td>
                    <td className="p-3 text-right font-black text-amber-700 text-sm">
                      £{parseFloat(materialModalJob.totalMaterialCost || 0).toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Financial Summary Box with Edit Charge */}
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
              <div className="flex justify-between items-center text-emerald-900 font-extrabold text-sm">
                <span>Job Revenue (Charge):</span>
                {modalEditingCharge ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-emerald-800 font-bold">£</span>
                    <input
                      type="number" step="0.01" min="0"
                      value={modalChargeValue}
                      onChange={e => setModalChargeValue(e.target.value)}
                      className="w-24 bg-white border-2 border-emerald-400 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none"
                      autoFocus
                    />
                    <button onClick={saveModalCharge} disabled={savingCharge}
                      className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 transition-colors">
                      {savingCharge ? '...' : 'Save'}
                    </button>
                    <button onClick={() => setModalEditingCharge(false)}
                      className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[10px] font-bold hover:bg-slate-300 transition-colors">
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span>£{(parseFloat(materialModalJob.quoteAmount) || 0).toFixed(2)}</span>
                    <button
                      onClick={() => { setModalEditingCharge(true); setModalChargeValue(String(materialModalJob.quoteAmount ?? '0')); }}
                      className="p-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-700 transition-colors" title="Edit Job Charge">
                      <Edit2 size={12} />
                    </button>
                  </div>
                )}
              </div>
              <div className="flex justify-between items-center text-amber-800 font-semibold text-xs">
                <span>Less Material Cost:</span>
                <span>- £{(parseFloat(materialModalJob.totalMaterialCost) || 0).toFixed(2)}</span>
              </div>
              <div className="border-t border-emerald-200 pt-2 flex justify-between items-center text-emerald-900 font-black text-sm">
                <span>Net Job Profit:</span>
                <span>
                  £{((parseFloat(modalEditingCharge ? modalChargeValue : materialModalJob.quoteAmount) || 0) - (parseFloat(materialModalJob.totalMaterialCost) || 0)).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <FileText size={13} /> Print / Export Invoice
              </button>
            </div>
          </div>
        )}
      </FormModal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Standalone 1-Page Printable Invoice Target */}
      <PrintableInvoice job={materialModalJob} />
    </div>
  );
}
