import React from 'react';
import { Loader2, Sparkles } from 'lucide-react';

export default function LoadingSpinner({ message = 'Loading data...', inline = false }) {
  if (inline) {
    return (
      <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
        <Loader2 size={16} className="animate-spin text-[#00204a]" />
        <span>{message}</span>
      </div>
    );
  }

  return (
    <div className="w-full bg-white border border-slate-200/80 rounded-2xl p-12 shadow-sm flex flex-col items-center justify-center gap-3 my-4 animate-in fade-in duration-300">
      <div className="relative flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-slate-100 border-t-[#00204a] animate-spin" />
        <Sparkles size={16} className="absolute text-cyan-500 animate-pulse" />
      </div>
      <div className="text-center space-y-1">
        <p className="text-xs font-bold text-slate-800 tracking-wide uppercase">{message}</p>
        <p className="text-[11px] text-slate-400">Fetching latest updates from backend...</p>
      </div>
    </div>
  );
}

export function SkeletonRow({ count = 3 }) {
  return (
    <div className="space-y-3 w-full animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-16 bg-slate-100/80 rounded-xl w-full" />
      ))}
    </div>
  );
}

export function SkeletonGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-32 bg-slate-100/80 rounded-2xl w-full" />
      ))}
    </div>
  );
}
