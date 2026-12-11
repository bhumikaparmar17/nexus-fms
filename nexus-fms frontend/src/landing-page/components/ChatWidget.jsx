'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, X, Send, Phone, ArrowRight, ExternalLink, 
  Compass, Wrench, ShieldAlert, Building2, Home, 
  HelpCircle, FileText, CheckCircle2 
} from 'lucide-react';
import { COMPANY_INFO } from '../data/content';

export default function ChatWidget({ onOpenQuote, setActivePage }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: `Hello! 👋 Welcome to Nexus Facilities Management Services. How can we assist you with your property today? Ask any question or choose a service below to be guided directly to that landing page.`,
      route: {
        page: 'home',
        label: 'Nexus FMS Home Overview',
        path: '#home',
        description: 'Explore our complete property maintenance solutions'
      }
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isTyping]);

  const quickPrompts = [
    "Book an Emergency Call-out",
    "Handyman Prices & Availability",
    "Estate Agent Maintenance Service",
    "Request a Free Quote",
    "Commercial Facilities Management",
    "Solar PV & EV Chargers",
    "Contact & Office Details"
  ];

  const handleNavigate = (page) => {
    if (setActivePage) {
      setActivePage(page);
    }
    window.location.hash = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getSmartReply = (rawText) => {
    const text = (rawText || '').toLowerCase().trim();

    // 1. Emergency & Urgent queries
    if (
      text.includes('emergency') || 
      text.includes('urgent') || 
      text.includes('leak') || 
      text.includes('boiler') || 
      text.includes('burst') || 
      text.includes('flood') || 
      text.includes('power cut') ||
      text.includes('jaldi') ||
      text.includes('madad')
    ) {
      return {
        text: "🚨 24/7 Rapid Emergency Response: For urgent issues like burst pipes, major water leaks, boiler failure, or electrical outages, our response team is on standby 24/7 across Birmingham & West Midlands with rapid arrival in under 2 hours. Call our hotline immediately or visit our Emergency page.",
        route: {
          page: 'emergency',
          label: '24/7 Emergency Call-out Service',
          path: '#emergency',
          description: 'Rapid attendance in under 2 hours'
        },
        action: 'emergency'
      };
    }

    // 2. Handyman, trades & general repairs
    if (
      text.includes('handyman') || 
      text.includes('repair') || 
      text.includes('plumb') || 
      text.includes('tap') || 
      text.includes('sink') || 
      text.includes('door') || 
      text.includes('lock') || 
      text.includes('carpenter') || 
      text.includes('carpentry') || 
      text.includes('shelf') || 
      text.includes('furniture') || 
      text.includes('paint') || 
      text.includes('decorat') || 
      text.includes('electrical') || 
      text.includes('socket') || 
      text.includes('light') || 
      text.includes('odd job') ||
      text.includes('mistri')
    ) {
      return {
        text: "🔧 Handyman & Maintenance Trades: Our certified, multi-skilled tradespeople handle everything from plumbing repairs, door/lock fixes, flat-pack assembly, and shelf mounting to electrical fixtures and painting. All standard tools and hardware are supplied!",
        route: {
          page: 'handyman',
          label: 'Handyman Services & Rates',
          path: '#handyman',
          description: 'Explore handyman repairs, rates & booking'
        }
      };
    }

    // 3. Estate Agents & Letting
    if (
      text.includes('estate') || 
      text.includes('agent') || 
      text.includes('letting') || 
      text.includes('tenant') || 
      text.includes('tenancy') || 
      text.includes('inventory')
    ) {
      return {
        text: "🏢 Estate & Letting Agent Maintenance: We partner with letting agents across Birmingham. We contact tenants directly within 24 hours, handle secure key pickup/drop-off, and provide detailed digital proof-of-work documentation and invoice transparency.",
        route: {
          page: 'estate-agents',
          label: 'Estate Agents Maintenance Portal',
          path: '#estate-agents',
          description: 'SLA-backed property management maintenance'
        }
      };
    }

    // 4. Landlords & HMO
    if (
      text.includes('landlord') || 
      text.includes('rent') || 
      text.includes('hmo') || 
      text.includes('buy to let') || 
      text.includes('investor')
    ) {
      return {
        text: "🏠 Landlord Maintenance Services: Dedicated support for private landlords and property portfolios. We provide fast tenant emergency call-outs, routine maintenance, end-of-tenancy refresh, and full compliance safety certificates.",
        route: {
          page: 'landlords',
          label: 'Landlord Maintenance Solutions',
          path: '#landlords',
          description: 'Protect rental yields with proactive maintenance'
        }
      };
    }

    // 5. Commercial & Corporate
    if (
      text.includes('commercial') || 
      text.includes('office') || 
      text.includes('retail') || 
      text.includes('business') || 
      text.includes('warehouse') || 
      text.includes('facility') || 
      text.includes('corporate') || 
      text.includes('hvac')
    ) {
      return {
        text: "🏬 Commercial Facilities Management: Comprehensive planned preventative maintenance (PPM), HVAC systems servicing, commercial electrical, and reactive repairs tailored for businesses, offices, and retailers across the West Midlands.",
        route: {
          page: 'commercial',
          label: 'Commercial FM Solutions',
          path: '#commercial',
          description: 'Bespoke maintenance for commercial sites'
        }
      };
    }

    // 6. Solar & EV
    if (
      text.includes('solar') || 
      text.includes('ev') || 
      text.includes('electric vehicle') || 
      text.includes('charger') || 
      text.includes('charging') || 
      text.includes('panel') || 
      text.includes('battery') || 
      text.includes('green')
    ) {
      return {
        text: "⚡ Solar PV & EV Charger Installation: Future-proof your property with certified solar panels, battery storage, and OZEV-approved EV charging stations for residential homes and commercial premises.",
        route: {
          page: 'solar-ev',
          label: 'Solar & EV Charging Solutions',
          path: '#solar-ev',
          description: 'Renewable energy & EV charging systems'
        }
      };
    }

    // 7. Pricing, Cost & Free Quote
    if (
      text.includes('price') || 
      text.includes('cost') || 
      text.includes('rate') || 
      text.includes('quote') || 
      text.includes('estimate') || 
      text.includes('charge') || 
      text.includes('fee') || 
      text.includes('kitna') || 
      text.includes('daam')
    ) {
      return {
        text: "📋 Transparent Pricing & 100% Free Quotes: We pride ourselves on competitive, clear pricing with zero hidden fees. You can fill out our quick 30-second form to get a customized, no-obligation quote today!",
        route: {
          page: 'contact',
          label: 'Request a Free Quote',
          path: '#contact',
          description: 'Instant no-obligation quote request'
        },
        action: 'quote'
      };
    }

    // 8. Contact, Phone, Coverage & Location
    if (
      text.includes('contact') || 
      text.includes('phone') || 
      text.includes('call') || 
      text.includes('email') || 
      text.includes('address') || 
      text.includes('location') || 
      text.includes('birmingham') || 
      text.includes('wolverhampton') || 
      text.includes('coventry') || 
      text.includes('dudley') || 
      text.includes('walsall') || 
      text.includes('hours')
    ) {
      return {
        text: "📞 Contact & Service Areas: Call our direct desk on 0121 769 1767 or email info@nexusfms.com. We operate Monday-Friday 9am-5:30pm and Saturday 9am-2pm (with 24/7 emergency dispatch), covering Birmingham, Dudley, Coventry, Wolverhampton, and Walsall.",
        route: {
          page: 'contact',
          label: 'Contact Nexus FMS Team',
          path: '#contact',
          description: 'Direct phone, email & branch map'
        }
      };
    }

    // 9. About & Company Experience
    if (
      text.includes('about') || 
      text.includes('company') || 
      text.includes('experience') || 
      text.includes('who are you') || 
      text.includes('safecontractor') || 
      text.includes('certified')
    ) {
      return {
        text: "⭐ 20+ Years Of Trusted Experience: Nexus FMS has been maintaining residential and commercial properties for over two decades. We are SafeContractor Approved, fully insured, and proud to have served 2,500+ satisfied clients.",
        route: {
          page: 'about',
          label: 'About Nexus Facilities Management',
          path: '#about',
          description: 'Our credentials, story & accreditations'
        }
      };
    }

    // 10. FAQ
    if (
      text.includes('faq') || 
      text.includes('question') || 
      text.includes('insurance') || 
      text.includes('guarantee') || 
      text.includes('how it works')
    ) {
      return {
        text: "❓ Frequently Asked Questions: We have compiled detailed answers to common inquiries regarding our service guarantees, response times, payment terms, and contractor credentials.",
        route: {
          page: 'faq',
          label: 'Frequently Asked Questions',
          path: '#faq',
          description: 'Find instant answers & service policies'
        }
      };
    }

    // 11. Blog & Maintenance Guides
    if (
      text.includes('blog') || 
      text.includes('article') || 
      text.includes('guide') || 
      text.includes('news') || 
      text.includes('tips')
    ) {
      return {
        text: "📰 Maintenance Blog & Property Tips: Explore our practical guides on preventing water damage, boiler winter care, tenant maintenance checklists, and commercial facility management.",
        route: {
          page: 'blog',
          label: 'Nexus Maintenance Blog',
          path: '#blog',
          description: 'Expert tips & regular property insights'
        }
      };
    }

    // 12. Policies
    if (text.includes('privacy')) {
      return {
        text: "🔒 Privacy Policy: Read how we protect and process your data securely according to UK GDPR regulations.",
        route: { page: 'privacy-policy', label: 'Privacy Policy', path: '#privacy-policy', description: 'Data protection & compliance' }
      };
    }
    if (text.includes('term') || text.includes('condition')) {
      return {
        text: "📜 Terms & Conditions: Read our official service terms, booking terms, and customer rights.",
        route: { page: 'terms-conditions', label: 'Terms & Conditions', path: '#terms-conditions', description: 'Service terms & conditions' }
      };
    }

    // Default Fallback Guide
    return {
      text: `👋 Thank you for your inquiry! As Nexus Facilities Management Services, we cover 24/7 Emergency Repairs, Handyman Services, Estate Agent Maintenance, Commercial FM, and Free Quotes across Birmingham & West Midlands. Here is our main service portal:`,
      route: {
        page: 'handyman',
        label: 'View Handyman & Maintenance Services',
        path: '#handyman',
        description: 'Browse all trade services & pricing'
      },
      action: 'quote'
    };
  };

  const handleSendMessage = (textToSend) => {
    const text = textToSend || inputValue.trim();
    if (!text) return;

    // Add user message
    const userMsg = { id: Date.now(), sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInputValue('');
    setIsTyping(true);

    // Dynamic smart replies with routing
    setTimeout(() => {
      const smartResult = getSmartReply(text);

      setMessages(prev => [
        ...prev, 
        { 
          id: Date.now() + 1, 
          sender: 'bot', 
          text: smartResult.text, 
          route: smartResult.route,
          action: smartResult.action 
        }
      ]);
      setIsTyping(false);
    }, 600);
  };

  return (
    <>
      {/* Floating Pill Button (Matches Wix screenshot: "✨ Chat with Nexus") */}
      <div className="fixed bottom-5 right-5 z-50">
        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="group relative flex items-center gap-2 bg-[#071933] hover:bg-[#0c2e5e] text-white px-4 py-2.5 rounded-full shadow-2xl border border-blue-400/30 transition-all hover:scale-105 cursor-pointer"
            aria-label="Chat with Nexus"
          >
            <Sparkles className="w-4 h-4 text-blue-400 group-hover:rotate-12 transition-transform" />
            <span className="text-xs font-bold tracking-wide">Chat with Nexus</span>
            
            {/* Red Notification Dot */}
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white animate-pulse" />
          </button>
        )}
      </div>

      {/* Floating Chat Modal */}
      {isOpen && (
        <div className="fixed bottom-5 right-5 z-50 w-[92vw] sm:w-[400px] max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          
          {/* Header */}
          <div className="bg-[#071933] text-white p-4 flex items-center justify-between border-b border-blue-950 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-inner">
                N
              </div>
              <div>
                <h3 className="text-sm font-bold leading-tight">Nexus Assistant</h3>
                <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Online • Typically replies instantly
                </span>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="text-slate-300 hover:text-white p-1.5 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close Chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Info Bar */}
          <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center justify-between text-[11px] text-slate-600 shrink-0">
            <span>24/7 Hotline: <strong className="text-[#071933] font-bold">{COMPANY_INFO.phone}</strong></span>
            <a 
              href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`}
              className="text-blue-700 font-bold hover:underline flex items-center gap-1 bg-blue-50 px-2 py-0.5 rounded border border-blue-200"
            >
              <Phone className="w-3 h-3 text-blue-600" /> Call Now
            </a>
          </div>

          {/* Messages Body */}
          <div className="p-4 flex-1 min-h-[300px] max-h-[380px] overflow-y-auto space-y-3.5 bg-[#fafcff] text-xs">
            {messages.map((m) => (
              <div 
                key={m.id} 
                className={`flex gap-2 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.sender === 'bot' && (
                  <div className="w-6 h-6 rounded-full bg-[#071933] text-white flex items-center justify-center shrink-0 mt-1 text-[10px] font-bold">
                    N
                  </div>
                )}
                
                <div 
                  className={`p-3.5 rounded-2xl max-w-[85%] leading-relaxed ${
                    m.sender === 'user' 
                      ? 'bg-[#071933] text-white rounded-tr-xs shadow-xs' 
                      : 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-xs shadow-xs space-y-2.5'
                  }`}
                >
                  <p className="whitespace-pre-line text-[12px]">{m.text}</p>
                  
                  {/* Interactive Landing Page Route Card */}
                  {m.route && (
                    <div className="pt-2 border-t border-slate-100">
                      <div className="text-[10px] font-bold text-blue-800 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Compass className="w-3 h-3 text-blue-600" />
                        <span>Landing Page Route</span>
                      </div>

                      <button
                        onClick={() => handleNavigate(m.route.page)}
                        className="w-full text-left bg-gradient-to-r from-blue-50 to-indigo-50/60 hover:from-blue-100 hover:to-indigo-100 text-[#071933] border border-blue-200 rounded-xl p-2.5 flex items-center justify-between gap-2 transition-all hover:shadow-xs group cursor-pointer"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-[11px] text-[#071933] group-hover:text-blue-800 truncate">
                            {m.route.label}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[9px] font-mono bg-blue-100 text-blue-900 px-1.5 py-0.2 rounded font-semibold">
                              {m.route.path}
                            </span>
                            {m.route.description && (
                              <span className="text-[10px] text-slate-500 truncate">
                                • {m.route.description}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="w-7 h-7 rounded-lg bg-white shadow-xs border border-blue-200/60 flex items-center justify-center text-[#071933] group-hover:bg-[#071933] group-hover:text-white transition-colors shrink-0">
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </button>
                    </div>
                  )}

                  {/* Free Quote Quick Action */}
                  {m.action === 'quote' && (
                    <button
                      onClick={() => onOpenQuote?.()}
                      className="w-full bg-[#071933] hover:bg-[#0c2e5e] text-white text-[11px] font-bold py-2 px-3 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
                    >
                      <span>Request Free Quote Now</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}

                  {/* Urgent Emergency Call Action */}
                  {m.action === 'emergency' && (
                    <a
                      href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`}
                      className="w-full bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold py-2 px-3 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-xs"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Direct Emergency Line: {COMPANY_INFO.phone}</span>
                    </a>
                  )}

                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex gap-2 items-center text-slate-400 text-[11px]">
                <div className="w-6 h-6 rounded-full bg-[#071933] text-white flex items-center justify-center shrink-0 text-[10px]">
                  N
                </div>
                <div className="bg-white border border-slate-200 px-3 py-1.5 rounded-full flex gap-1 items-center shadow-xs">
                  <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce" />
                  <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {quickPrompts.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                className="whitespace-nowrap bg-white hover:bg-blue-50 hover:text-blue-900 hover:border-blue-300 text-slate-700 border border-slate-200 text-[11px] font-medium px-2.5 py-1 rounded-full transition-colors cursor-pointer shadow-2xs"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Message Input Box */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              placeholder="Ask about maintenance, quotes..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[#071933] focus:bg-white transition-colors"
            />
            <button
              type="submit"
              disabled={!inputValue.trim()}
              className="bg-[#071933] hover:bg-blue-950 disabled:opacity-40 disabled:cursor-not-allowed text-white p-2 rounded-lg cursor-pointer transition-colors shadow-xs"
              aria-label="Send Message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      )}
    </>
  );
}
