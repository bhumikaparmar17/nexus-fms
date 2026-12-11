'use client';

import React from 'react';

export default function CsrPolicyPage() {
  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── Page Header Banner ────────────────────────────────────── */}
      <div className="py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            CSR Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Corporate Social Responsibility Policy • Nexus Facilities Management Services
          </p>
        </div>
      </div>

      {/* ── CSR Policy Sections (Screenshot 2.58.26 AM) ─────────────── */}
      <div className="max-w-4xl mx-auto py-14 px-4 sm:px-8 space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
        
        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">1. PURPOSE</h2>
          <p>
            We recognise that the delivery of our service has a direct impact on the environment and local community and that we have a responsibility to be a good neighbour, a good employer and a responsible consumer of resources. We undertake the following in order to contribute to our community and mitigate our impact on the environment.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">2. SCOPE</h2>
          <p className="font-semibold text-slate-800">Our responsibility to our Employees:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>To support and encourage employees to be involved in charitable activities within the local community.</li>
            <li>To ensure that employees have the opportunity to realise their full potential and have the tools necessary to develop and grow through training, both compulsory and optional.</li>
            <li>To operate an open door policy allowing employees to raise any concerns with line managers and HR and to ensure that employees are not victimised for doing so.</li>
            <li>To ensure that each employee’s traditions and beliefs are respected, and encourage and promote diversity throughout the organisation.</li>
            <li>To maintain communication with employees so as to ensure this and all other policies are actively exercised and can be improved.</li>
            <li>To support and understand employee well-being, ensuring staff are encouraged to maintain an appropriate work-life balance.</li>
          </ul>

          <p className="font-semibold text-slate-800 pt-2">Our Business responsibilities:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>To minimise our usage of electricity by ensuring all electrical appliances, where possible, are switched off at the end of each day.</li>
            <li>To adhere to all relevant legislation surrounding our industry and, where necessary, seek legal advice in order to ensure honest trade.</li>
            <li>To support charitable initiatives that align with company values to be reviewed annually through the CSR strategy.</li>
            <li>To compete fairly within our industry.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">3. BRIBERY</h2>
          <p>
            To comply with the Bribery Act 2010 and any amendments made to such legislation and acts. To make certain that no employee working on behalf of the Company shall accept or offer a bribe.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">4. GIFTS</h2>
          <p>
            To maintain that no employee shall accept personal gifts from customers or suppliers that could influence business decisions.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">5. CONFLICTS OF INTEREST</h2>
          <p>
            To instill on our employees that they must respect the privacy of each member of the company and avoid situations where personal interests conflict with professional responsibilities.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">6. ENVIRONMENTAL</h2>
          <p>
            To have a separate Environmental Policy which addresses all issues surrounding this area. We are committed to delivering on all of our individual environmental targets, minimising waste, and adopting electric fleet options.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">7. CUSTOMERS</h2>
          <p>
            To constantly strive to provide efficient, value for money, high quality and dependable services to all customers. To ensure all employees act in an honest, polite, and professional manner when dealing with residents.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">8. EMPLOYMENT & EQUALITY</h2>
          <p>
            To create equal opportunities for all employees in line with the Equality Act 2010. We celebrate diversity across our workforce and actively recruit from Birmingham and West Midlands communities.
          </p>
        </section>

      </div>

    </div>
  );
}
