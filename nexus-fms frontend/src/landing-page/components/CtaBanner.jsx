'use client';

import React from 'react';
import { IMAGES } from '../data/images';

export default function CtaBanner({ onBookNow }) {
  return (
    <section className="w-full bg-[#05162e] text-white py-12 px-4 sm:px-8 border-y border-[#102b54] overflow-hidden">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
        
        {/* Left Technician Photo */}
        <div className="w-48 sm:w-60 h-44 sm:h-52 shrink-0 rounded-xl overflow-hidden shadow-2xl border border-blue-900/40 relative">
          <img 
            src={IMAGES.technicianWorking} 
            alt="Nexus maintenance engineer at work" 
            className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#05162e]/70 via-transparent to-transparent" />
        </div>

        {/* Center Text & Button */}
        <div className="flex-1 text-center space-y-3 px-2">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-400">
            No More Delays
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Fix it With Nexus FMS Today!
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
            Nexus Facility Management Services provides you professionals for home repairs and maintenance. Book in 30 seconds, get results that last.
          </p>
          <div className="pt-2">
            <a
              href="https://form.typeform.com/to/Dh2ByoSz?typeform-source=allpurposemaintenance.typeform.com"
              onClick={(e) => {
                if (onBookNow) {
                  e.preventDefault();
                  onBookNow();
                }
              }}
              className="bg-white hover:bg-slate-100 text-[#071933] font-extrabold text-xs sm:text-sm px-7 py-3 rounded-lg shadow-lg hover:shadow-xl transition-all cursor-pointer inline-flex items-center gap-2"
            >
              Book Now
            </a>
          </div>
        </div>

        {/* Right Technician Photo */}
        <div className="w-48 sm:w-60 h-44 sm:h-52 shrink-0 rounded-xl overflow-hidden shadow-2xl border border-blue-900/40 relative">
          <img 
            src={IMAGES.ctaTech2} 
            alt="Nexus certified tradesperson" 
            className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#05162e]/70 via-transparent to-transparent" />
        </div>

      </div>
    </section>
  );
}
