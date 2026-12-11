'use client';

import React, { useState } from 'react';
import { Calendar, Clock, ArrowLeft, CheckCircle2, Phone } from 'lucide-react';
import { FacebookIcon, TwitterIcon, LinkedinIcon, InstagramIcon } from '../components/SocialIcons';
import { BLOG_POSTS, COMPANY_INFO } from '../data/content';
import { IMAGES } from '../data/images';
import CtaBanner from '../components/CtaBanner';

export default function BlogPostPage({ post, onBack, onSelectPost, onOpenQuote }) {
  const currentPost = post || BLOG_POSTS[0];
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentName, setCommentName] = useState('');
  const [submittedComment, setSubmittedComment] = useState(false);

  const handleAddComment = (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setComments(prev => [
      ...prev,
      {
        id: Date.now(),
        name: commentName || 'Guest User',
        date: 'Just now',
        text: commentText
      }
    ]);
    setCommentText('');
    setCommentName('');
    setSubmittedComment(true);
    setTimeout(() => setSubmittedComment(false), 4000);
  };

  const otherPosts = BLOG_POSTS.filter(p => p.id !== currentPost.id).slice(0, 3);

  return (
    <div className="w-full bg-white text-slate-900">

      {/* ── Breadcrumb / Back button ─────────────────────────────────── */}
      <div className="bg-slate-50 border-b border-slate-200 py-3 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto flex items-center justify-between text-xs">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-slate-600 hover:text-[#071933] font-bold cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Articles</span>
          </button>
          <span className="text-slate-400">Published in Maintenance Insights</span>
        </div>
      </div>

      {/* ── Article Header ─────────────────────────────────────────── */}
      <article className="max-w-4xl mx-auto py-12 px-4 sm:px-8">

        <header className="space-y-4 mb-8">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#071933] tracking-tight leading-tight">
            {currentPost.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 py-2 border-y border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-[#071933] text-white flex items-center justify-center font-bold text-xs">
                {currentPost.author.charAt(0).toUpperCase()}
              </div>
              <span className="font-semibold text-slate-800">{currentPost.author}</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>{currentPost.date}</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{currentPost.readTime}</span>
            </div>
          </div>

          {currentPost.reviewedBy && (
            <div className="bg-blue-50/70 border-l-4 border-[#071933] p-3 text-xs text-slate-700 italic">
              <strong>Technical Review:</strong> {currentPost.reviewedBy}
            </div>
          )}
        </header>

        {/* Featured Image */}
        <div className="rounded-2xl overflow-hidden shadow-lg mb-10 max-h-[420px] bg-slate-100">
          <img
            src={currentPost.image}
            alt={currentPost.title}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Article Body Content (Screenshot 3.01.36 AM) */}
        <div className="space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">

          {/* Quick Answer Callout */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 sm:p-6 space-y-2">
            <h3 className="text-base font-extrabold text-[#071933]">
              Quick Answer: What Do Residential Property Maintenance Services Include?
            </h3>
            <p>
              In Birmingham and the West Midlands, residential property maintenance services provide a comprehensive single-source solution for keeping your home in tip-top shape. This encompasses reactive repairs (leaks, electrical faults, broken locks), proactive maintenance (gutter cleaning, boiler servicing, roof tile inspections), and full aesthetic restoration (interior & exterior painting, plastering, kitchen and bathroom joinery). Nexus FMS delivers all trades under one roof with certified local professionals.
            </p>
          </div>

          {/* Table of Contents */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 shadow-xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#071933]">Contents</h4>
            <ul className="space-y-1.5 text-xs text-blue-900 underline list-disc pl-4 font-medium">
              <li><a href="#trades">What Trades Are Covered Under Residential Property Maintenance?</a></li>
              <li><a href="#planned-vs-reactive">How Does Planned Residential Maintenance Differ from Reactive Repairs?</a></li>
              <li><a href="#landlord-needs">What Maintenance Services Do Landlords and Estate Agents Require?</a></li>
              <li><a href="#costs">How Much Does Annual Residential Property Maintenance Cost in the UK?</a></li>
              <li><a href="#case-study">Case Study: Resolving Recurring Leaks in a Solihull Residence</a></li>
              <li><a href="#when-to-call">When Should You Call a Professional Maintenance Engineer?</a></li>
              <li><a href="#why-nexus">Why Choose Nexus FMS for Your Residential Maintenance in Birmingham?</a></li>
            </ul>
          </div>

          {/* Section 1 */}
          <div id="trades" className="space-y-3 pt-4">
            <h3 className="text-lg sm:text-xl font-bold text-[#071933]">
              What Trades Are Covered Under Residential Property Maintenance?
            </h3>
            <p>
              A professional maintenance company like Nexus FMS deploys multi-trade teams equipped for:
            </p>
            <ul className="space-y-2 pl-4 list-disc">
              <li>
                <strong>Domestic Plumbing:</strong> Fixing dripping taps, clearing unyielding blockages, repairing toilet flush mechanisms, tracing and curing hidden pipe leaks.
              </li>
              <li>
                <strong>Electrical Maintenance:</strong> Replacing lighting circuits, repairing tripping RCD consumer units, upgrading faceplates, installing outdoor security lighting.
              </li>
              <li>
                <strong>General Handyman & Joinery Repairs:</strong> Hanging heavy mirrors & blinds, easing sticking doors, refitting kitchen drawer runners, repairing floorboards and skirting boards.
              </li>
              <li>
                <strong>Painting & Decorating:</strong> Pre-paint surface preparation, skim patching cracked plaster, full property re-decoration with high durability trade emulsions.
              </li>
              <li>
                <strong>Grounds & Exterior Maintenance:</strong> Pressure washing paved pathways, gutter vacuuming, minor brickwork repointing, and boundary fence repairs.
              </li>
            </ul>
          </div>

          {/* Section 2 */}
          <div id="planned-vs-reactive" className="space-y-3 pt-4">
            <h3 className="text-lg sm:text-xl font-bold text-[#071933]">
              How Does Planned Residential Maintenance Differ from Reactive Repairs?
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <h4 className="font-bold text-[#071933]">1. Reactive Repairs (Fixing Breakdown Issues)</h4>
                <p className="text-xs text-slate-600">
                  Unanticipated occurrences that happen spontaneously, such as burst pipework on a freezing December night or an electrical ring main failing. Requires swift attendance to protect life and property.
                </p>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <h4 className="font-bold text-[#071933]">2. Planned Maintenance (Preventative Upkeep)</h4>
                <p className="text-xs text-slate-600">
                  Scheduled checkups and routine servicing designed to extend appliance life and prevent leaks. Includes annual boiler inspections, cleaning gutters every autumn, and testing smoke detectors.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Cost Table (Screenshot 3.01.36 AM) */}
          <div id="costs" className="space-y-3 pt-4">
            <h3 className="text-lg sm:text-xl font-bold text-[#071933]">
              How Much Does Annual Residential Property Maintenance Cost in the UK?
            </h3>
            <p>
              Industry standards suggest allocating 1% to 1.5% of your property's total market value annually towards maintenance.
            </p>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#071933] text-white">
                  <tr>
                    <th className="p-3">Property Type / Age</th>
                    <th className="p-3">Recommended Annual Maintenance Budget</th>
                    <th className="p-3">Typical Maintenance Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  <tr className="hover:bg-slate-50">
                    <td className="p-3 font-semibold text-slate-800">New Build (0-10 years)</td>
                    <td className="p-3">£600 – £1,200 / year</td>
                    <td className="p-3 text-slate-600">Minor wear & tear, appliance servicing</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="p-3 font-semibold text-slate-800">Mid-Age (10-40 years)</td>
                    <td className="p-3">£1,200 – £2,500 / year</td>
                    <td className="p-3 text-slate-600">Boiler replacement, plumbing seals, decorative upkeep</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="p-3 font-semibold text-slate-800">Period / Victorian (50+ years)</td>
                    <td className="p-3">£2,500 – £4,500+ / year</td>
                    <td className="p-3 text-slate-600">Roof repointing, damp management, timber treatments</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Case Study with Van Image */}
          <div id="case-study" className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-4">
            <h3 className="text-lg font-bold text-[#071933]">
              Case Study: Resolving Recurring Leaks in a Solihull Residence
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              Nexus FMS engineers recently attended a residential property in Solihull where the homeowner had paid two previous contractors without resolution. Both previous visits repaired surface plasterwork, but water stains returned within 3 weeks. Our multi-trade engineer conducted acoustic moisture audits and traced the root cause to a degraded mastic seal along an upstairs shower tray combined with a hairline split in the waste trap connector. By replacing the waste fitting and applying commercial-grade silicone sealants, the leak was cured permanently in a single visit, saving thousands in potential timber joist damage.
            </p>
            <div className="rounded-xl overflow-hidden shadow-md max-h-72">
              <img src={IMAGES.vanHero} alt="Nexus service van" className="w-full h-full object-cover" />
            </div>
          </div>

          {/* Contact / Free Quote Box */}
          <div className="bg-[#071933] text-white rounded-2xl p-6 sm:p-8 space-y-4 shadow-xl">
            <h3 className="text-xl font-bold">Why Choose Nexus FMS for Your Residential Maintenance in Birmingham?</h3>
            <ul className="text-xs space-y-1.5 text-slate-200">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Fully Insured & Vetted Local Engineers</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> SafeContractor Approved Standards</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> ISO 45001:2018 Certified Compliance</li>
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                onClick={onOpenQuote}
                className="bg-white hover:bg-slate-100 text-[#071933] font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Request Free Quote Today
              </button>
              <a
                href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`}
                className="text-xs font-bold text-blue-300 hover:text-white flex items-center gap-1.5"
              >
                <Phone className="w-4 h-4" />
                <span>Call {COMPANY_INFO.phone}</span>
              </a>
            </div>
          </div>

          {/* Social links */}
          <div className="flex items-center justify-between py-4 border-y border-slate-200 text-xs">
            <span className="font-semibold text-slate-700">Follow Nexus FMS:</span>
            <div className="flex items-center gap-3 text-slate-500">
              <a href="https://www.facebook.com/Nexusfms1/" target="_blank" rel="noreferrer" className="hover:text-blue-600 transition-colors" aria-label="Facebook">
                <FacebookIcon className="w-4 h-4" />
              </a>
              <a href="https://x.com/nexusfms" target="_blank" rel="noreferrer" className="hover:text-sky-500 transition-colors" aria-label="Twitter / X">
                <TwitterIcon className="w-4 h-4" />
              </a>
              <a href="https://www.linkedin.com/company/allpurposemaintenance/?originalSubdomain=uk" target="_blank" rel="noreferrer" className="hover:text-blue-800 transition-colors" aria-label="LinkedIn">
                <LinkedinIcon className="w-4 h-4" />
              </a>
              <a href="https://www.instagram.com/nexusfms/" target="_blank" rel="noreferrer" className="hover:text-pink-600 transition-colors" aria-label="Instagram">
                <InstagramIcon className="w-4 h-4" />
              </a>
            </div>
          </div>

        </div>

        {/* ── Leave a Comment ────────────────────────────────────────── */}
        <section className="mt-12 pt-8 border-t border-slate-200 space-y-6">
          <h3 className="text-xl font-bold text-[#071933]">Leave a Comment</h3>

          {submittedComment && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-medium">
              Thank you! Your comment has been posted successfully.
            </div>
          )}

          <form onSubmit={handleAddComment} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Your Name</label>
                <input
                  type="text"
                  placeholder="e.g. David"
                  value={commentName}
                  onChange={(e) => setCommentName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-[#071933]"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Comment</label>
              <textarea
                rows={3}
                required
                placeholder="Share your thoughts or questions..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-[#071933]"
              />
            </div>

            <button
              type="submit"
              className="bg-[#071933] hover:bg-blue-950 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              Post Comment
            </button>
          </form>

          {/* List of comments */}
          {comments.length > 0 && (
            <div className="space-y-3 pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Comments ({comments.length})</h4>
              {comments.map((c) => (
                <div key={c.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{c.name}</span>
                    <span className="text-[10px] text-slate-400 font-normal">{c.date}</span>
                  </div>
                  <p className="text-slate-600">{c.text}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Recent Posts Sidebar / Grid ────────────────────────────── */}
        <section className="mt-14 pt-10 border-t border-slate-200">
          <h3 className="text-lg font-bold text-[#071933] mb-6">Recent Posts</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {otherPosts.map((p) => (
              <div
                key={p.id}
                onClick={() => onSelectPost(p)}
                className="group cursor-pointer rounded-xl overflow-hidden border border-slate-200 bg-white hover:shadow-md transition-all space-y-3"
              >
                <div className="h-36 overflow-hidden bg-slate-100">
                  <img src={p.image} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                </div>
                <div className="p-3.5 space-y-1">
                  <span className="text-[10px] text-slate-400">{p.date} • {p.readTime}</span>
                  <h4 className="text-xs font-bold text-[#071933] group-hover:text-blue-800 line-clamp-2">
                    {p.title}
                  </h4>
                </div>
              </div>
            ))}
          </div>
        </section>

      </article>

      {/* ── Reusable CTA Banner ──────────────────────────────────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

    </div>
  );
}
