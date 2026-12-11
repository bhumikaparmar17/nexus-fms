'use client';

import React from 'react';
import { ShieldCheck, Users } from 'lucide-react';
import { IMAGES } from '../data/images';
import CtaBanner from '../components/CtaBanner';

export default function AboutPage({ onOpenQuote }) {
  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Page Header Banner ────────────────────────────────────── */}
      <div className="relative py-16 px-4 sm:px-8 bg-[#071933] text-white overflow-hidden text-center">
        <div className="absolute inset-0 opacity-20">
          <img 
            src={IMAGES.teamHero} 
            alt="Maintenance tools background" 
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            About Us
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Delivering excellence, reliability, and precision across Birmingham and the West Midlands.
          </p>
        </div>
      </div>

      {/* ── 2. 20+ Years Of Experience Section (Screenshot 2.47.18 AM) ─ */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left: 2 Technicians Photo */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden shadow-xl border-4 border-white bg-slate-100">
              <img
                src={IMAGES.techniciansDouble}
                alt="Two Nexus maintenance engineers with tools and ladder"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right: Copy & Button */}
          <div className="lg:col-span-7 space-y-5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
              About Us
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight leading-snug">
              20+ Years Of Experience. Fixing Anything Inside Your House
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Nexus Facilities Management Services has a history of over 20 years within the maintenance industry.
            </p>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              At Nexus we operate with Integrity, Honesty and Respect. We value our customers and aim to provide the best service to meet all your needs.
            </p>

            <div className="pt-2">
              <button
                onClick={onOpenQuote}
                className="bg-[#071933] hover:bg-blue-950 text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Request A Quote
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* ── 3. Blue Stats Bar (Image 2.47.18 AM) ──────────────────────── */}
      <section className="w-full bg-[#071933] text-white py-10 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-blue-900/60">
          
          <div className="p-3">
            <div className="text-3xl sm:text-4xl font-black text-white">20+</div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mt-1">
              Years of Experience
            </div>
          </div>

          <div className="p-3 pt-6 md:pt-3">
            <div className="text-3xl sm:text-4xl font-black text-white">500+</div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mt-1">
              Satisfied Customers
            </div>
          </div>

          <div className="p-3 pt-6 md:pt-3">
            <div className="text-3xl sm:text-4xl font-black text-white">50%</div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mt-1">
              Save Upto 50% On Maintenance Costs
            </div>
          </div>

          <div className="p-3 pt-6 md:pt-3">
            <div className="text-3xl sm:text-4xl font-black text-white">100%</div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mt-1">
              Competent & Insured
            </div>
          </div>

        </div>
      </section>

      {/* ── 4. Mission Statement (Image 2.47.18 AM) ──────────────────── */}
      <section className="py-16 px-4 sm:px-8 text-center bg-slate-50 border-b border-slate-200">
        <div className="max-w-3xl mx-auto space-y-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
            Mission Statement
          </h2>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-medium">
            To expertly maintain and enhance residential and commercial properties across England through proactive planning and swift reactive services, building lasting partnerships and becoming the trusted national leader in facilities management.
          </p>
        </div>
      </section>

      {/* ── 5. Why Choose Us? (4 Card 2x2 Grid) ──────────────────────── */}
      <section className="py-16 px-4 sm:px-8 max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
            Why Choose Us?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs space-y-2">
            <h3 className="text-base font-bold text-[#071933]">20+ Years in Business</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              With a 20 year track record, Nexus have a structured growth plan to ensure exceptional service delivery to all our clients and customers.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs space-y-2">
            <h3 className="text-base font-bold text-[#071933]">Fully Insured Trained Staff</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Our staff is security cleared, fully trained with in-house certifications, and skilled in reactive callouts, high-quality cleaning, and general maintenance.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs space-y-2">
            <h3 className="text-base font-bold text-[#071933]">Guaranteed Quality Of Work</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              We ensure top service levels through a strong quality control process backed by training and industry accreditations.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs space-y-2">
            <h3 className="text-base font-bold text-[#071933]">24/7/365 Availability</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Our 24/7 help desk is ready to offer immediate assistance on any emergency reactive call outs, day or night. Join us and get our best services.
            </p>
          </div>

        </div>
      </section>

      {/* ── 6. Our Services Area (Image 2.47.18 AM) ───────────────────── */}
      <section className="py-16 px-4 sm:px-8 bg-slate-50 border-t border-slate-200">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933]">
              Our Services Area
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2">
              We provide our services in the following area of England:
            </p>
            <p className="text-base sm:text-lg font-bold text-[#071933] mt-1">
              Birmingham, Dudley, Coventry, Wolverhampton, Walsall
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden shadow-xl border-4 border-white aspect-16/9 max-w-4xl mx-auto">
            <img
              src={IMAGES.plumberBoiler}
              alt="Nexus engineer servicing boiler system in service area"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* ── 7. Fix it With Nexus FMS CTA Banner ──────────────────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

    </div>
  );
}
