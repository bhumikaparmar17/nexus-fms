import React, { useState } from 'react';
import { Phone, Mail, MapPin, ExternalLink, Copy, Check, FileText } from 'lucide-react';
import { COMPANY_INFO } from '../data/content';

export default function ContactPage() {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  const targetEmail = 'maintenance@nexusfms.com';
  const defaultSubject = '🚨 New Inquiry / Maintenance Quote - Birmingham';

  const defaultBody = `Hi Nexus Maintenance Team,

I would like to request an estimate / inquiry for property maintenance work. Below are my details:

• Customer Name: Rahul Sharma
• Contact Phone: 0121 769 1767
• Contact Email: rahul@example.com
• Property Address: 4 Pritchett Street, Birmingham, B6 4EH
• Preferred Date: 28/09/2026
• Services Needed: Plumbing, Electrical, General Repairs

Job Description / Notes:
Water pipe leaking under kitchen sink. Please provide an estimate and earliest inspection slot.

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
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Page Header Banner (Screenshot 2.54.43 AM) ───────────── */}
      <div className="relative py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-3">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
            Contact Nexus FMS for Property Maintenance & Facilities Management Services
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Need reliable property maintenance or facilities management support? Contact Nexus FMS today for professional repair, maintenance, and emergency services across Birmingham and the West Midlands. Our team supports homeowners, landlords, estate agents, and businesses with dependable maintenance solutions.
          </p>
        </div>
      </div>

      {/* ── 2. Get In Touch & Form Section ───────────────────────────── */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Left Column: Contact Information */}
          <div className="lg:col-span-5 space-y-6">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
              Get in Touch
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight leading-tight">
              Let’s Start the Conversation Today.
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              We’re here to answer your questions, discuss your needs, and provide the right solutions for your home repairs.
            </p>

            <div className="pt-4 space-y-4 text-xs sm:text-sm">
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#071933] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-700 block">Phone:</span>
                  <a href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`} className="text-blue-900 font-bold hover:underline">
                    {COMPANY_INFO.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#071933] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-700 block">Maintenance & Quotes Email:</span>
                  <a href="mailto:maintenance@nexusfms.com" className="text-blue-900 font-bold hover:underline font-mono">
                    maintenance@nexusfms.com
                  </a>
                  <span className="text-[11px] text-slate-500 block">
                    General: <a href="mailto:info@nexusfms.com" className="hover:underline">info@nexusfms.com</a>
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#071933] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-700 block">Address:</span>
                  <p className="text-slate-600">
                    4 Pritchett Street, Unit 10<br />
                    Birmingham, B6 4EH England
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
              <p className="font-bold text-slate-800">Support Hours:</p>
              <p>Monday – Friday: 9:00 AM – 5:30 PM</p>
              <p>Saturday: 9:00 AM – 2:00 PM</p>
              <p className="text-red-700 font-semibold pt-1">24/7/365 Emergency Dispatch On Call</p>
            </div>
          </div>

          {/* Right Column: Direct Email Dispatch Card (Screenshot Replacement) */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xl space-y-6">
            
            {/* Header */}
            <div className="border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="p-1.5 rounded-lg bg-blue-100 text-blue-800">
                  <Mail className="w-5 h-5" />
                </span>
                <h3 className="text-xl font-bold text-[#071933]">
                  Direct Email & Quote Desk
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-600">
                Send your maintenance request directly to our Birmingham operations team for the fastest response.
              </p>
            </div>

            {/* Official Maintenance Mailbox Box */}
            <div className="bg-gradient-to-r from-slate-900 to-[#071933] rounded-xl p-5 text-white shadow-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-blue-300 block">
                    Official Maintenance Mailbox
                  </span>
                  <span className="text-lg sm:text-xl font-bold text-white font-mono tracking-tight select-all">
                    maintenance@nexusfms.com
                  </span>
                  <p className="text-xs text-slate-300 mt-1">
                    Directly monitored by Birmingham duty managers & dispatch team
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 active:bg-white/30 text-white text-xs font-semibold transition-colors cursor-pointer border border-white/15 shrink-0 self-start sm:self-auto"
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

            {/* 1-Click Action Buttons */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block">
                1-Click Instant Email Actions:
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleOpenGmail}
                  className="bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold py-3.5 px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.272H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"/>
                  </svg>
                  <span>Open in Gmail (Pre-filled)</span>
                  <ExternalLink className="w-4 h-4 opacity-80" />
                </button>

                <button
                  type="button"
                  onClick={handleOpenDefaultMail}
                  className="bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold py-3.5 px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs hover:border-slate-400 transition-colors cursor-pointer"
                >
                  <Mail className="w-4 h-4 text-slate-600 shrink-0" />
                  <span>Default Mail (Outlook / Apple)</span>
                </button>
              </div>

              <p className="text-xs text-slate-500 pt-1">
                👉 Click karte hi aapke browser me <strong>Gmail compose</strong> khul jayega jisme subject aur ready-made quote format pehle se bhara hoga.
              </p>
            </div>

            {/* Pre-formatted Quote Template Box */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Pre-written Email Template (Dummy Quote):</span>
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

              <div className="relative rounded-xl bg-slate-900 text-slate-200 p-4 text-xs font-mono leading-relaxed overflow-x-auto border border-slate-800 max-h-56 overflow-y-auto selection:bg-blue-600">
                <div className="text-emerald-400 font-bold pb-1 mb-1 border-b border-slate-800/80">
                  To: maintenance@nexusfms.com
                </div>
                <div className="text-amber-300 font-bold pb-2 mb-2 border-b border-slate-800/80">
                  Subject: {defaultSubject}
                </div>
                <pre className="whitespace-pre-wrap font-mono text-slate-300 text-xs leading-relaxed">
                  {defaultBody}
                </pre>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span className="flex items-center gap-1.5 font-medium">
                ✅ 24-Hour Review & Fast Quote
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                ✅ Certified & Insured Engineers
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                ✅ Transparent Pricing
              </span>
            </div>

          </div>

        </div>
      </section>

      {/* ── 3. Embedded Birmingham Map Section (Screenshot 2.54.43 AM) ─ */}
      <section className="w-full border-t border-slate-200 bg-slate-100">
        <div className="max-w-7xl mx-auto p-4 sm:p-8">
          <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-300 h-80 sm:h-96 bg-slate-200 flex items-center justify-center">
            {/* Interactive OpenStreetMap iframe for 4 Pritchett Street Birmingham B6 4EH */}
            <iframe
              title="Nexus FMS Office Location"
              width="100%"
              height="100%"
              frameBorder="0"
              scrolling="no"
              marginHeight="0"
              marginWidth="0"
              src="https://www.openstreetmap.org/export/embed.html?bbox=-1.895%2C52.485%2C-1.875%2C52.495&amp;layer=mapnik&amp;marker=52.490%2C-1.885"
              className="w-full h-full filter saturate-150"
            />
            {/* Marker card simulation matching screenshot */}
            <div className="absolute top-4 left-4 sm:top-8 sm:left-8 bg-white p-4 rounded-xl shadow-2xl border border-slate-200 max-w-xs space-y-1 text-xs">
              <div className="font-extrabold text-[#071933] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-red-600" />
                <span>Nexus FMS Head Office</span>
              </div>
              <p className="text-slate-600 text-[11px]">
                4 Pritchett Street, Unit 10, Birmingham B6 4EH
              </p>
              <a 
                href="https://maps.google.com/?q=4+Pritchett+Street+Birmingham+B6+4EH" 
                target="_blank" 
                rel="noreferrer"
                className="text-blue-700 font-bold hover:underline flex items-center gap-1 text-[11px] pt-1"
              >
                <span>Get Driving Directions</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
