'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ALL_FAQS } from '../data/content';
import { IMAGES } from '../data/images';
import FaqAccordion from '../components/FaqAccordion';
import CtaBanner from '../components/CtaBanner';

export default function HandymanPage({ onOpenQuote }) {
  const handymanFaqs = ALL_FAQS.filter(f => f.category === 'handyman' || f.category === 'general');

  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Page Header Banner ────────────────────────────────────── */}
      <div className="relative py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Handyman Services
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Friendly, dependable, and multi-skilled tradespeople across the West Midlands.
          </p>
        </div>
      </div>

      {/* ── 2. Overview Section with Handyman Image (Screenshot 2.49.42 AM) */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Text */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-sm text-slate-700 leading-relaxed">
              Don't let those odd jobs and home improvement projects pile up any longer! Here at Nexus FMS, we're your friendly and reliable handyman service in the Midlands. We tackle a wide range of tasks, big or small, to keep your home or garden in tip-top shape.
            </p>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-[#071933]">Whether you need help with:</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                {['General repairs', 'Carpentry', 'Painting and decorating', 'Minor plumbing and electrical work', 'Garden repairs'].map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-800 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              We understand that tackling DIY projects can be time-consuming and frustrating. That's why we offer a stress-free solution, taking the hassle out of your home improvement to-do list.
            </p>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <h3 className="text-sm font-bold text-[#071933]">Benefits of using our Handyman services:</h3>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {[
                  'Experienced and trustworthy professionals',
                  'Competitive rates and FREE quotes',
                  'Quick and reliable service',
                  'We handle all the tricky jobs, so you don’t have to!'
                ].map((b, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#071933]" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2">
              <button
                onClick={onOpenQuote}
                className="bg-[#071933] hover:bg-blue-950 text-white font-bold text-xs px-6 py-3 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Book A Handyman
              </button>
            </div>
          </div>

          {/* Right Handyman Image */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="rounded-2xl overflow-hidden shadow-2xl border-4 border-white max-w-sm">
              <img
                src={IMAGES.handymanApron}
                alt="Smiling Nexus handyman with tools"
                className="w-full h-auto object-cover"
              />
            </div>
          </div>

        </div>
      </section>

      {/* ── 3. 3 Detailed Services (Screenshot 2.49.42 AM) ───────────── */}
      <section className="py-16 px-4 sm:px-8 bg-slate-50 border-y border-slate-200">
        <div className="max-w-6xl mx-auto space-y-16">
          
          {/* 1. General Repairs */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5 order-2 md:order-1 rounded-xl overflow-hidden shadow-md">
              <img src={IMAGES.doorLock} alt="General Repairs door lock" className="w-full h-64 object-cover" />
            </div>
            <div className="md:col-span-7 order-1 md:order-2 space-y-3">
              <h3 className="text-xl font-extrabold text-[#071933]">1. General Repairs</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                General repairs encompass a wide range of tasks that keep your home functioning smoothly. Those everyday fixes might seem simple, like assembling furniture, fixing loose cabinet doors or drawers, replacing damaged trim, hanging shelves and pictures, or installing blinds or curtain rods. However, attempting these repairs yourself, especially without the proper tools or experience, can sometimes lead to bigger problems.
              </p>
            </div>
          </div>

          {/* 2. Painting & Decorating */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-3">
              <h3 className="text-xl font-extrabold text-[#071933]">2. Painting & Decorating</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                We provide painting and decorating services for many different types of situations, whether that’s redecorating damaged walls, full property repaints or redecorating after damage to the property. Our services include:
              </p>
              <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                <li>Restoration solutions: plaster patching, skimming cracks, mould treatment.</li>
                <li>Refreshing rooms: high durability trade emulsions, woodwork satinwood, clean lines.</li>
              </ul>
            </div>
            <div className="md:col-span-5 rounded-xl overflow-hidden shadow-md">
              <img src={IMAGES.painterRoller} alt="Painter with roller" className="w-full h-64 object-cover" />
            </div>
          </div>

          {/* 3. Minor Plumbing & Electrical Work */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5 order-2 md:order-1 rounded-xl overflow-hidden shadow-md">
              <img src={IMAGES.plumberBoiler} alt="Plumbing and electrical repair" className="w-full h-64 object-cover" />
            </div>
            <div className="md:col-span-7 order-1 md:order-2 space-y-3">
              <h3 className="text-xl font-extrabold text-[#071933]">3. Minor Plumbing & Electrical Work</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                We address common issues like flickering lights and faulty outlets, and more common plumbing problems including leaky faucets, clogged drains, and running toilets. Our skilled technicians can also troubleshoot and repair lighting fixtures, switches, and power points with speed and safety.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* ── 4. Frequently Asked Questions (Handyman Maintenance) ──────── */}
      <FaqAccordion 
        items={handymanFaqs} 
        title="Frequently asked questions" 
        categorySubtitle="Handyman Maintenance" 
      />

      {/* ── 5. Reusable CTA Banner ───────────────────────────────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

    </div>
  );
}
