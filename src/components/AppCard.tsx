import React from 'react';
import {Download, Star} from 'lucide-react';
import type {AppItem} from '../types';
import {AppImage} from './AppImage';

interface AppCardProps {
  app: AppItem;
  onSelect: (app: AppItem) => void;
  onDownload: (app: AppItem) => void;
  compact?: boolean;
}

export const AppCard: React.FC<AppCardProps> = ({
  app,
  onSelect,
  onDownload,
  compact = false,
}) => {
  return (
    <article
      onClick={() => onSelect(app)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(app);
        }
      }}
      className={`group relative flex items-center rounded-2xl bg-white dark:bg-[#131B2E]/90 backdrop-blur-md border border-slate-200/90 dark:border-white/[0.08] hover:border-emerald-500/50 dark:hover:border-emerald-500/35 hover:bg-slate-50/70 dark:hover:bg-[#162036] shadow-xs dark:shadow-none transition-all duration-150 active:scale-[0.988] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
        compact ? 'gap-3 p-2.5 sm:p-3' : 'gap-3.5 sm:gap-4 p-3.5 sm:p-4'
      }`}
    >
      <div
        className={`rounded-2xl overflow-hidden bg-slate-100 dark:bg-[#0B0F19] border border-slate-200/80 dark:border-white/[0.08] shrink-0 ${
          compact ? 'w-11 h-11 rounded-xl' : 'w-14 h-14 sm:w-16 sm:h-16'
        }`}
      >
        <AppImage
          src={app.icon_url}
          alt={`${app.name} app icon`}
          fallbackLabel={app.name}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
      </div>

      <div className="flex-1 min-w-0">
        <h3
          className={`font-display font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:text-slate-950 dark:group-hover:text-white transition-colors ${
            compact ? 'text-sm' : 'text-[15px] sm:text-base'
          }`}
        >
          {app.name}
        </h3>

        {compact ? (
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            <span className="truncate text-slate-700 dark:text-slate-300">{app.category}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span className="font-mono tabular-nums shrink-0">v{app.version}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span className="font-mono tabular-nums shrink-0">{app.size}</span>
          </div>
        ) : (
          <>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="truncate text-slate-700 dark:text-slate-300">{app.category}</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-amber-600 dark:text-amber-300 shrink-0">
                <Star className="w-3 h-3 fill-amber-500 text-amber-500 dark:fill-amber-300 dark:text-amber-300" aria-hidden="true" />
                {app.rating.toFixed(1)}
              </span>
            </div>

            <div className="mt-1 flex items-center gap-1.5 text-[12px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              <span>v{app.version}</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span>{app.size}</span>
            </div>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDownload(app);
        }}
        aria-label={`Download ${app.name} APK`}
        className={`rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold inline-flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'min-h-[38px] px-3 py-1.5 text-xs'
            : 'min-h-[42px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm'
        }`}
      >
        <Download className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
        <span>Download</span>
      </button>
    </article>
  );
};

export const AppCardSkeleton: React.FC = () => (
  <div
    aria-hidden="true"
    className="flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-[#131B2E]/80 border border-slate-200 dark:border-white/[0.06] animate-pulse"
  >
    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-200 dark:bg-slate-800/80 shrink-0" />
    <div className="flex-1 min-w-0 space-y-2">
      <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800/80" />
      <div className="h-3 w-1/2 rounded bg-slate-200/80 dark:bg-slate-800/60" />
      <div className="h-3 w-2/5 rounded bg-slate-200/60 dark:bg-slate-800/50" />
    </div>
    <div className="h-10 w-24 rounded-xl bg-slate-200 dark:bg-slate-800/80 shrink-0" />
  </div>
);
