'use client';

import React, { useState } from 'react';
import { IMAGES } from '../data/images';
import { Eye } from 'lucide-react';

export default function BeforeAfterGallery() {
  const [selectedTag, setSelectedTag] = useState('All');
  const [activeImage, setActiveImage] = useState(null);

  const tags = ['All', 'Plumbing', 'Electrical', 'Painting', 'Carpentry', 'Commercial', 'Emergency'];

  const filteredProjects = selectedTag === 'All' 
    ? IMAGES.gallery.slice(0, 15) 
    : IMAGES.gallery.filter(p => p.tag === selectedTag || p.categories?.includes(selectedTag));

  const fallbackImage = 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=600&q=80';

  return (
    <section className="w-full py-16 px-4 sm:px-8 bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto">
        <div className="text-center space-y-2 mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
            Real Proof of Quality
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933]">
            Our Recent Work & Project Gallery
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto">
            From emergency repairs to full property turnarounds across Birmingham, Dudley, and the West Midlands.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {tags.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                selectedTag === tag 
                  ? 'bg-[#071933] text-white shadow-xs' 
                  : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Grid of items with category filtering */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {filteredProjects.map((item) => {
            const imgSrc = item.image || fallbackImage;

            return (
              <div 
                key={item.id}
                onClick={() => setActiveImage(item)}
                className="group relative h-40 sm:h-48 rounded-xl overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 border border-slate-200 cursor-pointer bg-slate-200"
              >
                <img
                  src={imgSrc}
                  alt={item.title}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = fallbackImage;
                  }}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  loading="lazy"
                />
                
                {/* Overlay Badge */}
                <div className="absolute top-2 left-2 bg-[#071933]/80 backdrop-blur-xs text-white text-[9px] font-bold px-2 py-0.5 rounded">
                  {item.tag}
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-[#071933]/90 via-[#071933]/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2.5 text-white">
                  <p className="text-[11px] font-bold leading-tight">{item.title}</p>
                  <span className="text-[9px] text-blue-300 flex items-center gap-1 mt-1">
                    <Eye className="w-3 h-3" /> View Details
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Lightbox Modal */}
        {activeImage && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in">
            <div className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl">
              <img 
                src={activeImage.image || fallbackImage} 
                alt={activeImage.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = fallbackImage;
                }}
                className="w-full h-72 sm:h-96 object-cover" 
              />
              <div className="p-6 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded">
                    {activeImage.tag} Project
                  </span>
                  <button 
                    onClick={() => setActiveImage(null)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-900 px-3 py-1 bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <h3 className="text-lg font-bold text-[#071933]">{activeImage.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Completed to SafeContractor and UK building regulation standards by the Nexus Facilities Management team in Birmingham. Fully inspected and signed off with photo documentation.
                </p>
              </div>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
