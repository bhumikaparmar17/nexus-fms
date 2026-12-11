'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Phone, Mail, Clock, ChevronDown, Menu, X, ArrowRight, LogIn
} from 'lucide-react';
import { COMPANY_INFO, SERVICES_LIST } from '../data/content';

export default function Navbar({ activePage, setActivePage, onOpenQuote }) {
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const hoverTimerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setServicesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    setServicesOpen(true);
  };

  const handleMouseLeave = () => {
    hoverTimerRef.current = setTimeout(() => {
      setServicesOpen(false);
    }, 200);
  };

  const toggleDropdown = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    setServicesOpen((prev) => !prev);
  };

  const handleNav = (pageId) => {
    setActivePage(pageId);
    setServicesOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white shadow-xs">
      {/* Top Announcement Bar (Matches Screenshots) */}
      <div className="bg-[#0b1c38] text-white text-xs font-medium py-2 px-4 sm:px-8 border-b border-[#142b52]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-slate-200 text-center md:text-left">
            <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span>
              <strong className="text-white">Monday - Friday:</strong> 9am - 5:30pm &nbsp;|&nbsp; 
              <strong className="text-white">Saturday:</strong> 9am - 2pm
            </span>
          </div>

          <div className="flex items-center gap-6">
            <a 
              href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`} 
              className="flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-blue-400" />
              <span>{COMPANY_INFO.phone}</span>
            </a>
            <a 
              href={`mailto:${COMPANY_INFO.email}`} 
              className="flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-blue-400" />
              <span>{COMPANY_INFO.email}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between">
        {/* Brand Logo */}
        <button 
          onClick={() => handleNav('home')} 
          className="flex items-center gap-3.5 text-left group cursor-pointer focus:outline-hidden"
        >
          {/* Stylized Nexus Mark */}
          <div className="relative w-10 h-10 flex items-center justify-center bg-[#071933] rounded-lg shadow-sm group-hover:scale-105 transition-transform">
            <span className="text-white font-black text-xl tracking-tighter">N</span>
            <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-blue-500 rounded-full border-2 border-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-[#071933] tracking-widest text-lg leading-tight uppercase font-sans">
              NEXUS
            </span>
            <span className="text-[10px] tracking-[0.2em] font-semibold text-slate-500 uppercase">
              Facilities Management
            </span>
          </div>
        </button>

        {/* Desktop Nav Items */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-700">
          <button 
            onClick={() => handleNav('home')}
            className={`transition-colors cursor-pointer py-1 ${activePage === 'home' ? 'text-[#071933] font-bold border-b-2 border-[#071933]' : 'hover:text-[#071933]'}`}
          >
            Home
          </button>

          <button 
            onClick={() => handleNav('about')}
            className={`transition-colors cursor-pointer py-1 ${activePage === 'about' ? 'text-[#071933] font-bold border-b-2 border-[#071933]' : 'hover:text-[#071933]'}`}
          >
            About Us
          </button>

          {/* Services Dropdown */}
          <div 
            ref={dropdownRef}
            className="relative"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <div
              className={`flex items-center gap-1 transition-colors py-1 ${
                ['services', 'handyman', 'estate-agents', 'landlords', 'commercial', 'solar-ev', 'emergency'].includes(activePage) 
                  ? 'text-[#071933] font-bold border-b-2 border-[#071933]' 
                  : 'text-slate-700 hover:text-[#071933]'
              }`}
            >
              <button 
                type="button"
                onClick={() => handleNav('services')}
                className="cursor-pointer focus:outline-hidden"
              >
                <span>Services</span>
              </button>

              <button
                type="button"
                onClick={toggleDropdown}
                className="p-1 cursor-pointer hover:text-blue-600 focus:outline-hidden transition-colors rounded-sm"
                aria-label="Toggle Services dropdown"
                aria-expanded={servicesOpen}
              >
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${servicesOpen ? 'rotate-180 text-blue-600' : ''}`} />
              </button>
            </div>

            {servicesOpen && (
              <div className="absolute top-full left-0 pt-2 z-50">
                <div className="w-72 bg-white rounded-xl shadow-xl border border-slate-100 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Our Specialised Services
                  </div>
                  {SERVICES_LIST.map((srv) => (
                    <button
                      key={srv.id}
                      onClick={() => handleNav(srv.id)}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-[#071933] transition-colors cursor-pointer group"
                    >
                      <span>{srv.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button 
            onClick={() => handleNav('blog')}
            className={`transition-colors cursor-pointer py-1 ${activePage === 'blog' || activePage === 'blog-post' ? 'text-[#071933] font-bold border-b-2 border-[#071933]' : 'hover:text-[#071933]'}`}
          >
            Blog
          </button>

          <button 
            onClick={() => handleNav('faq')}
            className={`transition-colors cursor-pointer py-1 ${activePage === 'faq' ? 'text-[#071933] font-bold border-b-2 border-[#071933]' : 'hover:text-[#071933]'}`}
          >
            FAQ
          </button>

          <button 
            onClick={() => handleNav('contact')}
            className={`transition-colors cursor-pointer py-1 ${activePage === 'contact' ? 'text-[#071933] font-bold border-b-2 border-[#071933]' : 'hover:text-[#071933]'}`}
          >
            Contact Us
          </button>
        </nav>

        {/* Action Buttons */}
        <div className="hidden sm:flex items-center gap-3">
          <a
            href="/login"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#071933] px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>Login</span>
          </a>

          <a
            href="https://form.typeform.com/to/Dh2ByoSz?typeform-source=allpurposemaintenance.typeform.com"
            target="_blank" rel="noopener noreferrer"
            className="bg-[#071933] hover:bg-[#0c2b57] text-white text-xs font-bold px-4 py-2.5 rounded-lg shadow-sm hover:shadow transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <span>Request A Quote</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Mobile actions: Direct Login button + Menu trigger */}
        <div className="flex lg:hidden items-center gap-2">
          <a
            href="/login"
            className="flex items-center gap-1.5 text-xs font-bold text-white bg-[#071933] hover:bg-[#0c2b57] px-3 py-1.5 rounded-lg shadow-2xs transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Login</span>
          </a>

          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 text-slate-700 hover:text-slate-900 focus:outline-hidden"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-6 py-5 shadow-2xl animate-in slide-in-from-top duration-200">
          <div className="flex flex-col gap-3 font-semibold text-slate-800">
            <button 
              onClick={() => handleNav('home')} 
              className="text-left py-2 border-b border-slate-100"
            >
              Home
            </button>
            <button 
              onClick={() => handleNav('about')} 
              className="text-left py-2 border-b border-slate-100"
            >
              About Us
            </button>
            
            <div className="py-2 border-b border-slate-100">
              <span className="text-xs uppercase font-bold text-slate-400 block mb-2">Services</span>
              <div className="grid grid-cols-1 gap-2 pl-3">
                {SERVICES_LIST.map((srv) => (
                  <button 
                    key={srv.id} 
                    onClick={() => handleNav(srv.id)}
                    className="text-left text-sm text-slate-600 hover:text-[#071933] py-1"
                  >
                    • {srv.title}
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={() => handleNav('blog')} 
              className="text-left py-2 border-b border-slate-100"
            >
              Blog & News
            </button>
            <button 
              onClick={() => handleNav('faq')} 
              className="text-left py-2 border-b border-slate-100"
            >
              Frequently Asked Questions
            </button>
            <button 
              onClick={() => handleNav('contact')} 
              className="text-left py-2 border-b border-slate-100"
            >
              Contact Us
            </button>

            <div className="pt-3 flex flex-col gap-2.5">
              <a
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full bg-blue-50 text-[#071933] border border-blue-200 py-2.5 rounded-lg font-bold text-sm text-center flex items-center justify-center gap-2 shadow-2xs"
              >
                <LogIn className="w-4 h-4 text-blue-600" />
                <span>Staff & Contractor Login</span>
              </a>
              <a
                href="https://form.typeform.com/to/Dh2ByoSz?typeform-source=allpurposemaintenance.typeform.com"
                target="_blank" rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full bg-[#071933] text-white py-3 rounded-lg font-bold text-sm text-center shadow-sm block"
              >
                Request A Free Quote
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
