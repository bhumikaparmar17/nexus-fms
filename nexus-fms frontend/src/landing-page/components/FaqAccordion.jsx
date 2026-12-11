'use client';

import React, { useState } from 'react';
import { ChevronDown, Search, Link2, Check } from 'lucide-react';
import { FacebookIcon, TwitterIcon, LinkedinIcon, InstagramIcon } from './SocialIcons';

export default function FaqAccordion({ items, title = "Frequently asked questions", categorySubtitle = "" }) {
  const [openIndex, setOpenIndex] = useState(0); // first item open by default like screenshots
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedIndex, setCopiedIndex] = useState(null);

  const filteredItems = items.filter(item => 
    item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCopyLink = (idx) => {
    navigator.clipboard?.writeText(window.location.href);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <section className="w-full py-12 px-4 sm:px-8 bg-white">
      <div className="max-w-4xl mx-auto">
        
        {/* Header with Search (as shown in image 2.54.10 AM) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071933] tracking-tight">
              {title}
            </h2>
            {categorySubtitle && (
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mt-1">
                {categorySubtitle}
              </span>
            )}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              placeholder="Looking for something?"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-3 pr-9 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-[#071933]"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
          </div>
        </div>

        {/* FAQ Accordion List */}
        <div className="divide-y divide-slate-200 mt-4">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              No matching questions found for "{searchQuery}".
            </div>
          ) : (
            filteredItems.map((faq, idx) => {
              const isOpen = openIndex === idx;

              return (
                <div key={idx} className="border-b border-slate-200">
                  <button
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full py-4 text-left flex items-center justify-between gap-4 hover:text-blue-900 transition-colors group cursor-pointer focus:outline-hidden"
                  >
                    <span className="text-sm sm:text-base font-bold text-slate-800 group-hover:text-[#071933]">
                      {faq.question}
                    </span>
                    <div className="shrink-0 text-slate-500 group-hover:text-[#071933]">
                      <ChevronDown 
                        className={`w-5 h-5 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#071933]' : ''}`} 
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed space-y-4 animate-in fade-in duration-150">
                      <p>{faq.answer}</p>
                      
                      {/* Social links for answer */}
                      <div className="flex items-center gap-2 pt-2 text-slate-400 border-t border-slate-100">
                        <span className="text-[11px] text-slate-400 font-medium">Follow us:</span>
                        <a 
                          href="https://www.facebook.com/Nexusfms1/"
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 hover:text-[#071933] transition-colors"
                          title="Nexus FMS on Facebook"
                          aria-label="Facebook"
                        >
                          <FacebookIcon className="w-3.5 h-3.5" />
                        </a>
                        <a 
                          href="https://x.com/nexusfms"
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 hover:text-[#071933] transition-colors"
                          title="Nexus FMS on X (Twitter)"
                          aria-label="Twitter / X"
                        >
                          <TwitterIcon className="w-3.5 h-3.5" />
                        </a>
                        <a 
                          href="https://www.linkedin.com/company/allpurposemaintenance/?originalSubdomain=uk"
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 hover:text-[#071933] transition-colors"
                          title="Nexus FMS on LinkedIn"
                          aria-label="LinkedIn"
                        >
                          <LinkedinIcon className="w-3.5 h-3.5" />
                        </a>
                        <a 
                          href="https://www.instagram.com/nexusfms/"
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 hover:text-[#071933] transition-colors"
                          title="Nexus FMS on Instagram"
                          aria-label="Instagram"
                        >
                          <InstagramIcon className="w-3.5 h-3.5" />
                        </a>
                        <button 
                          onClick={() => handleCopyLink(idx)}
                          className="p-1 hover:text-[#071933] transition-colors flex items-center gap-1 text-[11px] ml-auto sm:ml-0"
                          title="Copy Link"
                        >
                          {copiedIndex === idx ? (
                            <span className="text-emerald-600 flex items-center gap-1 font-bold">
                              <Check className="w-3.5 h-3.5" /> Copied!
                            </span>
                          ) : (
                            <Link2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

      </div>
    </section>
  );
}
