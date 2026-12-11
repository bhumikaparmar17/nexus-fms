'use client';

import React from 'react';
import { User, Eye, MessageCircle, Heart } from 'lucide-react';
import { BLOG_POSTS } from '../data/content';
import CtaBanner from '../components/CtaBanner';

export default function BlogPage({ onOpenQuote, onSelectPost }) {
  return (
    <div className="w-full bg-white text-slate-900">
      
      {/* ── 1. Page Header Banner ────────────────────────────────────── */}
      <div className="relative py-16 px-4 sm:px-8 bg-[#071933] text-white text-center">
        <div className="max-w-4xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Blog - News
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Practical insights, expert maintenance advice, and landlord legal guides.
          </p>
        </div>
      </div>

      {/* ── 2. Blog Posts List (Screenshot 2.53.33 AM) ───────────────── */}
      <section className="py-16 px-4 sm:px-8 max-w-5xl mx-auto space-y-8">
        {BLOG_POSTS.map((post) => (
          <article 
            key={post.id}
            onClick={() => onSelectPost(post)}
            className="group cursor-pointer rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-xs hover:shadow-xl transition-all duration-300 grid grid-cols-1 md:grid-cols-12"
          >
            {/* Post Thumbnail */}
            <div className="md:col-span-5 h-56 md:h-full bg-slate-100 overflow-hidden">
              <img
                src={post.image}
                alt={post.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
            </div>

            {/* Post Content */}
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                {/* Author & Meta Bar */}
                <div className="flex items-center gap-2.5 text-xs text-slate-500">
                  <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold">
                    <User className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">{post.author}</span>
                    <span className="mx-1.5">•</span>
                    <span>{post.date}</span>
                    <span className="mx-1.5">•</span>
                    <span>{post.readTime}</span>
                  </div>
                </div>

                {/* Title */}
                <h2 className="text-lg sm:text-xl font-extrabold text-[#071933] group-hover:text-blue-800 transition-colors leading-snug">
                  {post.title}
                </h2>

                {/* Excerpt */}
                <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                  {post.excerpt}
                </p>
              </div>

              {/* Engagement Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{post.views} views</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{post.comments} comments</span>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-rose-600">
                  <Heart className="w-3.5 h-3.5 fill-rose-50" />
                  <span>{post.likes}</span>
                </div>
              </div>

            </div>
          </article>
        ))}
      </section>

      {/* ── 3. Reusable CTA Banner ───────────────────────────────────── */}
      <CtaBanner onBookNow={onOpenQuote} />

    </div>
  );
}
