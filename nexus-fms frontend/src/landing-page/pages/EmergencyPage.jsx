'use client';

import React from 'react';
import { Phone, AlertTriangle, Zap, Droplet, KeyRound } from 'lucide-react';
import { ALL_FAQS, COMPANY_INFO } from '../data/content';
import { IMAGES } from '../data/images';
import FaqAccordion from '../components/FaqAccordion';
import CtaBanner from '../components/CtaBanner';

export default function EmergencyPage({ onOpenQuote }) {
  const emergencyFaqs = ALL_FAQS.filter(f => f.category === 'emergency' || f.category === 'general');

  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Page Header Banner ────────────────────────────────────── */}
      <div className="relative py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-2 bg-red-600/90 text-white text-xs font-black uppercase px-3 py-1 rounded-full animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5" /> 24/7 Rapid Attendance
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Emergency Call-Out
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Immediate dispatch for burst pipes, severe electrical failure, and secure lockouts.
          </p>
        </div>
      </div>

      {/* ── 2. Main Emergency Split Card (Screenshot 2.53.00 AM) ─────── */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="rounded-2xl overflow-hidden shadow-2xl border border-slate-200 grid grid-cols-1 lg:grid-cols-12">
          
          {/* Left Technician Photo */}
          <div className="lg:col-span-6 bg-slate-900 min-h-[380px]">
            <img
              src={IMAGES.handshake}
              alt="Nexus Emergency response technicians handshake"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Right Navy Blue Content Box */}
          <div className="lg:col-span-6 bg-[#071933] text-white p-8 sm:p-12 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-400">
                24/7 Rapid Response
              </span>

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Emergency Call-Out
              </h2>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                At Nexus FMS, we provide a 24/7 365 day emergency call out for all your property maintenance needs.
              </p>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Our engineers range from multi-skilled operatives through to heating engineers and electricians to ensure we cover a full scope of services. We ensure we send the right engineer to get the issue resolved first time.
              </p>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Our record of providing this service is exemplary, with a success rate of 100% acceptance and attendance and the majority of jobs being attended to within two hours of receiving the initial call.
              </p>

              <div className="pt-2">
                <span className="text-xs font-bold text-white block mb-2">Services include:</span>
                <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-200">
                  <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Electrical</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg">
                    <Droplet className="w-3.5 h-3.5 text-blue-400" />
                    <span>Plumbing</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg">
                    <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Locksmith</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-blue-900/60 space-y-3">
              <p className="text-xs text-slate-300">
                Are you facing an emergency? Please contact us and we will aim to resolve your problem as soon as possible!
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={onOpenQuote}
                  className="bg-white hover:bg-slate-100 text-[#071933] font-extrabold text-xs px-6 py-3 rounded-lg shadow-md transition-colors cursor-pointer"
                >
                  Book Now
                </button>
                <a
                  href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`}
                  className="bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs px-6 py-3 rounded-lg shadow-md transition-colors flex items-center gap-2"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call {COMPANY_INFO.phone}</span>
                </a>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ── 3. Frequently asked questions (Emergency Maintenance) ─────── */}
      <FaqAccordion 
        items={emergencyFaqs} 
        title="Frequently asked questions" 
        categorySubtitle="Emergency Maintenance" 
      />

      {/* ── 4. Reusable CTA Banner ───────────────────────────────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

    </div>
  );
}
