'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ALL_FAQS } from '../data/content';
import { IMAGES } from '../data/images';
import FaqAccordion from '../components/FaqAccordion';
import CtaBanner from '../components/CtaBanner';

export default function SolarEVPage({ onOpenQuote }) {
  const solarFaqs = ALL_FAQS.filter(f => f.category === 'solar-ev' || f.category === 'general');

  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Page Header Banner ────────────────────────────────────── */}
      <div className="relative py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Solar Panel & EV
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Clean energy generation, battery storage, and smart EV charging infrastructure.
          </p>
        </div>
      </div>

      {/* ── 2. Renewable Solutions Overview (Screenshot 2.52.13 AM) ──── */}
      <section className="py-16 px-4 sm:px-8 max-w-5xl mx-auto text-center space-y-5">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
          Professional Solar PV & Electric Vehicle Charging Solutions
        </h2>

        <p className="text-xs sm:text-sm text-slate-600 max-w-3xl mx-auto leading-relaxed">
          Power your property with renewable energy and prepare for the future with professional solar panel and EV charger installations from Nexus FMS.
        </p>

        <p className="text-xs sm:text-sm text-slate-600 max-w-3xl mx-auto leading-relaxed">
          We help homeowners, landlords, commercial property owners and businesses reduce energy costs, increase efficiency and transition to cleaner, more sustainable energy solutions. Whether you're looking to install a new EV charger, generate your own electricity with solar panels, or combine both into one complete system, our team is here to help.
        </p>
      </section>

      {/* ── 3. 3 Renewable Services Cards (Screenshot 2.52.13 AM & 3.00.09 AM) */}
      <section className="py-12 px-4 sm:px-8 bg-slate-50 border-y border-slate-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h3 className="text-2xl font-extrabold text-[#071933]">Services</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* 1. Solar Panel Installation */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
              <div className="h-52 overflow-hidden bg-slate-100">
                <img 
                  src={IMAGES.solarPanels} 
                  alt="Solar Panel Installation" 
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">01.</span>
                  <h4 className="text-base font-bold text-[#071933]">Solar Panel Installation</h4>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    Generate your own renewable electricity and reduce your reliance on the grid with high-quality solar PV systems tailored to your property’s energy needs.
                  </p>
                </div>
                <div className="pt-3">
                  <button 
                    onClick={onOpenQuote}
                    className="text-xs font-bold text-[#071933] hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Request Solar Quote</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* 2. EV Chargers */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
              <div className="h-52 overflow-hidden bg-slate-100">
                <img 
                  src={IMAGES.evCharger} 
                  alt="EV Chargers" 
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">02.</span>
                  <h4 className="text-base font-bold text-[#071933]">EV Charger Installation</h4>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    We install smart electric vehicle chargers for homes, workplaces and commercial premises, providing safe, reliable and convenient charging for your vehicle.
                  </p>
                </div>
                <div className="pt-3">
                  <button 
                    onClick={onOpenQuote}
                    className="text-xs font-bold text-[#071933] hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Request EV Quote</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Battery Storage */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
              <div className="h-52 overflow-hidden bg-slate-100">
                <img 
                  src={IMAGES.batteryStorage} 
                  alt="Solar and Battery Storage" 
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">03.</span>
                  <h4 className="text-base font-bold text-[#071933]">Solar & Battery Storage</h4>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    Store excess solar energy for use during the evening or when electricity prices are higher, helping you maximize your energy savings and energy independence.
                  </p>
                </div>
                <div className="pt-3">
                  <button 
                    onClick={onOpenQuote}
                    className="text-xs font-bold text-[#071933] hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Request Battery Quote</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ── 4. Frequently asked questions (Solar Panel & EV) ─────────── */}
      <FaqAccordion 
        items={solarFaqs} 
        title="Frequently asked questions" 
        categorySubtitle="Solar Panel & EV" 
      />

      {/* ── 5. Reusable CTA Banner ───────────────────────────────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

    </div>
  );
}
