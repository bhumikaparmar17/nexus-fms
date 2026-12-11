import React, { useState } from 'react';
import { X, Mail, Copy, Check, ExternalLink, FileText, Phone, Sparkles, Clock, ShieldCheck } from 'lucide-react';
import { COMPANY_INFO } from '../data/content';

export default function QuoteModal({ isOpen, onClose }) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  if (!isOpen) return null;

  const targetEmail = 'maintenance@nexusfms.com';

  const defaultSubject = '🚨 New Quote Request: Property Maintenance - Birmingham';

  const defaultBody = `Hi Nexus Maintenance Team,

I would like to request a quote for property maintenance work. Below are my details:

• Customer Name: Rahul Sharma
• Contact Phone: 0121 769 1767
• Contact Email: rahul@example.com
• Property Address: 4 Pritchett Street, Birmingham, B6 4EH
• Preferred Date: 28/09/2026
• Services Needed: Plumbing, Emergency Call Out, General Repairs

Job Description / Notes:
Water pipe leaking under kitchen sink. Requires inspection and quote for repairs.

Please review and send me an estimate or get in touch.

Thank you,
Rahul Sharma`;

  const handleOpenGmail = () => {
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(targetEmail)}&su=${encodeURIComponent(defaultSubject)}&body=${encodeURIComponent(defaultBody)}`;
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
  };

  const handleOpenDefaultMail = () => {
    const mailtoUrl = `mailto:${targetEmail}?subject=${encodeURIComponent(defaultSubject)}&body=${encodeURIComponent(defaultBody)}`;
    window.location.href = mailtoUrl;
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(targetEmail);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyTemplate = () => {
    const fullText = `To: ${targetEmail}\nSubject: ${defaultSubject}\n\n${defaultBody}`;
    navigator.clipboard.writeText(fullText);
    setCopiedTemplate(true);
    setTimeout(() => setCopiedTemplate(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        
        {/* Modal Header */}
        <div className="bg-[#071933] text-white px-6 py-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1 rounded-md bg-blue-500/20 text-blue-300">
                <Mail className="w-4 h-4" />
              </span>
              <h3 className="text-base sm:text-lg font-bold">Request A Maintenance Quote</h3>
            </div>
            <p className="text-xs text-slate-300">
              Send your request directly to our Birmingham operations team
            </p>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 text-slate-800 space-y-5">
          
          {/* Top Highlights Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-slate-700">
            <div className="flex items-center gap-1.5 font-medium">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Fast 24h Turnaround</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>No-Obligation Estimate</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-500">
              <span>📍 Birmingham & West Midlands</span>
            </div>
          </div>

          {/* Official Email Destination Box */}
          <div className="bg-gradient-to-r from-slate-900 to-[#071933] rounded-xl p-4 text-white shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-blue-300 block">
                  Official Maintenance Mailbox
                </span>
                <span className="text-base sm:text-lg font-bold text-white font-mono tracking-tight select-all">
                  {targetEmail}
                </span>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Direct dispatch to coordination desk & duty engineers
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 active:bg-white/30 text-white text-xs font-semibold transition-colors cursor-pointer border border-white/15 shrink-0 self-start sm:self-auto"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Email</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Action Buttons: Open in Gmail & Default Mail */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700 block">
              1-Click Instant Email Actions:
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleOpenGmail}
                className="bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.272H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"/>
                </svg>
                <span>Open in Gmail (Pre-filled)</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </button>

              <button
                type="button"
                onClick={handleOpenDefaultMail}
                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs hover:border-slate-400 transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4 text-slate-600 shrink-0" />
                <span>Default Mail (Outlook / Apple)</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              👉 Click karein, browser me direct pre-filled email compose window khul jayegi. Bas details check karke <strong>Send</strong> dabayein.
            </p>
          </div>

          {/* Sample Quote Template Box */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>Pre-formatted Quote Template (Dummy Example)</span>
              </span>

              <button
                type="button"
                onClick={handleCopyTemplate}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer transition-colors"
              >
                {copiedTemplate ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600 font-bold">Template Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Template</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative rounded-xl bg-slate-900 text-slate-200 p-3.5 text-xs font-mono leading-relaxed overflow-x-auto border border-slate-800 max-h-52 overflow-y-auto selection:bg-blue-600">
              <div className="text-emerald-400 font-bold pb-1 mb-1 border-b border-slate-800/80">
                To: {targetEmail}
              </div>
              <div className="text-amber-300 font-bold pb-2 mb-2 border-b border-slate-800/80">
                Subject: {defaultSubject}
              </div>
              <pre className="whitespace-pre-wrap font-mono text-slate-300 text-[11px] leading-relaxed">
                {defaultBody}
              </pre>
            </div>
          </div>

          {/* Urgent Phone Hotline Callout */}
          <div className="bg-amber-50 rounded-xl p-3 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center shrink-0">
                <Phone className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="font-bold">Need emergency repair right now?</p>
                <p className="text-[11px] text-amber-700">Call our 24/7 dispatch hotline directly</p>
              </div>
            </div>
            <a 
              href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs shrink-0 transition-colors"
            >
              {COMPANY_INFO.phone}
            </a>
          </div>

        </div>

      </div>
    </div>
  );
}


