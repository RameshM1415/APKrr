import React, {useEffect, useState} from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  HardDrive,
  Info,
  Star,
  Tag,
  X,
} from 'lucide-react';
import type {AppItem} from '../types';
import {AppImage} from './AppImage';

interface AppDetailModalProps {
  app: AppItem | null;
  onClose: () => void;
  onDownload: (app: AppItem) => void;
  showInstallGuide?: boolean;
}

export const AppDetailModal: React.FC<AppDetailModalProps> = ({
  app,
  onClose,
  onDownload,
  showInstallGuide = true,
}) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!app) return;
    setLightboxIndex(null);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
        } else {
          onClose();
        }
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [app, lightboxIndex, onClose]);

  if (!app) return null;

  const formattedDate = (() => {
    const parsed = new Date(app.release_date);
    if (Number.isNaN(parsed.getTime())) return app.release_date;
    return parsed.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  })();

  const screenshots = app.screenshots.length > 0 ? app.screenshots : [app.icon_url];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-detail-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] shadow-2xl overflow-hidden"
      >
        {/* Mobile sheet drag bar */}
        <div className="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600/80" />
        </div>

        {/* Sticky modal top bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-slate-200/80 dark:border-white/[0.07] shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] shrink-0">
              <AppImage
                src={app.icon_url}
                alt={`${app.name} high-resolution icon`}
                fallbackLabel={app.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h2
                id="app-detail-title"
                className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight truncate"
              >
                {app.name}
              </h2>
              <p className="text-sm text-emerald-600 dark:text-emerald-400 font-medium truncate mt-0.5">
                {app.developer}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {app.category}
                {app.downloads ? ` · ${app.downloads} installs` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close app details"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable details body */}
        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* 4-column technical metadata strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-white/[0.08] rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/75 border border-slate-200/80 dark:border-white/[0.07]">
            <div className="p-3.5 flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Tag className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                Version
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                v{app.version}
              </span>
            </div>

            <div className="p-3.5 flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <HardDrive className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                File Size
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {app.size}
              </span>
            </div>

            <div className="p-3.5 flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 dark:text-amber-300 dark:fill-amber-300" aria-hidden="true" />
                Rating
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {app.rating.toFixed(1)} / 5.0
              </span>
            </div>

            <div className="p-3.5 flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                Released
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formattedDate}
              </span>
            </div>
          </div>

          {/* Primary Download APK action + sideload guidance note */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onDownload(app)}
              className="w-full min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold text-base flex items-center justify-center gap-2.5 transition-all duration-150 active:scale-[0.985] shadow-md shadow-emerald-600/20 dark:shadow-emerald-950/40 cursor-pointer"
            >
              <Download className="w-5 h-5 stroke-[2.4]" aria-hidden="true" />
              <span>
                Download APK <span className="font-mono font-semibold opacity-80">({app.size})</span>
              </span>
            </button>

            {showInstallGuide && (
              <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50/70 dark:bg-[#0B0F19]/80 border border-emerald-200/80 dark:border-white/[0.08] px-3.5 py-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  Tap &apos;Download Anyway&apos; if browser warns, then allow &apos;Install from Unknown Sources&apos;
                </p>
              </div>
            )}
          </div>

          {/* Horizontal Screenshot Gallery */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
                Screenshots
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {screenshots.length} {screenshots.length === 1 ? 'preview' : 'previews'}
              </span>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar">
              {screenshots.map((shotUrl, idx) => (
                <button
                  key={`${shotUrl}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="relative h-52 sm:h-60 min-w-[140px] max-w-[320px] shrink-0 snap-start rounded-2xl overflow-hidden bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/50 dark:hover:border-emerald-500/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <AppImage
                    src={shotUrl}
                    alt={`${app.name} screenshot ${idx + 1}`}
                    fallbackLabel={app.name}
                    className="h-full w-auto object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Full Description */}
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2">
              About {app.name}
            </h3>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
              {app.description}
            </p>
          </div>
        </div>
      </div>

      {/* Screenshot Lightbox */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[60] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxIndex(null);
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(null);
            }}
            aria-label="Close screenshot viewer"
            className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {screenshots.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) =>
                    prev === null ? 0 : (prev - 1 + screenshots.length) % screenshots.length
                  );
                }}
                aria-label="Previous screenshot"
                className="absolute left-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) =>
                    prev === null ? 0 : (prev + 1) % screenshots.length
                  );
                }}
                aria-label="Next screenshot"
                className="absolute right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl max-h-[85vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <AppImage
              src={screenshots[lightboxIndex]}
              alt={`${app.name} full screenshot ${lightboxIndex + 1}`}
              fallbackLabel={app.name}
              className="max-h-[85vh] max-w-full rounded-2xl border border-white/15 object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
