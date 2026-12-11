'use client';

import React from 'react';

export default function SlaveryStatementPage() {
  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── Page Header Banner ────────────────────────────────────── */}
      <div className="py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
            Slavery and Human Trafficking Statement
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Modern Slavery Act 2015 Compliance • Nexus Facilities Management Services
          </p>
        </div>
      </div>

      {/* ── Slavery Statement Sections (Screenshot 2.59.14 AM) ──────── */}
      <div className="max-w-4xl mx-auto py-14 px-4 sm:px-8 space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
        
        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">1. PURPOSE</h2>
          <p>
            We are committed to ensuring that there is no slavery or human trafficking in our supply chains or in any part of our business. Our Anti-slavery Policy reflects our commitment to acting ethically and with integrity in all our business relationships and to implementing and enforcing effective systems and controls to ensure slavery and human trafficking is not taking place anywhere in our supply chains.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">2. SUPPLIER ADHERENCE TO OUR VALUES AND ETHICS</h2>
          <p>
            We have a zero tolerance approach to modern slavery and expect the same level of commitment in respect of our values and ethics from any and all organisations with which we conduct business. For the avoidance of doubt, we will not willingly or knowingly conduct business with any organisation that is in any way involved in slavery or human trafficking.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">3. EMPLOYEE AWARENESS</h2>
          <p>
            To ensure a high level of understanding of the risks of modern slavery and human trafficking in our supply chains and our business, our anti-slavery policy is available to our staff.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm sm:text-base font-bold text-[#071933]">4. FURTHER STEPS</h2>
          <p>
            We have a commitment to ensure a respectful and professional working environment, free from discrimination and with an adherence to the appropriate employment laws. This approach to mutual respect amongst our employees is pervasive throughout the Group and consolidated within the policies of the business and the employee handbook.
          </p>
          <p className="pt-2">
            This statement is made pursuant to section 54(1) of the Modern Slavery Act 2015 and constitutes our Group's slavery and human trafficking statement for the current financial year. This statement will be reviewed and published annually.
          </p>
        </section>

      </div>

    </div>
  );
}
