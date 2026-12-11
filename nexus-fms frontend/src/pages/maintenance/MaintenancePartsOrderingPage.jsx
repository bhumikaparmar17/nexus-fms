import { useState, useEffect, useMemo } from 'react';
import {
  Package,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  RefreshCw,
  PoundSterling,
  Calendar,
  AlertCircle,
  Truck,
  X,
} from 'lucide-react';
import { partsOrderService } from '../../services/partsOrderService';
import { jobService } from '../../services/jobService';

function getTodayStr() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatDateDisplay(val) {
  if (!val) return '—';
  const raw = String(val).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return String(val);
  const [y, m, d] = raw.split('-');
  return `${d}/${m}/${y}`;
}

function formatGBP(val) {
  const num = Number(val);
  if (Number.isNaN(num)) return '£0.00';
  return `£${num.toFixed(2)}`;
}

export default function MaintenancePartsOrderingPage() {
  const [orders, setOrders] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Create form state (all 5 mandatory fields)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [itemName, setItemName] = useState('');
  const [workOrderId, setWorkOrderId] = useState('');
  const [jobSearch, setJobSearch] = useState('');
  const [dateOrdered, setDateOrdered] = useState(getTodayStr());
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [price, setPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Row status toggle loading state
  const [updatingId, setUpdatingId] = useState(null);

  const loadData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMsg('');

    try {
      const [ordersRes, jobsRes] = await Promise.all([
        partsOrderService.getPartsOrders(),
        jobService.getJobs().catch(() => ({ data: [] })),
      ]);
      setOrders(Array.isArray(ordersRes?.data) ? ordersRes.data : []);
      setJobs(Array.isArray(jobsRes?.data) ? jobsRes.data : []);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to load parts orders.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, []);

  const filteredJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    if (!q) return jobs.slice(0, 150);
    return jobs
      .filter((j) => {
        const hay = `${j.jobNumber || ''} ${j.id || ''} ${j.title || ''} ${j.address || ''} ${j.propertyAddress || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 150);
  }, [jobs, jobSearch]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'ALL' && order.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        order.itemName,
        order.jobNumber,
        order.jobTitle,
        order.propertyAddress,
        order.orderedByName,
        order.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [orders, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const orderedCount = orders.filter((o) => o.status === 'Item Ordered').length;
    const deliveredCount = orders.filter((o) => o.status === 'Item Delivered').length;
    const totalValue = orders.reduce((acc, o) => acc + (Number(o.price) || 0), 0);
    return {
      total: orders.length,
      orderedCount,
      deliveredCount,
      totalValue,
    };
  }, [orders]);

  const resetForm = () => {
    setItemName('');
    setWorkOrderId('');
    setJobSearch('');
    setDateOrdered(getTodayStr());
    setExpectedDeliveryDate('');
    setPrice('');
    setFormError('');
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');

    const trimmedItem = itemName.trim();
    const numericPrice = Number(price);

    if (!trimmedItem) {
      setFormError('Item name is required.');
      return;
    }
    if (!workOrderId) {
      setFormError('Job reference is required.');
      return;
    }
    if (!dateOrdered) {
      setFormError('Date ordered is required.');
      return;
    }
    if (!expectedDeliveryDate) {
      setFormError('Expected delivery date is required.');
      return;
    }
    if (price === '' || Number.isNaN(numericPrice) || numericPrice < 0) {
      setFormError('Valid price (£) is required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await partsOrderService.createPartsOrder({
        workOrderId: Number(workOrderId),
        itemName: trimmedItem,
        dateOrdered,
        expectedDeliveryDate,
        price: numericPrice,
      });

      if (res?.data) {
        setOrders((prev) => [res.data, ...prev]);
      } else {
        await loadData(true);
      }

      setSuccessMsg(`Part "${trimmedItem}" logged as Item Ordered.`);
      resetForm();
      setShowCreateForm(false);
    } catch (err) {
      setFormError(err?.response?.data?.message || err?.message || 'Failed to create parts order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (order) => {
    const nextStatus = order.status === 'Item Delivered' ? 'Item Ordered' : 'Item Delivered';
    setUpdatingId(order.id);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await partsOrderService.updatePartsOrderStatus(order.id, nextStatus);
      setOrders((prev) =>
        prev.map((item) => (item.id === order.id ? { ...item, status: nextStatus } : item))
      );
      setSuccessMsg(`"${order.itemName}" marked as ${nextStatus}.`);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to update part status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const todayStr = getTodayStr();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#00204a] text-white flex items-center justify-center shadow-sm">
              <Package size={20} />
            </span>
            <span>Parts Ordering</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Track parts ordered per work order, expected delivery dates, costs, and delivery status.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowCreateForm((prev) => !prev);
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
          >
            {showCreateForm ? <X size={15} /> : <Plus size={15} />}
            <span>{showCreateForm ? 'Close Form' : 'Order New Part'}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Parts</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1">
            <Clock size={12} /> Item Ordered
          </p>
          <p className="text-2xl font-extrabold text-amber-800 mt-1">{stats.orderedCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
            <CheckCircle2 size={12} /> Item Delivered
          </p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.deliveredCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <PoundSterling size={12} /> Total Value
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{formatGBP(stats.totalValue)}</p>
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle size={15} /> {errorMsg}
          </span>
          <button type="button" onClick={() => setErrorMsg('')} className="text-red-500 hover:text-red-700 cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} /> {successMsg}
          </span>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-emerald-600 hover:text-emerald-800 cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Order New Part Form (All 5 Mandatory Fields) */}
      {showCreateForm && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Truck size={16} className="text-[#00204a]" />
                Log New Part Order
              </h2>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                All 5 fields marked with * are mandatory. Order starts with status <strong className="text-amber-700">Item Ordered</strong>.
              </p>
            </div>
          </div>

          {formError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle size={14} />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleCreateOrder} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* 1. Item Name */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Item Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Worcester Bosch Diverter Valve"
                className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
              />
            </div>

            {/* 2. Job Reference */}
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Job Reference <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={jobSearch}
                  onChange={(e) => setJobSearch(e.target.value)}
                  placeholder="Filter jobs by #, title, address..."
                  className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
                />
                <select
                  required
                  value={workOrderId}
                  onChange={(e) => setWorkOrderId(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
                >
                  <option value="">-- Select Work Order ({filteredJobs.length}) --</option>
                  {filteredJobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      #{j.jobNumber || j.id} — {j.title || 'Work Order'}
                      {j.address || j.propertyAddress ? ` (${j.address || j.propertyAddress})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Date Ordered */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Date Ordered <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={dateOrdered}
                onChange={(e) => setDateOrdered(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
              />
            </div>

            {/* 4. Expected Delivery Date */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Expected Delivery Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
              />
            </div>

            {/* 5. Price (£) */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Price (£) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
              />
            </div>

            <div className="md:col-span-2 lg:col-span-3 flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowCreateForm(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 shadow-sm"
              >
                <Package size={14} />
                <span>{submitting ? 'Saving...' : 'Save Part Order'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Status Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by item name, job #, address, or staff..."
              className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00204a]"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {['ALL', 'Item Ordered', 'Item Delivered'].map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#00204a] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab === 'ALL' ? `All (${orders.length})` : tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Parts Orders Table */}
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-2 text-slate-400">
            <div className="w-7 h-7 rounded-full border-2 border-slate-200 border-t-[#00204a] animate-spin" />
            <span className="text-xs font-semibold">Loading parts orders...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <Package size={32} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-700">No parts orders found</p>
            <p className="text-xs text-slate-500 mt-1">
              Click &ldquo;Order New Part&rdquo; above to log a part order for a work order.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Item Name</th>
                  <th className="py-3 px-4">Job Reference</th>
                  <th className="py-3 px-4">Date Ordered</th>
                  <th className="py-3 px-4">Expected Delivery</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const isDelivered = order.status === 'Item Delivered';
                  const expStr = order.expectedDeliveryDate ? String(order.expectedDeliveryDate).slice(0, 10) : '';
                  const isOverdue = !isDelivered && expStr && expStr < todayStr;
                  const isUpdating = updatingId === order.id;

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{order.itemName}</p>
                        {order.orderedByName && (
                          <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                            Ordered by {order.orderedByName}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-[#00204a]">
                            #{order.jobNumber || order.workOrderId}
                          </span>
                          {order.pipelineStage && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                              {order.pipelineStage}
                            </span>
                          )}
                        </div>
                        {order.jobTitle && (
                          <p className="text-[11px] font-semibold text-slate-700 mt-0.5 line-clamp-1">
                            {order.jobTitle}
                          </p>
                        )}
                        {order.propertyAddress && (
                          <p className="text-[10px] text-slate-400 line-clamp-1">{order.propertyAddress}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} className="text-slate-400" />
                          {formatDateDisplay(order.dateOrdered)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold whitespace-nowrap">
                        <span className={isOverdue ? 'text-red-600 font-extrabold' : 'text-slate-700'}>
                          {formatDateDisplay(order.expectedDeliveryDate)}
                        </span>
                        {isOverdue && (
                          <span className="block text-[10px] font-bold text-red-500">Overdue</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                        {formatGBP(order.price)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${
                            isDelivered
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {isDelivered ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleToggleStatus(order)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                            isDelivered
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                          }`}
                        >
                          {isUpdating
                            ? 'Updating...'
                            : isDelivered
                              ? 'Mark Item Ordered'
                              : 'Mark Item Delivered'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
