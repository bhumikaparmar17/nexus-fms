import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Camera, Copy, ExternalLink, Check, MessageSquare, Mail,
  Clock, Shield, User, MapPin, Sparkles, Image as ImageIcon,
  CheckCircle2, AlertCircle, Eye, Trash2, Calendar
} from 'lucide-react';
import { quoteService } from '../../services/quoteService';
import { tenantService } from '../../services/tenantService';
import FormModal from '../../components/modals/FormModal';
import { FormField, SelectField } from '../../components/forms/FormFields';
import { slideInBottom } from '../../utils/motionVariants';
import { resolveMediaUrl } from '../../utils/mediaResolver';

import LoadingSpinner from '../../components/common/LoadingSpinner';
import Pagination from '../../components/common/Pagination';

const EXPIRY_OPTIONS = [
  { value: '1', label: '1 Day' },
  { value: '3', label: '3 Days' },
  { value: '7', label: '7 Days (Recommended)' },
  { value: '14', label: '14 Days' },
  { value: '30', label: '30 Days' },
];

const MAX_PHOTOS_OPTIONS = [
  { value: '3', label: '3 Photos' },
  { value: '5', label: '5 Photos (Default)' },
  { value: '8', label: '8 Photos' },
  { value: '10', label: '10 Photos (Max)' },
];

export default function MaintenanceQuoteRequestPage() {
  const [tenants, setTenants] = useState([]);
  const [requests, setRequests] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadQuoteData = async () => {
      setLoading(true);
      try {
        const [requestsRes, tenantsRes] = await Promise.all([
          quoteService.getQuoteRequests().catch(() => []),
          tenantService.getTenants().catch(() => []),
        ]);
        setRequests(Array.isArray(requestsRes) ? requestsRes : requestsRes?.data || []);
        setTenants(Array.isArray(tenantsRes) ? tenantsRes : tenantsRes?.data || []);
      } catch (err) {
        setRequests([]);
        setTenants([]);
      } finally {
        setLoading(false);
      }
    };
    loadQuoteData();
  }, []);

  const [form, setForm] = useState({
    tenantId: tenants[0]?.id || '',
    description: '',
    photoInstructions: 'Please upload clear photos showing the issue, damage area, and serial plate if relevant.',
    maxPhotos: '5',
    linkExpiryDays: '7',
    priority: 'NORMAL',
    internalNotes: '',
  });

  const [generatedResult, setGeneratedResult] = useState(null);
  const [copiedType, setCopiedType] = useState(null);
  const [inspectRequest, setInspectRequest] = useState(null);
  const [zoomedImage, setZoomedImage] = useState(null);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!form.description.trim()) {
      alert('Please enter a work or inspection description.');
      return;
    }

    try {
      const result = await quoteService.generateQuoteRequestLink(form);
      setGeneratedResult(result);
      const requestsRes = await quoteService.getQuoteRequests().catch(() => []);
      setRequests(Array.isArray(requestsRes) ? requestsRes : requestsRes?.data || []);
    } catch (err) {
      alert(err.message || 'Failed to generate quote request link');
    }
  };

  const [copiedId, setCopiedId] = useState(null);
  const [sortOrder, setSortOrder] = useState('uploaded-oldest');

  const copyToClipboard = (text, type) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2500);
  };

  const copyLink = (token) => {
    const origin = import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin;
    const url = `${origin}/quote-request/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedId(token);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  const handleStatusChange = async (token, newStatus) => {
    try {
      await quoteService.updateQuoteStatus(token, newStatus);
      const requestsRes = await quoteService.getQuoteRequests().catch(() => []);
      const reqList = Array.isArray(requestsRes) ? requestsRes : requestsRes?.data || [];
      setRequests(reqList);
      if (inspectRequest && inspectRequest.secureToken === token) {
        const matchingReq = reqList.find(r => r.secureToken === token);
        setInspectRequest(prev => matchingReq || { ...prev, status: newStatus });
      }
      showToast(`✓ Quote status updated to ${newStatus}`);
    } catch (err) {
      showToast(err.message || 'Failed to update quote status', 'error');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PHOTOS_RECEIVED':
      case 'SUBMITTED':
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> COMPLETE
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200 shadow-2xs whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-blue-500" /> QUOTE PENDING
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-800 border border-purple-200 shadow-2xs whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-purple-500" /> QUOTE COMPLETED
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-800 border border-red-200 shadow-2xs whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-red-500" /> CANCELLED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" /> PENDING UPLOAD
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 text-slate-800 relative">
      {/* Toast Notification Banner */}
      {toast.show && (
        <div className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-xl shadow-xl font-bold text-sm text-white flex items-center gap-2 transition-all ${toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'}`}>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-[#00204a] tracking-tight">Quote Photo Request Link Generator</h1>
        <p className="text-sm text-slate-500 mt-1 font-medium">
          Send tenants a link to upload photos and comments for maintenance quotes
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Column */}
        <motion.div
          variants={slideInBottom}
          initial="hidden"
          animate="visible"
          className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
        >
          <h2 className="text-base font-black text-[#00204a] mb-4 flex items-center gap-2">
            <Camera className="text-purple-600" size={18} /> New Photo Request Link
          </h2>

          <form onSubmit={handleGenerate} className="space-y-4 text-sm">
            <SelectField
              label="Select Resident / Property *"
              name="tenantId"
              value={form.tenantId}
              onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
              options={tenants.map((t) => ({ value: t.id, label: `${t.full_name || t.name || 'Resident'} — ${t.address}` }))}
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Work / Inspection Description *</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="e.g. Kitchen Cabinet Water Damage & Mold Inspection"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Photo Instructions for Resident</label>
              <textarea
                rows={2}
                value={form.photoInstructions}
                onChange={(e) => setForm({ ...form, photoInstructions: e.target.value })}
                placeholder="Instructions telling tenant what angles or items to photograph..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SelectField
                label="Maximum Photos Allowed"
                name="maxPhotos"
                value={form.maxPhotos}
                onChange={(e) => setForm({ ...form, maxPhotos: e.target.value })}
                options={MAX_PHOTOS_OPTIONS}
              />

              <SelectField
                label="Link Expiry Period"
                name="linkExpiryDays"
                value={form.linkExpiryDays}
                onChange={(e) => setForm({ ...form, linkExpiryDays: e.target.value })}
                options={EXPIRY_OPTIONS}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SelectField
                label="Job Priority *"
                name="priority"
                value={form.priority}
                onChange={e => setForm({ ...form, priority: e.target.value })}
                options={[
                  { value: 'URGENT', label: '🚨 URGENT' },
                  { value: 'HIGH', label: '🔥 HIGH' },
                  { value: 'NORMAL', label: '✅ NORMAL' },
                  { value: 'LOW', label: '🔽 LOW' },
                ]}
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Internal Notes (Optional)</label>
                <input
                  type="text"
                  value={form.internalNotes}
                  onChange={(e) => setForm({ ...form, internalNotes: e.target.value })}
                  placeholder="e.g. Check for cabinet base swelling"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white"
                />
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              type="submit"
              className="w-full py-3.5 rounded-xl font-bold text-white text-sm bg-[#00204a] hover:bg-[#001738] shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
            >
              <Camera size={16} /> Generate Quote Upload Link & Messages
            </motion.button>
          </form>
        </motion.div>

        {/* Output Action Panel */}
        <motion.div
          variants={slideInBottom}
          initial="hidden"
          animate="visible"
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between"
        >
          <div>
            <h2 className="text-base font-black text-[#00204a] mb-4 flex items-center gap-2">
              <Camera className="text-purple-600" size={18} /> Upload Link Output
            </h2>

            {!generatedResult ? (
              <div className="p-8 text-center border border-dashed border-slate-200 rounded-2xl space-y-2">
                <Clock size={32} className="mx-auto text-slate-400" />
                <p className="text-xs text-slate-500 font-medium">Fill out the form on the left to generate photo upload SMS & Email links.</p>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-purple-200 space-y-2">
                  <span className="text-[11px] text-purple-800 font-bold uppercase tracking-wider block">
                    Public Upload URL (UUID Secure Token):
                  </span>
                  <div className="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border border-slate-200 font-mono text-[11px] text-slate-900 shadow-2xs">
                    <span className="truncate">{generatedResult.publicUrl}</span>
                    <button
                      onClick={() => copyToClipboard(generatedResult.publicUrl, 'URL')}
                      className="p-1.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition-colors cursor-pointer flex-shrink-0"
                    >
                      {copiedType === 'URL' ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    onClick={() => copyToClipboard(generatedResult.smsMessage, 'SMS')}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <MessageSquare size={15} className="text-sky-600" /> Copy SMS Message
                    </span>
                    {copiedType === 'SMS' ? <span className="text-emerald-700 text-[11px] font-bold">Copied!</span> : <Copy size={14} className="text-slate-400" />}
                  </button>

                  <button
                    onClick={() => copyToClipboard(generatedResult.emailMessage, 'EMAIL')}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Mail size={15} className="text-purple-600" /> Copy Email Message
                    </span>
                    {copiedType === 'EMAIL' ? <span className="text-emerald-700 text-[11px] font-bold">Copied!</span> : <Copy size={14} className="text-slate-400" />}
                  </button>
                </div>

                <a
                  href={generatedResult.publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 rounded-xl bg-[#00204a] text-white font-bold flex items-center justify-center gap-2 hover:bg-[#001738] shadow-md transition-colors cursor-pointer"
                >
                  Open Resident Upload Portal <ExternalLink size={15} />
                </a>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between font-mono">
            <span>Secure Token Architecture</span>
            <span>Max Photos: {form.maxPhotos}</span>
          </div>
        </motion.div>
      </div>

      {/* Generated Requests Table */}
      {loading ? (
        <LoadingSpinner message="Loading quote request links & submissions..." />
      ) : (
        <motion.div
          variants={slideInBottom}
          initial="hidden"
          animate="visible"
          className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm"
        >
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-black text-[#00204a]">Quote Request Links & Received Submissions</h3>
            <div className="flex items-center gap-3">
              <select
                value={sortOrder}
                onChange={(e) => { setSortOrder(e.target.value); setCurrentPage(1); }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#00204a] cursor-pointer"
                title="Sort quote requests"
              >
                <option value="uploaded-oldest">Uploaded Date: Oldest → Newest</option>
                <option value="uploaded-newest">Uploaded Date: Newest → Oldest</option>
              </select>
              <span className="text-xs text-slate-500 font-medium">{requests.length} Requests Total</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#00204a] text-white font-extrabold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Resident & Address</th>
                  <th className="px-6 py-3.5">Work Description</th>
                  <th className="px-6 py-3.5">Received Photos</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right min-w-[220px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                {[...requests]
                  .sort((a, b) => {
                    const tA = (a.createdAt || a.created_at) ? new Date(a.createdAt || a.created_at).getTime() : 0;
                    const tB = (b.createdAt || b.created_at) ? new Date(b.createdAt || b.created_at).getTime() : 0;
                    const diff = tA !== tB ? tA - tB : Number(a.id || 0) - Number(b.id || 0);
                    return sortOrder === 'uploaded-oldest' ? diff : -diff;
                  })
                  .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                  .map((req) => {
                  const hasPhotos = req.photos && req.photos.length > 0;
                  return (
                    <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-900">{req.tenantName}</p>
                        <p className="text-[11px] text-slate-500 truncate max-w-xs">{req.address}</p>
                      </td>

                      <td className="px-6 py-4 max-w-xs truncate font-medium text-slate-800">
                        {req.description}
                      </td>

                      <td className="px-6 py-4">
                        {hasPhotos ? (
                          <div className="flex items-center gap-1.5 font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg w-fit">
                            <ImageIcon size={14} />
                            <span>{req.photos.length} Photos</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">No photos yet</span>
                        )}
                      </td>

                      <td className="px-6 py-4">{getStatusBadge(req.status)}</td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {hasPhotos && (
                            <button
                              type="button"
                              onClick={() => setInspectRequest(req)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                            >
                              <Eye size={14} /> Inspect
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => copyLink(req.secureToken)}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-[#00204a] text-slate-700 hover:text-white transition-all cursor-pointer shadow-2xs"
                            title="Copy Resident Link"
                          >
                            {copiedId === req.secureToken ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                          </button>

                          <a
                            href={`/quote-request/${req.secureToken}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition-colors cursor-pointer shadow-2xs"
                            title="Open Resident Upload Portal"
                          >
                            <ExternalLink size={16} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {requests.length > 0 && (
            <div className="p-4 border-t border-slate-100 bg-slate-50/50">
              <Pagination
                currentPage={currentPage}
                totalItems={requests.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          )}
        </motion.div>
      )}

      {/* Inspect Received Photos & Resident Details Modal */}
      <FormModal
        isOpen={!!inspectRequest}
        onClose={() => setInspectRequest(null)}
        title={`Resident Submission Details — ${inspectRequest?.tenantName}`}
      >
        {inspectRequest && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Work / Inspection Description:</span>
                <span className="text-slate-800 font-bold">{inspectRequest.description}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Address:</span>
                <span className="text-slate-700">{inspectRequest.address}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Current Status:</span>
                <div>{getStatusBadge(inspectRequest.status)}</div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Reminder Count:</span>
                <span className="text-slate-700 font-bold">{inspectRequest.photoReminderCount || 0}</span>
              </div>
              {inspectRequest.lastPhotoReminderAt && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Last Reminder Sent:</span>
                  <span className="text-slate-500 font-mono text-[11px]">
                    {new Date(inspectRequest.lastPhotoReminderAt).toLocaleString()}
                  </span>
                </div>
              )}
              {inspectRequest.submittedAt && (
                <div className="flex items-center justify-between text-slate-500">
                  <span className="font-medium">Submitted At:</span>
                  <span className="text-slate-500 font-mono text-[11px]">
                    {new Date(inspectRequest.submittedAt).toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            {/* Resident Comments Provided by Resident */}
            <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200 space-y-1.5 shadow-sm">
              <p className="text-purple-700 font-bold flex items-center gap-1.5 text-xs">
                <Sparkles size={14} /> Comments / Details Provided by Resident:
              </p>
              <p className="text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-purple-100 shadow-sm">
                {inspectRequest.residentComments || <span className="text-slate-400 italic">No additional comments provided by resident.</span>}
              </p>
            </div>

            {/* Uploaded Photos Display & Gallery */}
            <div>
              <p className="text-slate-800 font-bold mb-2 flex items-center justify-between">
                <span>Uploaded Photos ({inspectRequest.photos?.length || 0}):</span>
                {inspectRequest.photos?.length > 0 && (
                  <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                    Click to view full size
                  </span>
                )}
              </p>

              {!inspectRequest.photos || inspectRequest.photos.length === 0 ? (
                <div className="col-span-2 p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl border-dashed">
                  <ImageIcon size={32} className="mx-auto text-slate-300 mb-2" />
                  <p className="text-slate-500 font-medium">No photos uploaded yet by resident.</p>
                  <p className="text-slate-400 text-[11px] mt-1">Resident photo upload link is pending.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
                  {inspectRequest.photos.map((img, i) => {
                    const mediaSrc = resolveMediaUrl(img.previewUrl);
                    return (
                      <div
                        key={i}
                        onClick={() => setZoomedImage(img)}
                        className="group relative rounded-xl overflow-hidden bg-slate-900 border border-white/10 hover:border-purple-500/50 transition-all cursor-pointer shadow-md"
                      >
                        {mediaSrc ? (
                          <img
                            src={mediaSrc}
                            alt={img.name}
                            className="w-full h-28 object-cover group-hover:scale-105 transition-transform"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              if (e.currentTarget.nextSibling) {
                                e.currentTarget.nextSibling.style.display = 'flex';
                              }
                            }}
                          />
                        ) : null}
                        <div
                          className="w-full h-28 bg-slate-800 flex items-center justify-center text-slate-500"
                          style={{ display: mediaSrc ? 'none' : 'flex' }}
                        >
                          <ImageIcon size={24} />
                        </div>
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold gap-1">
                          <Eye size={14} /> Zoom Photo
                        </div>
                        <div className="p-1.5 bg-slate-900/90 backdrop-blur-xs text-[10px] text-slate-300 truncate font-mono">
                          {img.name}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Admin Workflow Status Actions */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              <p className="text-slate-400 font-semibold">Update Quote Status:</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleStatusChange(inspectRequest.secureToken, 'PENDING')}
                  className="px-3 py-2 rounded-xl bg-blue-500/20 text-blue-400 font-bold border border-blue-500/30 hover:bg-blue-500/30 transition-colors cursor-pointer"
                >
                  Mark Quote Pending
                </button>
                <button
                  onClick={() => handleStatusChange(inspectRequest.secureToken, 'COMPLETED')}
                  className="px-3 py-2 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30 hover:bg-emerald-500/30 transition-colors cursor-pointer"
                >
                  Mark Quote Completed
                </button>
                <button
                  onClick={() => handleStatusChange(inspectRequest.secureToken, 'CANCELLED')}
                  className="px-3 py-2 rounded-xl bg-red-500/20 text-red-400 font-bold border border-red-500/30 hover:bg-red-500/30 transition-colors cursor-pointer"
                >
                  Cancel Quote Request
                </button>
              </div>
            </div>
          </div>
        )}
      </FormModal>

      {/* Full Size Zoomed Image Modal */}
      {zoomedImage && (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full bg-[#0e1526] border border-white/20 rounded-3xl overflow-hidden p-4 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs font-bold text-white truncate">{zoomedImage.name}</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400">{zoomedImage.sizeMB ? `${zoomedImage.sizeMB} MB` : ''}</span>
                <a
                  href={resolveMediaUrl(zoomedImage.previewUrl)}
                  target="_blank"
                  rel="noreferrer"
                  download={zoomedImage.name}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
                  title="Open original file"
                >
                  <ExternalLink size={14} />
                </a>
                <button
                  onClick={() => setZoomedImage(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-red-500/30 text-slate-300 hover:text-white transition-colors"
                >
                  <Trash2 size={0} className="hidden" />
                  <span className="text-xs font-bold px-1">✕</span>
                </button>
              </div>
            </div>
            <img
              src={resolveMediaUrl(zoomedImage.previewUrl)}
              alt={zoomedImage.name}
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-black/50"
              onError={(e) => {
                e.currentTarget.alt = 'Preview not available for this file format.';
              }}
            />
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Click outside or ✕ to close</span>
              <a
                href={resolveMediaUrl(zoomedImage.previewUrl)}
                target="_blank"
                rel="noreferrer"
                className="text-sky-400 hover:underline flex items-center gap-1 font-semibold"
              >
                Open in new tab <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
