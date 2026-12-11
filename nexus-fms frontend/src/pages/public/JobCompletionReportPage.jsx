import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  FileText, Download, Printer, CheckCircle2, Calendar, MapPin, User,
  Wrench, ShieldCheck, Clock, ArrowLeft, Image as ImageIcon,
  DollarSign, PackageCheck, AlertCircle, Loader2, Sparkles, ExternalLink, X
} from 'lucide-react';
import { publicPortalService } from '../../services/publicPortalService';
import { API_ORIGIN } from '../../services/api';

export default function JobCompletionReportPage() {
  const { id } = useParams();
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImageModal, setActiveImageModal] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchReport() {
      try {
        setLoading(true);
        setError(null);
        const res = await publicPortalService.getJobCompletionReport(id);
        if (isMounted) {
          if (res.success && res.data) {
            setReportData(res.data);
          } else {
            setError(res.message || 'Job completion report not found.');
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Could not load job completion report.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchReport();
    return () => { isMounted = false; };
  }, [id]);

  const resolveImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mb-4" />
        <p className="text-slate-300 font-medium">Generating Official Completion Report...</p>
        <p className="text-xs text-slate-500 mt-1">Retrieving evidence photos, staff proof, and material breakdown</p>
      </div>
    );
  }

  if (error || !reportData) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-800/80 border border-slate-700 rounded-2xl p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle size={24} />
          </div>
          <h2 className="text-lg font-bold text-white">Report Unavailable</h2>
          <p className="text-sm text-slate-300">{error || 'This job completion report could not be found or has expired.'}</p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-sm font-semibold transition-colors"
            >
              <ArrowLeft size={16} /> Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const {
    jobNumber,
    title,
    description,
    propertyAddress,
    completedAt,
    scheduledDate,
    scheduledTimeSlot,
    resident,
    technician,
    report,
    residentPhotos = [],
    beforePhotos = [],
    afterPhotos = [],
    receiptPhotos = [],
    materials = [],
    totalMaterialCost = 0,
    currency = '₹'
  } = reportData;

  const formattedCompletedDate = completedAt
    ? new Date(completedAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Completed';

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 print:bg-white print:text-black antialiased font-sans">
      {/* Top Action Bar - Hidden during print */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 text-white px-4 py-3 shadow-md print:hidden">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-black text-white text-xs shadow-sm">
              NX
            </div>
            <div>
              <span className="font-bold text-sm tracking-tight text-white">Nexus FMS</span>
              <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30">
                Official Report #{jobNumber}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-cyan-500/25 transition-all active:scale-95 cursor-pointer"
            >
              <Download size={16} /> Download PDF / Print
            </button>
          </div>
        </div>
      </header>

      {/* Main Printable Document Canvas */}
      <main className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 print:p-0 print:max-w-none">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 p-6 sm:p-8 lg:p-10 space-y-8 print:shadow-none print:border-none print:p-4">
          
          {/* Document Header */}
          <div className="border-b border-slate-200 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-slate-900 to-slate-800 text-cyan-400 flex items-center justify-center font-black text-sm">
                    FMS
                  </div>
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                      Job Completion & Sign-Off Report
                    </h1>
                    <p className="text-xs text-slate-500 font-medium">
                      Nexus Facility Management System • Official Verification Document
                    </p>
                  </div>
                </div>
              </div>

              <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-300">
                  <CheckCircle2 size={14} className="text-emerald-600" />
                  WORK COMPLETED & SIGNED OFF
                </div>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  Report ID: <span className="font-mono font-bold text-slate-800">#{jobNumber}</span>
                </p>
                <p className="text-xs text-slate-400">
                  Completed: <span className="font-medium text-slate-600">{formattedCompletedDate}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Job & Personnel Metadata Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 rounded-xl p-5 border border-slate-200/80 text-sm">
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin size={14} className="text-cyan-600" /> Property & Resident Details
              </h3>
              <div>
                <p className="text-xs text-slate-500">Service Request Title:</p>
                <p className="text-base font-bold text-slate-900">{title}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Property Location:</p>
                <p className="font-medium text-slate-800">{propertyAddress || 'Address on file'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Resident / Tenant:</p>
                <p className="font-semibold text-slate-900">{resident?.name || 'Resident'}</p>
                {resident?.phone && <p className="text-xs text-slate-500 font-mono">{resident.phone}</p>}
              </div>
            </div>

            <div className="space-y-3 border-t md:border-t-0 md:border-l border-slate-200 md:pl-5 pt-3 md:pt-0">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Wrench size={14} className="text-cyan-600" /> Executed By Technician
              </h3>
              <div>
                <p className="text-xs text-slate-500">Assigned Technician:</p>
                <p className="text-base font-bold text-slate-900">{technician?.name || 'Assigned Staff'}</p>
                {technician?.staffCode && (
                  <span className="inline-block text-[11px] font-mono bg-cyan-100 text-cyan-800 px-2 py-0.5 rounded font-semibold mt-0.5">
                    ID: {technician.staffCode}
                  </span>
                )}
              </div>
              <div>
                <p className="text-xs text-slate-500">Role / Designation:</p>
                <p className="font-medium text-slate-800">{technician?.roleTitle || 'Maintenance Specialist'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Scheduled Date / Slot:</p>
                <p className="font-medium text-slate-700">
                  {scheduledDate ? `${scheduledDate} (${scheduledTimeSlot || 'Standard Slot'})` : 'As scheduled'}
                </p>
              </div>
            </div>
          </div>

          {/* Section 1: Tenant Uploaded Issue Photos */}
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">1</span>
                Resident Reported Issue & Evidence Photos
              </h2>
              <span className="text-xs text-slate-500 font-medium">
                {residentPhotos.length} photo(s) submitted
              </span>
            </div>

            {description && (
              <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-700 border border-slate-200">
                <span className="font-bold text-slate-900">Resident's Issue Description: </span>
                {description}
              </div>
            )}

            {residentPhotos.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {residentPhotos.map((photo, idx) => (
                  <div
                    key={photo.id || idx}
                    onClick={() => setActiveImageModal(resolveImageUrl(photo.filePath))}
                    className="group relative aspect-video bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer"
                  >
                    <img
                      src={resolveImageUrl(photo.filePath)}
                      alt={`Resident Issue Evidence #${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition flex items-center justify-center opacity-0 group-hover:opacity-100 print:hidden">
                      <span className="bg-white/90 text-slate-900 text-[10px] font-bold px-2 py-1 rounded shadow">View Photo</span>
                    </div>
                    <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] font-medium px-1.5 py-0.5 rounded">
                      Evidence #{idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-lg border border-dashed border-slate-200">
                No initial issue photos were uploaded by the resident for this request.
              </p>
            )}
          </section>

          {/* Section 2: Staff Work Proof (Before & After Photos) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">2</span>
                Technician Proof of Work ({technician?.name || 'Staff'})
              </h2>
              <span className="text-xs text-slate-500 font-medium">
                {beforePhotos.length + afterPhotos.length} work proof photo(s)
              </span>
            </div>

            {/* Work Summary Notes */}
            {report?.summary && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4">
                <p className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-1">
                  Technician Work Report Summary
                </p>
                <p className="text-sm text-emerald-950 whitespace-pre-line leading-relaxed">
                  {report.summary}
                </p>
              </div>
            )}

            {/* Before & After Galleries */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Before Photos */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span> Before Repair ({beforePhotos.length})
                  </h4>
                </div>
                {beforePhotos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {beforePhotos.map((photo, idx) => (
                      <div
                        key={photo.id || idx}
                        onClick={() => setActiveImageModal(resolveImageUrl(photo.filePath))}
                        className="group relative aspect-video bg-slate-100 rounded-lg overflow-hidden border border-amber-200 shadow-sm hover:shadow transition cursor-pointer"
                      >
                        <img
                          src={resolveImageUrl(photo.filePath)}
                          alt={`Before Repair Photo #${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          loading="lazy"
                        />
                        <span className="absolute bottom-1 left-1 bg-amber-600/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                          Before #{idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-lg border border-dashed border-slate-200 text-center">
                    No before photos recorded
                  </div>
                )}
              </div>

              {/* After Photos */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span> After Repair ({afterPhotos.length})
                  </h4>
                </div>
                {afterPhotos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {afterPhotos.map((photo, idx) => (
                      <div
                        key={photo.id || idx}
                        onClick={() => setActiveImageModal(resolveImageUrl(photo.filePath))}
                        className="group relative aspect-video bg-slate-100 rounded-lg overflow-hidden border border-emerald-300 shadow-sm hover:shadow transition cursor-pointer"
                      >
                        <img
                          src={resolveImageUrl(photo.filePath)}
                          alt={`After Repair Photo #${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          loading="lazy"
                        />
                        <span className="absolute bottom-1 left-1 bg-emerald-600/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                          After #{idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-lg border border-dashed border-slate-200 text-center">
                    No after photos recorded
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Section 3: Materials Used & Payment / Cost Breakdown */}
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-cyan-100 text-cyan-800 flex items-center justify-center text-xs font-bold">3</span>
                Materials Used & Payment Breakdown
              </h2>
              <span className="text-xs text-slate-500 font-medium">
                {materials.length} item(s) logged
              </span>
            </div>

            {materials.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Material / Item Description</th>
                      <th className="py-2.5 px-3 text-center">Quantity</th>
                      <th className="py-2.5 px-3 text-right">Unit Rate ({currency})</th>
                      <th className="py-2.5 px-3 text-right">Total ({currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {materials.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-slate-50 transition">
                        <td className="py-2.5 px-3 font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {item.materialName}
                          {item.receiptPath && (
                            <button
                              onClick={() => setActiveImageModal(resolveImageUrl(item.receiptPath))}
                              className="ml-2 inline-flex items-center text-[10px] text-cyan-600 hover:underline print:hidden cursor-pointer"
                            >
                              [View Receipt]
                            </button>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono text-slate-700">{item.quantity}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">{item.unitCost?.toFixed(2)}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">{item.totalCost?.toFixed(2)}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                      <td colSpan={4} className="py-3 px-3 text-right text-xs uppercase tracking-wider text-slate-700">
                        Total Material Cost:
                      </td>
                      <td className="py-3 px-3 text-right text-sm font-mono font-black text-cyan-900">
                        {currency}{totalMaterialCost.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600">
                <p className="font-semibold text-slate-800">No additional material costs recorded.</p>
                <p className="text-slate-500 mt-0.5">
                  Standard job service completed using authorized inventory or without extra billing.
                </p>
              </div>
            )}
          </section>

          {/* Section 4: Digital Verification & Sign-Off */}
          <div className="border-t border-slate-200 pt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm">
                  <ShieldCheck size={18} />
                  <span>Digitally Verified & Completed</span>
                </div>
                <p className="text-xs text-slate-500">
                  This electronic report confirms the execution and sign-off of maintenance task{' '}
                  <span className="font-mono font-semibold text-slate-700">#{jobNumber}</span> by{' '}
                  <span className="font-semibold text-slate-800">{technician?.name || 'Technician'}</span>.
                </p>
                <p className="text-[11px] text-slate-400 font-mono">
                  Timestamp: {completedAt ? new Date(completedAt).toISOString() : new Date().toISOString()}
                </p>
              </div>

              <div className="flex sm:justify-end">
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center min-w-[200px] bg-slate-50">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Authorized Sign-Off</p>
                  <p className="font-serif italic text-lg text-slate-800 my-1">
                    {technician?.name || 'Technician'}
                  </p>
                  <p className="text-[10px] text-emerald-700 font-semibold bg-emerald-100/60 rounded px-2 py-0.5 inline-block">
                    ✓ Verified Maintenance Staff
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Note */}
          <div className="text-center pt-4 border-t border-slate-100 text-[11px] text-slate-400">
            Nexus Facility Management System • Automated Maintenance Portal • www.nexusfms.com
          </div>

        </div>

        {/* Bottom Download Action - Hidden during print */}
        <div className="text-center pb-8 print:hidden">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 text-white rounded-xl text-sm font-bold shadow-xl shadow-cyan-600/30 transition-all cursor-pointer"
          >
            <Printer size={18} /> Save as PDF / Print Official Report
          </button>
        </div>
      </main>

      {/* Full-Screen Image Modal Preview */}
      {activeImageModal && (
        <div
          onClick={() => setActiveImageModal(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 print:hidden cursor-zoom-out"
        >
          <div className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center">
            <button
              onClick={() => setActiveImageModal(null)}
              className="absolute -top-10 right-0 text-white/80 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
            >
              <X size={20} />
            </button>
            <img
              src={activeImageModal}
              alt="High Resolution Photo Preview"
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl border border-white/10"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
