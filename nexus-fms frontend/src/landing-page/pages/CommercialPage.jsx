'use client';

import React from 'react';
import { Phone } from 'lucide-react';
import { ALL_FAQS, COMPANY_INFO } from '../data/content';
import { IMAGES } from '../data/images';
import FaqAccordion from '../components/FaqAccordion';
import CtaBanner from '../components/CtaBanner';

export default function CommercialPage({ onOpenQuote }) {
  const commercialFaqs = ALL_FAQS.filter(f => f.category === 'commercial' || f.category === 'general');

  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Page Header Banner ────────────────────────────────────── */}
      <div className="relative py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Commercial Property Maintenance
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            SLA-backed facilities support for offices, logistics, retail, and industrial estates.
          </p>
        </div>
      </div>

      {/* ── 2. Main Commercial Overview (Screenshot 2.51.35 AM) ──────── */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Content */}
          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
              Commercial Property Maintenance
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              We provide professional, reliable and affordable Property Maintenance services to a wide range of commercial sectors across the UK including offices, leisure and industrial buildings.
            </p>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Our talented team can help you with a broad range of services, notably:
            </p>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
              {[
                'Plumbing & heating',
                'Electrical & Lighting',
                'General repairs and maintenance',
                'Roof and window repairs',
                'External property upkeep',
                'Painting and decorating',
                'Fire/door & exit repairs',
                'General odd jobs and handyman tasks'
              ].map((bullet, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#071933]" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={onOpenQuote}
                className="bg-[#071933] hover:bg-blue-950 text-white font-bold text-xs px-6 py-3 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Request A Quote
              </button>
              <a
                href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-2 text-xs font-bold text-[#071933] hover:text-blue-800"
              >
                <Phone className="w-4 h-4" />
                <span>{COMPANY_INFO.phone}</span>
              </a>
            </div>
          </div>

          {/* Right Image */}
          <div className="lg:col-span-6 rounded-2xl overflow-hidden shadow-2xl border-4 border-white aspect-4/3 bg-slate-100">
            <img
              src={IMAGES.plumberBoiler}
              alt="Commercial property engineer servicing heating system"
              className="w-full h-full object-cover"
            />
          </div>

        </div>
      </section>

      {/* ── 3. Frequently asked questions (Commercial Property) ──────── */}
      <FaqAccordion 
        items={commercialFaqs} 
        title="Frequently asked questions" 
        categorySubtitle="Commercial Property Maintenance" 
      />

      {/* ── 4. Reusable CTA Banner ───────────────────────────────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

    </div>
  );
}
