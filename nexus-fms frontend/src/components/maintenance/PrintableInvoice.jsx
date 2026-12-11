import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * PrintableInvoice Component
 * Renders a crisp, executive single-page A4 invoice specifically designed for print/export.
 * Mounts directly into #printable-invoice-root via createPortal so the rest of the application
 * (including all modals, sidebars, and form controls) is completely hidden during printing.
 */
export default function PrintableInvoice({ job }) {
  useEffect(() => {
    document.body.classList.add('printing-invoice');
    return () => {
      document.body.classList.remove('printing-invoice');
    };
  }, []);

  if (!job) return null;

  const targetRoot = typeof document !== 'undefined' ? document.getElementById('printable-invoice-root') : null;
  if (!targetRoot) return null;

  const invoiceNumber = `INV-${job.jobNumber || job.id}`;
  const totalAmount = parseFloat(job.quoteAmount || 0);
  const materialCost = parseFloat(job.totalMaterialCost || 0);
  const labourCost = Math.max(0, totalAmount - materialCost);

  const materials = job.completionMaterials && job.completionMaterials.length > 0 ? job.completionMaterials : [];

  const invoiceDate = job.completionReport?.completedAt
    ? new Date(job.completionReport.completedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const invoiceContent = (
    <div className="w-full max-w-4xl mx-auto bg-white text-slate-900 font-sans p-6 print:p-4 text-[11px] leading-tight print-avoid-break">
      
      {/* ── Invoice Header ─────────────────────────────────────────────── */}
      <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#00204a] text-white flex items-center justify-center font-black text-sm tracking-wider shadow-sm">
              NX
            </div>
            <div>
              <h1 className="text-xl font-black text-[#00204a] tracking-tight leading-none">NEXUS FMS</h1>
              <p className="text-[10px] font-bold text-slate-500 tracking-wider uppercase mt-0.5">Facility & Maintenance Services</p>
            </div>
          </div>
          <p className="text-[10px] text-slate-600 font-medium pt-1 leading-snug">
            Unit 4, Highfield Industrial Estate, Birmingham, B1 2AA<br />
            Email: accounts@nexusfms.co.uk • Tel: 0800 123 4567 • VAT: GB 982 4312 09
          </p>
        </div>

        <div className="text-right space-y-1">
          <div className="inline-block px-3 py-1 rounded bg-rose-50 border border-rose-300 text-rose-800 font-black text-xs uppercase tracking-widest mb-1">
            TAX INVOICE
          </div>
          <div className="font-mono text-sm font-black text-slate-900">{invoiceNumber}</div>
          <div className="text-[10px] text-slate-600 font-semibold">
            Date of Issue: <strong className="text-slate-900 font-bold">{invoiceDate}</strong>
          </div>
          <div className="text-[10px] text-slate-600 font-semibold">
            Work Order: <strong className="text-slate-900 font-bold font-mono">#{job.jobNumber || job.id}</strong>
          </div>
          <div className="text-[10px] text-emerald-700 font-bold">
            Status: <span className="inline-block px-1.5 py-0.2 rounded bg-emerald-100 border border-emerald-300 font-black">PAID IN FULL</span>
          </div>
        </div>
      </div>

      {/* ── Bill To & Job Metadata Grid ───────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Customer Details */}
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block mb-1">
            INVOICE BILLED TO (CUSTOMER / RESIDENT)
          </span>
          <p className="text-xs font-bold text-slate-900 mb-0.5">{job.tenantName || 'Resident / Client'}</p>
          <p className="text-[10px] text-slate-700 font-medium leading-relaxed">{job.address || 'Property Address Not Specified'}</p>
          {(job.contactPhone || job.contactEmail) && (
            <p className="text-[10px] text-slate-500 font-medium pt-1 border-t border-slate-200/80 mt-1">
              {job.contactPhone && <span>Tel: {job.contactPhone}</span>}
              {job.contactPhone && job.contactEmail && <span> • </span>}
              {job.contactEmail && <span>Email: {job.contactEmail}</span>}
            </p>
          )}
        </div>

        {/* Job Execution Details */}
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block mb-1">
            DISPATCH & MAINTENANCE DETAILS
          </span>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
            <div>
              <span className="text-slate-500 font-medium block">Technician / Engineer:</span>
              <strong className="text-slate-900 font-bold">
                {job.completionReport?.staffName || job.assignedStaffName || 'Assigned Technician'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 font-medium block">Job Duration:</span>
              <strong className="text-slate-900 font-bold">{job.durationHours || 1.5} Hours</strong>
            </div>
            <div>
              <span className="text-slate-500 font-medium block">Scheduled / Attended:</span>
              <strong className="text-slate-900 font-bold">
                {job.scheduledDate ? `${job.scheduledDate} ${job.scheduledTimeSlot || ''}` : invoiceDate}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 font-medium block">Job Priority:</span>
              <strong className="text-slate-900 font-bold">{job.priority || 'NORMAL'}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ── Scope of Work / Description ───────────────────────────────── */}
      <div className="mb-4 p-3 rounded-lg bg-slate-50 border border-slate-200">
        <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block mb-0.5">
          SCOPE OF MAINTENANCE WORKS
        </span>
        <h3 className="text-xs font-bold text-slate-900 mb-1">{job.title || 'Facility Maintenance Service'}</h3>
        {job.description && (
          <p className="text-[10px] text-slate-700 font-medium leading-relaxed mb-1">
            {job.description}
          </p>
        )}
        {job.completionReport?.workReportSummary && (
          <div className="mt-1 pt-1 border-t border-slate-200/80 text-[10px] text-slate-600">
            <span className="font-bold text-slate-800">Technician Sign-off Notes: </span>
            <span>&ldquo;{job.completionReport.workReportSummary}&rdquo;</span>
          </div>
        )}
      </div>

      {/* ── Itemized Line Items Table ─────────────────────────────────── */}
      <div className="border border-slate-300 rounded-lg overflow-hidden mb-4">
        <table className="w-full border-collapse text-left text-[10px]">
          <thead>
            <tr className="bg-[#00204a] text-white font-bold">
              <th className="p-2 pl-3">Item Description</th>
              <th className="p-2">Category</th>
              <th className="p-2 text-center w-14">Qty</th>
              <th className="p-2 text-right w-24">Unit Rate (£)</th>
              <th className="p-2 pr-3 text-right w-24">Amount (£)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-800">
            {/* If there are itemized materials */}
            {materials.length > 0 ? (
              <>
                <tr>
                  <td className="p-2 pl-3 font-bold text-slate-900">
                    Primary Maintenance Labour & Callout Charge
                    <span className="block text-[9px] text-slate-500 font-normal">
                      Includes on-site diagnostic, labor hours, and certified repair sign-off
                    </span>
                  </td>
                  <td className="p-2 text-slate-600 font-medium">Labour & Callout</td>
                  <td className="p-2 text-center font-bold">1</td>
                  <td className="p-2 text-right font-mono font-medium">£{labourCost.toFixed(2)}</td>
                  <td className="p-2 pr-3 text-right font-mono font-bold text-slate-900">£{labourCost.toFixed(2)}</td>
                </tr>
                {materials.map((m, idx) => (
                  <tr key={idx} className="bg-slate-50/50">
                    <td className="p-2 pl-3 font-semibold text-slate-800">
                      {m.materialName || 'Material Item'}
                    </td>
                    <td className="p-2 text-slate-600 font-medium">Materials / Parts</td>
                    <td className="p-2 text-center font-bold">{m.quantity}</td>
                    <td className="p-2 text-right font-mono font-medium">
                      £{parseFloat(m.unitCost || 0).toFixed(2)}
                    </td>
                    <td className="p-2 pr-3 text-right font-mono font-bold text-slate-900">
                      £{parseFloat(m.totalCost || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </>
            ) : (
              /* If single total amount */
              <tr>
                <td className="p-2 pl-3 font-bold text-slate-900">
                  {job.title || 'Facility Maintenance Service & Repair'}
                  <span className="block text-[9px] text-slate-500 font-normal">
                    Comprehensive property maintenance call-out, technician diagnostics, materials and labour
                  </span>
                </td>
                <td className="p-2 text-slate-600 font-medium">Service & Labour</td>
                <td className="p-2 text-center font-bold">1</td>
                <td className="p-2 text-right font-mono font-medium">£{totalAmount.toFixed(2)}</td>
                <td className="p-2 pr-3 text-right font-mono font-bold text-slate-900">£{totalAmount.toFixed(2)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ── Financial Totals Summary ──────────────────────────────────── */}
      <div className="flex justify-between items-start mb-4">
        {/* Payment & Bank Details */}
        <div className="w-1/2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-[10px] space-y-1">
          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block">
            PAYMENT INFORMATION & REMITTANCE
          </span>
          <p className="text-slate-700 font-medium leading-relaxed">
            Bank: <strong>Barclays Bank PLC</strong> • Sort Code: <strong>20-45-11</strong><br />
            Account: <strong>82910482</strong> • Account Name: <strong>Nexus Facility Management Ltd</strong><br />
            Payment Reference: <strong className="font-mono text-slate-900">{invoiceNumber}</strong>
          </p>
          <p className="text-[9px] text-slate-500 italic pt-0.5">
            This invoice has been reconciled and logged as INVOICED on the customer account.
          </p>
        </div>

        {/* Totals Table */}
        <div className="w-5/12">
          <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50 space-y-1 text-[11px]">
            <div className="flex justify-between text-slate-600 font-medium">
              <span>Subtotal:</span>
              <span className="font-mono font-bold text-slate-900">£{totalAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600 font-medium">
              <span>VAT (0% / Exempt / Inc):</span>
              <span className="font-mono font-bold text-slate-900">£0.00</span>
            </div>
            <div className="border-t-2 border-slate-900 pt-1 mt-1 flex justify-between items-baseline">
              <span className="text-xs font-black text-slate-900 uppercase">Total Paid / Due:</span>
              <span className="text-base font-black text-rose-800 font-mono">£{totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Signature & Corporate Footer ─────────────────────────────── */}
      <div className="border-t border-slate-300 pt-3 text-[9px] text-slate-500 flex justify-between items-end">
        <div>
          <p className="font-bold text-slate-700 mb-0.5">Authorized Sign-off: Nexus FMS Management</p>
          <p className="leading-tight">
            Thank you for choosing Nexus FMS. For questions, please contact billing@nexusfms.co.uk.<br />
            Registered Office: Nexus Facility Management Ltd, England & Wales Reg #14298102
          </p>
        </div>
        <div className="text-right font-mono font-bold text-slate-400">
          Page 1 of 1
        </div>
      </div>

    </div>
  );

  return createPortal(invoiceContent, targetRoot);
}
