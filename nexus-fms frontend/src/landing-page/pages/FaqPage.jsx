'use client';

import React, { useState } from 'react';
import { ALL_FAQS } from '../data/content';
import FaqAccordion from '../components/FaqAccordion';
import CtaBanner from '../components/CtaBanner';

export default function FaqPage({ onOpenQuote }) {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = [
    { id: 'all', label: 'All FAQs' },
    { id: 'general', label: 'General FAQ' },
    { id: 'handyman', label: 'Handyman' },
    { id: 'estate-agents', label: 'Estate Agents' },
    { id: 'landlords', label: 'Landlords' },
    { id: 'commercial', label: 'Commercial' },
    { id: 'solar-ev', label: 'Solar & EV' },
    { id: 'emergency', label: 'Emergency' },
  ];

  const displayedFaqs = selectedCategory === 'all' 
    ? ALL_FAQS 
    : ALL_FAQS.filter(f => f.category === selectedCategory);

  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Page Header Banner (Screenshot 2.54.10 AM) ───────────── */}
      <div className="relative py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-3">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Frequently Asked Questions - FAQ's
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
            At Nexus FMS, we provide reliable facilities management and property maintenance services across Birmingham and the West Midlands. Below are answers to common questions about our residential maintenance, commercial property maintenance, emergency repairs, planned maintenance, and specialist services.
          </p>
        </div>
      </div>

      {/* ── 2. Category Filter Tabs ──────────────────────────────────── */}
      <div className="bg-slate-50 border-b border-slate-200 py-4 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#071933] text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── 3. Accordion with Real-time Search ───────────────────────── */}
      <FaqAccordion
        items={displayedFaqs}
        title="Frequently asked questions"
        categorySubtitle={categories.find(c => c.id === selectedCategory)?.label}
      />

      {/* ── 4. Reusable CTA Banner ───────────────────────────────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

    </div>
  );
}
