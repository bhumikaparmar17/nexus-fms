'use client';

import React from 'react';
import { Phone, Mail, MapPin } from 'lucide-react';
import { InstagramIcon, LinkedinIcon, FacebookIcon, TwitterIcon } from './SocialIcons';
import { COMPANY_INFO } from '../data/content';

export default function Footer({ setActivePage }) {
  const handleNav = (pageId) => {
    setActivePage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="w-full bg-[#f8fafc] border-t border-slate-200">
      {/* Upper Footer Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">

          {/* Column 1: Brand & Working Hours */}
          <div className="space-y-4">
            <button
              onClick={() => handleNav('home')}
              className="flex items-center gap-3 text-left group cursor-pointer focus:outline-hidden"
            >
              <div className="w-10 h-10 flex items-center justify-center bg-[#071933] rounded-lg shadow-sm">
                <span className="text-white font-black text-xl tracking-tighter">N</span>
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-[#071933] tracking-widest text-base uppercase">
                  NEXUS
                </span>
                <span className="text-[9px] tracking-[0.2em] font-semibold text-slate-500 uppercase">
                  Facilities Management
                </span>
              </div>
            </button>

            <div className="pt-2 text-xs text-slate-600 space-y-1.5 font-medium">
              <p className="font-semibold text-slate-800">Working Hours:</p>
              <p>Monday - Friday</p>
              <p className="text-slate-500">9:00 AM – 5:30 PM</p>
              <p className="pt-1">Saturday</p>
              <p className="text-slate-500">9:00 AM – 2:00 PM</p>
              <p className="pt-1 text-red-600 font-bold">24/7 Emergency Line Available</p>
            </div>
          </div>

          {/* Column 2: Contact Details & Social */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-[#071933] tracking-wide uppercase">
              Contact Details
            </h4>
            <div className="text-xs text-slate-600 space-y-3">
              <a
                href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`}
                className="flex items-start gap-2.5 hover:text-[#071933] transition-colors"
              >
                <Phone className="w-4 h-4 text-[#071933] shrink-0 mt-0.5" />
                <span className="font-semibold text-slate-700">{COMPANY_INFO.phone}</span>
              </a>

              <a
                href={`mailto:${COMPANY_INFO.email}`}
                className="flex items-start gap-2.5 hover:text-[#071933] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#071933] shrink-0 mt-0.5" />
                <span>{COMPANY_INFO.email}</span>
              </a>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#071933] shrink-0 mt-0.5" />
                <span>
                  4 Pritchett Street, Unit 10<br />
                  Birmingham, B6 4EH England
                </span>
              </div>
            </div>

            {/* Social Icons (as seen in screenshots) */}
            <div className="pt-2 flex items-center gap-2.5">
              <a
                href="https://www.instagram.com/nexusfms/"
                target="_blank"
                rel="noreferrer"
                className="w-7 h-7 rounded-full bg-slate-200 hover:bg-[#071933] hover:text-white flex items-center justify-center text-slate-700 transition-colors"
                aria-label="Instagram"
              >
                <InstagramIcon className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://www.linkedin.com/company/allpurposemaintenance/?originalSubdomain=uk"
                target="_blank"
                rel="noreferrer"
                className="w-7 h-7 rounded-full bg-slate-200 hover:bg-[#071933] hover:text-white flex items-center justify-center text-slate-700 transition-colors"
                aria-label="LinkedIn"
              >
                <LinkedinIcon className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://www.facebook.com/Nexusfms1/"
                target="_blank"
                rel="noreferrer"
                className="w-7 h-7 rounded-full bg-slate-200 hover:bg-[#071933] hover:text-white flex items-center justify-center text-slate-700 transition-colors"
                aria-label="Facebook"
              >
                <FacebookIcon className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://x.com/nexusfms"
                target="_blank"
                rel="noreferrer"
                className="w-7 h-7 rounded-full bg-slate-200 hover:bg-[#071933] hover:text-white flex items-center justify-center text-slate-700 transition-colors"
                aria-label="Twitter / X"
              >
                <TwitterIcon className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noreferrer"
                className="w-7 h-7 rounded-full bg-slate-200 hover:bg-[#071933] hover:text-white flex items-center justify-center text-slate-700 transition-colors text-xs font-bold"
                aria-label="TikTok"
              >
                ♪
              </a>
            </div>
          </div>

          {/* Column 3: Quick Links */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-[#071933] tracking-wide uppercase">
              Quick Links
            </h4>
            <ul className="text-xs text-slate-600 space-y-2">
              <li>
                <button onClick={() => handleNav('home')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('about')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  About us
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('handyman')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  Handyman Services
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('estate-agents')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  Estate Agents
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('landlords')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  Landlords & Homeowners
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('commercial')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  Commercial Property Maintenance
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('emergency')} className="hover:text-red-700 font-semibold transition-colors cursor-pointer">
                  Emergency Call Out
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('contact')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  Contact us
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Useful Links (Policies from Screenshots) */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-[#071933] tracking-wide uppercase">
              Useful Links
            </h4>
            <ul className="text-xs text-slate-600 space-y-2">
              <li>
                <button onClick={() => handleNav('csr-policy')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  CSR Policy
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('privacy-policy')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('terms-conditions')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  Terms & Conditions
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('environmental-policy')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  Environmental Policy
                </button>
              </li>
              <li>
                <button onClick={() => handleNav('slavery-statement')} className="hover:text-[#071933] transition-colors cursor-pointer">
                  Slavery & Human Trafficking
                </button>
              </li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom Accreditation & Copyright Bar (Exact match to screenshot) */}
      <div className="w-full bg-[#071933] text-white py-5 px-4 sm:px-8 border-t border-[#122e5a]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">

          {/* Accreditation Badges (PQS Health & Safety, PQS PAS91 Bronze, ISO, ICO) */}
          <div className="flex flex-wrap items-center gap-3">
            {/* PQS Health & Safety Approved */}
            <div className="flex items-center gap-1.5 bg-[#174626] border border-emerald-500/40 rounded px-2.5 py-1 text-[10px] font-bold tracking-tight text-white shadow-xs">
              <span className="bg-emerald-400 text-emerald-950 px-1 rounded text-[8px]">PQS</span>
              <span>Health & Safety Approved</span>
            </div>

            {/* PQS PAS91 Bronze Approved */}
            <div className="flex items-center gap-1.5 bg-[#52290f] border border-amber-500/40 rounded px-2.5 py-1 text-[10px] font-bold tracking-tight text-white shadow-xs">
              <span className="bg-amber-400 text-amber-950 px-1 rounded text-[8px]">PQS</span>
              <span>PAS91 Bronze SSIP</span>
            </div>

            {/* ISO 45001:2018 Certified */}
            <div className="flex items-center gap-1.5 bg-[#0b3164] border border-blue-400/40 rounded px-2.5 py-1 text-[10px] font-bold tracking-tight text-white shadow-xs">
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              <span>ISO 45001:2018</span>
            </div>

            {/* ICO */}
            <div className="flex items-center gap-1 bg-[#10223d] border border-slate-600 rounded px-2 py-1 text-[10px] font-black tracking-widest text-white shadow-xs">
              <span>ico.</span>
            </div>
          </div>

          {/* Copyright */}
          <div className="text-xs text-slate-300 text-center md:text-right font-normal">
            © 2025 Nexus Facilities Management Services. All Rights Reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
