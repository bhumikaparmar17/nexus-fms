'use client';

import React from 'react';

export default function EnvironmentalPage() {
  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── Page Header Banner ────────────────────────────────────── */}
      <div className="py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Environmental Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Nexus Facilities Management Services • Environmental Sustainability Standards
          </p>
        </div>
      </div>

      {/* ── Environmental Sections (Screenshot 2.59.47 AM) ──────────── */}
      <div className="max-w-4xl mx-auto py-14 px-4 sm:px-8 space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
        
        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">1. PURPOSE</h2>
          <p>
            We are committed to minimising the impact of our daily operational activities on the environment. Throughout our business we will:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Meet or exceed all environmental legislation that relates to the Company.</li>
            <li>Continually monitor and improve our operational efficiency across the West Midlands.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">2. MINIMISE WASTE BY:</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Accepting that although paper is still necessary for business use, we will aim to ensure that only critical documents are printed.</li>
            <li>Ensuring that all confidential paper is shredded and recycled through our contracted paper disposal company.</li>
            <li>Providing for all non-confidential paper along with card, plastic, tins and cans are recycled through our contracted refuse company.</li>
            <li>Recycling all used printer toners, and in turn, use previously recycled toners.</li>
            <li>Evaluating operations and ensuring they are as efficient as possible, utilising technology to further reduce any operational waste.</li>
            <li>Actively promote the recycling of waste both internally and amongst customers and suppliers where possible.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">3. IMPROVE OUR ENVIRONMENTAL PERFORMANCE BY:</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Raising staff awareness of environmental issues and enlist their support in improving the Company's performance.</li>
            <li>Measuring our impact on the environment and setting targets for on-going improvement.</li>
            <li>Conducting the majority of the business electronically via email and system links to reduce the need to print letters and produce waste.</li>
            <li>Raising awareness, encouraging participation and training employees in environmental matters.</li>
            <li>Reducing the amount of energy we consume through the introduction of energy saving schemes.</li>
            <li>Utilise the best technology to facilitate the most convenient appointments for clients, in order to reduce travel distances and lower van emissions.</li>
            <li>Communicate all environmental aims and objectives to employees and external stakeholders.</li>
          </ul>
          <p className="pt-2 text-slate-600 italic">
            This policy is the basis for our on-going environmental focus and will be used to measure and support any activities that are undertaken in order to reduce our operational impact.
          </p>
        </section>

      </div>

    </div>
  );
}
