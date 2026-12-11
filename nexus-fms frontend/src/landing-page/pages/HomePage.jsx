'use client';

import React, { useState } from 'react';
import { 
  Phone, ArrowRight, ShieldCheck, ChevronLeft, ChevronRight,
  Zap, Wrench, Droplet, Sparkles, Paintbrush, Award, Clock
} from 'lucide-react';
import { COMPANY_INFO, TESTIMONIALS } from '../data/content';
import { IMAGES } from '../data/images';
import CtaBanner from '../components/CtaBanner';
import BeforeAfterGallery from '../components/BeforeAfterGallery';

export default function HomePage({ setActivePage, onOpenQuote }) {
  const [testimonialIndex, setTestimonialIndex] = useState(0);

  const nextTestimonial = () => {
    setTestimonialIndex((prev) => (prev + 1) % TESTIMONIALS.length);
  };

  const prevTestimonial = () => {
    setTestimonialIndex((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  };

  const currentTestimonial = TESTIMONIALS[testimonialIndex];

  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Hero Section (Image 2.46.27 AM) ─────────────────────────── */}
      <section className="relative overflow-hidden py-12 lg:py-20 px-4 sm:px-8 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left: Branded Van Image */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-white bg-slate-100 aspect-4/3">
              <img
                src={IMAGES.vanHero}
                alt="Nexus Facilities Management Service Van"
                className="w-full h-full object-cover"
                loading="eager"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#071933]/40 via-transparent to-transparent" />
            </div>

            {/* Float badge */}
            <div className="absolute -bottom-4 -right-4 bg-white p-4 rounded-xl shadow-xl border border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 text-[#071933] flex items-center justify-center font-bold">
                <ShieldCheck className="w-6 h-6 text-blue-800" />
              </div>
              <div>
                <p className="text-xs font-black text-[#071933]">SafeContractor Approved</p>
                <p className="text-[10px] text-slate-500">Government & Commercial Certified</p>
              </div>
            </div>
          </div>

          {/* Right: Welcome Content */}
          <div className="lg:col-span-6 space-y-6">
            <span className="text-xs font-extrabold uppercase tracking-widest text-slate-400 block">
              WELCOME TO
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#071933] tracking-tight leading-tight">
              Nexus Facilities Management Services
            </h1>

            {/* Blue Pill Tag */}
            <div className="inline-block bg-[#071933] text-white text-xs font-bold px-4 py-1.5 rounded-full tracking-wide">
              {COMPANY_INFO.tagline}
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Nexus FMS provides reliable and professional electrical, plumbing, general repairs, painting & decorating, and cleaning services throughout the <strong className="text-slate-800">Birmingham, Dudley, Coventry, Wolverhampton, Walsall</strong>, and surrounding areas. We're committed to quality, reliability, and exceptional service for every home or business we work with.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={onOpenQuote}
                className="bg-[#071933] hover:bg-[#0c2e5e] text-white font-bold text-xs sm:text-sm px-6 py-3.5 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer"
              >
                <span>Request A Quote</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#071933] border-2 border-[#071933] hover:bg-[#071933] hover:text-white px-5 py-3 rounded-lg transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>{COMPANY_INFO.phone}</span>
              </a>
            </div>

            {/* Stat Counters */}
            <div className="pt-6 grid grid-cols-2 gap-6 border-t border-slate-200">
              <div>
                <div className="text-2xl sm:text-3xl font-black text-[#071933]">
                  {COMPANY_INFO.experienceYears}
                </div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Years Experience
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-black text-[#071933]">
                  {COMPANY_INFO.satisfiedCustomers}
                </div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Satisfied Customers
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ── 2. Our Services Section (Image 2.46.27 AM) ────────────────── */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
              Our Services
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Whether it's fixing electrical issues, repairing leaks, refreshing walls, or deep cleaning — Nexus FMS have got you covered. Our trusted professionals make sure your home always looks and feels its best.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-bold text-[#071933]">
              Nexus FMS Provides you Reliable Home Maintenance Solutions
            </p>
            <button
              onClick={onOpenQuote}
              className="bg-[#071933] hover:bg-blue-950 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              Get A Quote
            </button>
          </div>
        </div>

        {/* 5 Service Cards with Image (Electrical, General Repairs, Plumbing, Cleaning, Painting) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { title: 'Electrical', page: 'handyman', img: IMAGES.doorLock, icon: Zap },
            { title: 'General Repairs', page: 'handyman', img: IMAGES.sinkCabinet, icon: Wrench },
            { title: 'Plumbing', page: 'handyman', img: IMAGES.teamHero, icon: Droplet },
            { title: 'Cleaning', page: 'handyman', img: IMAGES.cleaner, icon: Sparkles },
            { title: 'Painting & Decorating', page: 'handyman', img: IMAGES.painterRoller, icon: Paintbrush },
          ].map((srv, idx) => (
            <div 
              key={idx}
              onClick={() => setActivePage(srv.page)}
              className="group cursor-pointer rounded-xl overflow-hidden border border-slate-200 hover:border-[#071933] hover:shadow-lg transition-all duration-200 bg-white"
            >
              <div className="h-44 sm:h-48 overflow-hidden bg-slate-100">
                <img
                  src={srv.img}
                  alt={srv.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
              </div>
              <div className="p-3.5 text-center bg-white border-t border-slate-100">
                <h3 className="text-xs sm:text-sm font-bold text-[#071933] group-hover:text-blue-700 transition-colors">
                  {srv.title}
                </h3>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 3. Why Choose Us Section (Image 2.46.27 AM) ────────────────── */}
      <section className="py-16 px-4 sm:px-8 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column */}
          <div className="lg:col-span-5 space-y-5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
              Why Choose Us
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              With over two decades of experience in the facilities management industry, Nexus Facilities Management Services has developed a deep understanding of our clients' complex needs. We are confident in our ability to meet their demands and provide necessary support to their properties.
            </p>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Our services are available throughout <strong className="text-slate-900 font-bold">Birmingham, Dudley, Coventry, Wolverhampton, Walsall</strong>, and the surrounding areas. Based in the heart of Birmingham, we are committed to providing exceptional service and reliability to all our clients.
            </p>
            <div className="pt-2">
              <a 
                href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 text-sm font-extrabold text-[#071933] hover:text-blue-700"
              >
                <Phone className="w-4 h-4" />
                <span>{COMPANY_INFO.phone}</span>
              </a>
            </div>
          </div>

          {/* Right Column: 4 Feature Boxes with Icons */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#071933] flex items-center justify-center">
                <Wrench className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-[#071933]">Reliable Solutions</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                We're committed to showing up when you need us most and delivering results you can depend on — every single time.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#071933] flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-[#071933]">Quality Craftsmanship</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Every repair is done with care, precision, and attention to detail to ensure long-lasting results and customer satisfaction.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#071933] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-[#071933]">Honesty & Transparency</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                We believe in clear communication, fair pricing, and keeping you informed at every step — no hidden fees, no surprises.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#071933] flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-[#071933]">Customer-Centered Service</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your comfort, time, and peace come first. We tailor our services to fit your lifestyle and make your home feel whole again.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* ── 4. About Us Preview Section (Image 2.46.27 AM) ─────────────── */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left: Giant Nexus Mark Logo */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-56 sm:w-72 h-56 sm:h-72 rounded-3xl bg-[#071933] text-white flex flex-col items-center justify-center p-8 shadow-xl text-center">
              <span className="text-7xl sm:text-8xl font-black tracking-tighter">N</span>
              <span className="font-extrabold tracking-widest text-sm uppercase mt-2">NEXUS</span>
              <span className="text-[10px] tracking-widest text-slate-400 uppercase">Facilities Management</span>
            </div>
          </div>

          {/* Right: About Us Text */}
          <div className="lg:col-span-7 space-y-5">
            <span className="text-xs font-extrabold uppercase tracking-widest text-slate-400 block">
              ABOUT US
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
              20+ Years Of Experience
            </h2>

            <div className="inline-block bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold px-3.5 py-1 rounded-full">
              Professional Home repairs you can trust
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Nexus Facilities Management Services has a history of over 20 years within the maintenance industry. We expertly maintain and enhance residential and commercial properties across England through proactive planning and swift reactive services, building lasting partnerships and becoming the trusted national leader in facilities management. We value our customers and aim to provide the best service to meet all your needs.
            </p>

            <button
              onClick={() => setActivePage('about')}
              className="bg-[#071933] hover:bg-blue-950 text-white font-bold text-xs px-6 py-3 rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              Read More
            </button>
          </div>

        </div>
      </section>

      {/* ── 5. What Our Clients Are Saying (Testimonial Slider) ────────── */}
      <section className="py-16 px-4 sm:px-8 bg-slate-50 border-y border-slate-200 text-center">
        <div className="max-w-4xl mx-auto space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
            What our clients are saying
          </h2>

          <div className="relative py-6 px-8 sm:px-14">
            <p className="text-sm sm:text-base text-slate-700 italic leading-relaxed max-w-2xl mx-auto">
              "{currentTestimonial.quote}"
            </p>

            <div className="pt-4 font-bold text-xs sm:text-sm text-[#071933]">
              {currentTestimonial.name} {currentTestimonial.role && `– ${currentTestimonial.role}`} – {currentTestimonial.location}
            </div>

            {/* Slider Navigation Arrows */}
            <div className="flex items-center justify-between absolute inset-y-0 left-0 right-0 pointer-events-none">
              <button
                onClick={prevTestimonial}
                className="pointer-events-auto p-2 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer shadow-xs"
                aria-label="Previous Testimonial"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={nextTestimonial}
                className="pointer-events-auto p-2 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer shadow-xs"
                aria-label="Next Testimonial"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Dots Indicator */}
          <div className="flex items-center justify-center gap-2 pt-2">
            {TESTIMONIALS.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setTestimonialIndex(idx)}
                className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
                  testimonialIndex === idx ? 'bg-[#071933] w-6' : 'bg-slate-300 hover:bg-slate-400'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>

        </div>
      </section>

      {/* ── 6. SafeContractor Approved Section (Image 2.46.27 AM) ──────── */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* Left: Official SafeContractor Seal Graphic */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-full border-8 border-blue-900 flex flex-col items-center justify-center text-center p-6 bg-gradient-to-br from-blue-900 to-[#071933] text-white shadow-xl">
              <ShieldCheck className="w-16 h-16 text-cyan-300 mb-2" />
              <div className="text-xl font-black tracking-wider uppercase">SafeContractor</div>
              <div className="text-[11px] font-bold text-cyan-300 uppercase tracking-widest mt-1">APPROVED</div>
              <div className="text-[9px] text-slate-300 mt-2">www.alcumusgroup.com</div>
            </div>
          </div>

          {/* Right: SafeContractor Details */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
              SafeContractor Approved
            </h2>

            <div className="inline-block bg-[#071933] text-white text-xs font-bold px-3.5 py-1 rounded-full">
              Trusted, Certified & Ready for Government Contracts
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              We're proud to announce that Nexus FMS is now SafeContractor Approved. This nationally recognised accreditation demonstrates our commitment to the highest standards of health and safety, compliance, and professional working practices.
            </p>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              As a SafeContractor-approved business, we can work with public sector organisations, government bodies, local authorities and commercial clients that require accredited contractors. Our clients can have complete confidence that we operate to recognised industry standards while delivering reliable property maintenance and facilities management services.
            </p>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Whether you need planned maintenance, reactive repairs, emergency call-outs or ongoing facilities management, Nexus FMS is a trusted partner for projects of all sizes across Birmingham and the West Midlands.
            </p>
          </div>

        </div>
      </section>

      {/* ── 7. Reusable "Fix it With Nexus FMS Today!" Banner ─────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

      {/* ── 8. Recent Work Before & After Showcase Gallery ───────────── */}
      <BeforeAfterGallery />

    </div>
  );
}
