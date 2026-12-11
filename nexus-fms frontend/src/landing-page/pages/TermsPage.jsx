'use client';

import React from 'react';

export default function TermsPage() {
  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── Page Header Banner ────────────────────────────────────── */}
      <div className="py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Terms & Conditions
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Maintenance Agreement • Nexus Facilities Management Services
          </p>
        </div>
      </div>

      {/* ── Terms Content (Screenshot 2.56.45 AM) ───────────────────── */}
      <div className="max-w-4xl mx-auto py-14 px-4 sm:px-8 space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
        
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
          <p className="font-bold text-[#071933]">Maintenance Agreement General Terms & Conditions</p>
          <p className="text-slate-500 text-xs">Governing all residential, landlord, estate agency, and commercial facilities contracts.</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">1. INTERPRETATION</h2>
          <p>
            1.1 In these terms and conditions, "Contract" refers to any contract between Nexus Facilities Management Services and the Customer for the provision of maintenance services. "Contracted Hours" refers to 08:30 to 17:00 Monday to Friday, excluding public bank holidays in England. "Customer" denotes the person, firm, or company purchasing maintenance services. "Services" refers to planned and reactive maintenance, electrical, plumbing, carpentry, cleaning, and decorating services.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">2. APPLICATION OF TERMS</h2>
          <p>
            2.1 The order constitutes an offer by the Customer to purchase Services in accordance with these Conditions. The order shall only be deemed accepted when Nexus Facilities Management Services issues written or electronic acceptance or commences works on site.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">3. MAINTENANCE SERVICE</h2>
          <p>
            3.1 Nexus Facilities Management Services shall provide routine, planned, and emergency maintenance services with reasonable care, skill, and diligence using vetted and insured operatives.
          </p>
          <p>
            3.2 All replacement parts and materials installed shall comply with British Standards and manufacturer specifications.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">4. DURATION</h2>
          <p>
            4.1 The Contract shall commence on the agreed commencement date. For ongoing commercial maintenance contracts, the agreement shall continue for the agreed term unless terminated by either party giving not less than 30 days prior written notice.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">5. PRICE & QUOTATIONS</h2>
          <p>
            5.1 Quotations remain valid for 30 calendar days from issue. All prices quoted are subject to applicable VAT at the prevailing rate unless explicitly stated otherwise.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">6. PAYMENT</h2>
          <p>
            6.1 Payment is due immediately upon completion of works or within agreed credit terms (e.g. 14 or 30 days for approved estate agents and commercial accounts). Failure to settle within agreed terms may result in statutory interest charges under the Late Payment of Commercial Debts Act.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">7. CUSTOMER'S OBLIGATIONS</h2>
          <p>
            7.1 The Customer shall provide safe, unobstructed access to the property, ensure water and electrical supplies are accessible, and notify operatives of any known hazards (e.g. asbestos or live wiring risks).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">8. LIMITATION OF LIABILITY</h2>
          <p>
            8.1 Nothing in these Conditions limits or excludes liability for death or personal injury caused by negligence or fraud. Nexus FMS maintains comprehensive public liability insurance (£5,000,000) and employers' liability insurance (£10,000,000).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">9. CANCELLATION</h2>
          <p>
            9.1 Routine service visits cancelled with less than 24 hours notice may be subject to a nominal call-out or admin fee to cover allocated engineer time.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">10. FORCE MAJEURE</h2>
          <p>
            10.1 Neither party shall be in breach of this agreement if delayed by natural disasters, severe weather, civil emergencies, or other events beyond reasonable control.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">11. GOVERNING LAW & JURISDICTION</h2>
          <p>
            11.1 This agreement and any dispute arising from it shall be governed by and construed in accordance with the laws of England and Wales. Both parties submit to the exclusive jurisdiction of the English courts.
          </p>
        </section>

      </div>

    </div>
  );
}
