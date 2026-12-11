'use client';

import React from 'react';
import { ALL_FAQS, COMPANY_INFO } from '../data/content';
import { IMAGES } from '../data/images';
import FaqAccordion from '../components/FaqAccordion';
import CtaBanner from '../components/CtaBanner';

export default function EstateAgentsPage({ onOpenQuote, setActivePage }) {
  const estateFaqs = ALL_FAQS.filter(f => f.category === 'estate-agents' || f.category === 'general');

  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Page Header Banner ────────────────────────────────────── */}
      <div className="relative py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Estate Agents
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Hassle-free repairs, fast tenant liaison, and guaranteed 24-hour quoting.
          </p>
        </div>
      </div>

      {/* ── 2. How We Work With Estate Agents (4 Steps) ─────────────── */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
            How We Work With Estate Agents
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Step 01 */}
          <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs text-center space-y-3 relative group hover:border-[#071933] transition-colors">
            <div className="w-12 h-12 rounded-full border-2 border-[#071933] text-[#071933] font-black text-lg flex items-center justify-center mx-auto">
              01
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Send the job description or work order to our co-ordination team – <a href={`mailto:${COMPANY_INFO.email}`} className="text-blue-800 font-bold hover:underline">{COMPANY_INFO.email}</a>
            </p>
          </div>

          {/* Step 02 */}
          <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs text-center space-y-3 relative group hover:border-[#071933] transition-colors">
            <div className="w-12 h-12 rounded-full border-2 border-[#071933] text-[#071933] font-black text-lg flex items-center justify-center mx-auto">
              02
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Our team will contact the tenant to set up a convenient time to visit their property and produce a quote. This quote will be sent to you within 24 hours.
            </p>
          </div>

          {/* Step 03 */}
          <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs text-center space-y-3 relative group hover:border-[#071933] transition-colors">
            <div className="w-12 h-12 rounded-full border-2 border-[#071933] text-[#071933] font-black text-lg flex items-center justify-center mx-auto">
              03
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Upon approval of the quote, we will promptly coordinate a convenient time with the tenant to execute the works at their earliest convenience.
            </p>
          </div>

          {/* Step 04 */}
          <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs text-center space-y-3 relative group hover:border-[#071933] transition-colors">
            <div className="w-12 h-12 rounded-full border-2 border-[#071933] text-[#071933] font-black text-lg flex items-center justify-center mx-auto">
              04
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Once the job is completed we will send the proof of works and await the approval from yourselves and the landlord. Once approved we would then send the invoice.
            </p>
          </div>

        </div>
      </section>

      {/* ── 3. Our Devotion to Estate Agents ─────────────────────────── */}
      <section className="py-16 px-4 sm:px-8 bg-slate-50 border-y border-slate-200">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-7 space-y-5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
              Our Devotion to Estate Agents
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Nexus FMS has forged valuable partnerships with a diverse range of real estate professionals, including residential agents, property managers, and commercial building experts. With our extensive expertise, Nexus FMS excels at accommodating a wide array of property types, ensuring we can meet all your maintenance needs with confidence.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={onOpenQuote}
                className="bg-[#071933] hover:bg-blue-950 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Enquire Now
              </button>
              <button
                onClick={() => setActivePage('contact')}
                className="border border-[#071933] text-[#071933] hover:bg-slate-200 font-bold text-xs px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                Contact Now
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl overflow-hidden shadow-xl border-4 border-white">
            <img
              src={IMAGES.forSaleBoard}
              alt="To Let and For Sale boards"
              className="w-full h-72 object-cover"
            />
          </div>

        </div>
      </section>

      {/* ── 4. Estate Agent Testimonial (Screenshot 2.50.22 AM) ───────── */}
      <section className="py-16 px-4 sm:px-8 max-w-4xl mx-auto text-center space-y-4">
        <h3 className="text-xl font-bold text-[#071933]">What Estate Agents Says About Us</h3>
        <p className="text-sm sm:text-base text-slate-700 italic max-w-2xl mx-auto leading-relaxed">
          "I recently had a major plumbing issue in an apartment I manage and Nexus were able to fix it quickly and efficiently. They were very professional and courteous, and they made the process simple from start to finish! Would definitely use them again."
        </p>
        <div className="pt-2 font-bold text-xs text-[#071933]">
          Pete Dobleday (Residential Property Letting Agent)<br />
          <span className="text-slate-500 font-normal">Robb Walters</span>
        </div>
      </section>

      {/* ── 5. Frequently asked questions (Estate Agents) ────────────── */}
      <FaqAccordion 
        items={estateFaqs} 
        title="Frequently asked questions" 
        categorySubtitle="Estate Agents" 
      />

      {/* ── 6. Reusable CTA Banner ───────────────────────────────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

    </div>
  );
}
