'use client';

import React from 'react';
import { COMPANY_INFO } from '../data/content';

export default function PrivacyPolicyPage() {
  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── Page Header Banner ────────────────────────────────────── */}
      <div className="py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Nexus Facilities Management Services • UK GDPR & Data Protection Act 2018
          </p>
        </div>
      </div>

      {/* ── Policy Content (Screenshot 2.55.49 AM) ─────────────────── */}
      <div className="max-w-4xl mx-auto py-14 px-4 sm:px-8 space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
        
        <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-1">
          <p><strong>Effective Date:</strong> January 1, 2025</p>
          <p><strong>Data Controller:</strong> Nexus Facilities Management Services Ltd</p>
          <p><strong>Registered Address:</strong> {COMPANY_INFO.address}</p>
          <p><strong>Contact:</strong> {COMPANY_INFO.email} | {COMPANY_INFO.phone}</p>
        </div>

        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#071933]">1. Information We Collect</h2>
          <p>
            We collect personal information necessary to deliver property maintenance, emergency repairs, facilities management, and customer support. This includes:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Contact details: Name, email address, telephone numbers, postal address.</li>
            <li>Property access details: Keyholder instructions, tenant contact information, access timings.</li>
            <li>Job service records: Photographs of maintenance issues, inspection notes, completion certificates, and signature confirmations.</li>
            <li>Financial information: Invoicing details, payment processing records, and transaction histories.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#071933]">2. How We Use Your Data</h2>
          <p>
            Nexus FMS operates strictly in compliance with the UK General Data Protection Regulation (UK GDPR). Your data is utilized solely for:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Executing agreed facilities management and maintenance agreements.</li>
            <li>Coordinating appointments between technicians, landlords, estate agents, and residents.</li>
            <li>Generating quotations, statutory compliance certificates (Gas Safe, EICR), and billing invoices.</li>
            <li>Maintaining health, safety, and operational quality records under SafeContractor and ISO 45001 standards.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#071933]">3. Data Sharing & Third Parties</h2>
          <p>
            We never sell, rent, or trade your personal data. We only share essential job information with vetted, certified contractors or suppliers where required to complete specialist services (e.g. scaffolding erection or specialist asbestos survey). All partners are bound by strict non-disclosure and data privacy agreements.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#071933]">4. Data Retention & Your Rights</h2>
          <p>
            Under UK data protection law, you have rights including access to your data, correction of inaccurate details, deletion under certain conditions, and restriction of processing. To exercise any of these rights, contact our Data Protection Officer at <a href={`mailto:${COMPANY_INFO.email}`} className="text-blue-900 underline font-semibold">{COMPANY_INFO.email}</a>.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#071933]">5. Regulatory Authority</h2>
          <p>
            Nexus FMS is registered with the Information Commissioner's Office (ICO). You have the right to lodge a complaint with the ICO if you believe our data handling practices violate applicable regulations.
          </p>
        </section>

      </div>

    </div>
  );
}
