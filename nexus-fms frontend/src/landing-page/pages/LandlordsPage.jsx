'use client';

import React from 'react';
import { ALL_FAQS } from '../data/content';
import { IMAGES } from '../data/images';
import FaqAccordion from '../components/FaqAccordion';
import CtaBanner from '../components/CtaBanner';

export default function LandlordsPage({ onOpenQuote }) {
  const landlordFaqs = ALL_FAQS.filter(f => f.category === 'landlords' || f.category === 'general');

  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Page Header Banner ────────────────────────────────────── */}
      <div className="relative py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Landlord & Homeowners
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Protecting property value, tenant satisfaction, and compliance peace of mind.
          </p>
        </div>
      </div>

      {/* ── 2. Reasons: Why Reliable Home Maintenance Matters ───────── */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Keeping a home in top condition requires constant care and attention. Whether you're a homeowner or a landlord, a reliable maintenance service can be a valuable asset for several reasons.
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#071933]">
            Reasons: Why Reliable Home Maintenance Matters
          </h2>
        </div>

        {/* 3 Cards (Screenshot 2.50.59 AM) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card 1: Peace Of Mind */}
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-xs space-y-4 p-5 flex flex-col justify-between">
            <div className="h-44 rounded-lg overflow-hidden bg-slate-100">
              <img src={IMAGES.livingRoomPeace} alt="Peace of mind clean living room" className="w-full h-full object-cover" />
            </div>
            <div className="space-y-2 flex-1">
              <h3 className="text-base font-bold text-[#071933]">Peace Of Mind</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Knowing you have a team of skilled professionals to tackle those unexpected repairs or ongoing maintenance tasks provides peace of mind. You can focus on enjoying your home without worrying about DIY projects or finding qualified contractors for minor issues.
              </p>
            </div>
          </div>

          {/* Card 2: Save Time and Money */}
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-xs space-y-4 p-5 flex flex-col justify-between">
            <div className="h-44 rounded-lg overflow-hidden bg-slate-100">
              <img src={IMAGES.clockPeace} alt="Save time and money clock" className="w-full h-full object-cover" />
            </div>
            <div className="space-y-2 flex-1">
              <h3 className="text-base font-bold text-[#071933]">Save Time and Money</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                While some repairs might seem simple, attempting them yourself can be time-consuming and lead to costly mistakes. A handyman can fix problems efficiently and correctly the first time, saving you valuable time and potential repair expenses down the road.
              </p>
            </div>
          </div>

          {/* Card 3: Preventative Maintenance */}
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-xs space-y-4 p-5 flex flex-col justify-between">
            <div className="h-44 rounded-lg overflow-hidden bg-slate-100">
              <img src={IMAGES.drillRepair} alt="Preventative Maintenance hands with drill" className="w-full h-full object-cover" />
            </div>
            <div className="space-y-2 flex-1">
              <h3 className="text-base font-bold text-[#071933]">Preventative Maintenance</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Regular maintenance can help identify and address minor issues before they become major problems. This can save you money on repairs and extend the lifespan of your appliances and home systems.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* ── 3. Frequently asked questions (Landlord & Homeowners) ────── */}
      <FaqAccordion 
        items={landlordFaqs} 
        title="Frequently asked questions" 
        categorySubtitle="Landlord & Homeowners" 
      />

      {/* ── 4. Reusable CTA Banner ───────────────────────────────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

    </div>
  );
}
