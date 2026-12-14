import React, {useEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, Download, Star} from 'lucide-react';
import type {AppItem} from '../types';
import {AppImage} from './AppImage';

interface FeaturedSliderProps {
  apps: AppItem[];
  onSelectApp: (app: AppItem) => void;
  onDownloadApp: (app: AppItem) => void;
}

export const FeaturedSlider: React.FC<FeaturedSliderProps> = ({
  apps,
  onSelectApp,
  onDownloadApp,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const handleScroll = () => {
      const width = el.clientWidth;
      if (width <= 0) return;
      const idx = Math.round(el.scrollLeft / width);
      setActiveIndex(Math.max(0, Math.min(apps.length - 1, idx)));
    };

    el.addEventListener('scroll', handleScroll, {passive: true});
    return () => el.removeEventListener('scroll', handleScroll);
  }, [apps.length]);

  const scrollToSlide = (index: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(apps.length - 1, index));
    el.scrollTo({
      left: clamped * el.clientWidth,
      behavior: 'smooth',
    });
    setActiveIndex(clamped);
  };

  if (apps.length === 0) return null;

  return (
    <section aria-label="Featured applications" className="relative">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Featured Releases
        </h2>
        {apps.length > 1 && (
          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex === 0 ? apps.length - 1 : activeIndex - 1)}
              aria-label="Previous featured app"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/20 transition-colors active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSlide((activeIndex + 1) % apps.length)}
              aria-label="Next featured app"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/20 transition-colors active:scale-95 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={scrollRef}
        className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar rounded-3xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-900 dark:bg-[#131B2E] shadow-md shadow-slate-900/5 dark:shadow-none"
      >
        {apps.map((app) => (
          <article
            key={app.id}
            onClick={() => onSelectApp(app)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectApp(app);
              }
            }}
            className="relative w-full shrink-0 snap-center overflow-hidden cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <div className="relative h-[230px] sm:h-[300px] lg:h-[340px] w-full">
              <AppImage
                src={app.banner_url || app.screenshots[0] || app.icon_url}
                alt={`${app.name} showcase banner`}
                fallbackLabel={app.name}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              />
              {/* Measured high-contrast dark scrims */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-[#0B0F19]/65 to-[#0B0F19]/15" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F19]/90 via-[#0B0F19]/35 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex items-start sm:items-center gap-4 min-w-0 max-w-2xl">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border border-white/15 bg-[#0B0F19] shrink-0 shadow-lg">
                    <AppImage
                      src={app.icon_url}
                      alt={`${app.name} icon`}
                      fallbackLabel={app.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-300 mb-1">
                      <span className="text-emerald-400 font-medium">{app.category}</span>
                      <span aria-hidden="true" className="text-slate-500">·</span>
                      <span className="font-mono tabular-nums">v{app.version}</span>
                      <span aria-hidden="true" className="text-slate-500">·</span>
                      <span className="font-mono tabular-nums">{app.size}</span>
                      <span aria-hidden="true" className="text-slate-500">·</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-300">
                        <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                        {app.rating.toFixed(1)}
                      </span>
                    </div>

                    <h3 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-white tracking-tight truncate">
                      {app.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-300 line-clamp-1 sm:line-clamp-2 max-w-xl">
                      {app.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownloadApp(app);
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-400 text-[#041E15] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 shadow-lg shadow-emerald-950/50 cursor-pointer"
                >
                  <Download className="w-4 h-4 stroke-[2.4]" aria-hidden="true" />
                  Get APK
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {apps.length > 1 && (
        <div className="flex items-center justify-center gap-2 mt-3" role="tablist" aria-label="Featured slides">
          {apps.map((app, index) => (
            <button
              key={app.id}
              type="button"
              role="tab"
              aria-selected={index === activeIndex}
              aria-label={`View ${app.name}`}
              onClick={() => scrollToSlide(index)}
              className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                index === activeIndex
                  ? 'w-7 bg-[#10B981]'
                  : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-500'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export const FeaturedSliderSkeleton: React.FC = () => (
  <div className="space-y-3" aria-hidden="true">
    <div className="h-6 w-44 rounded-lg bg-slate-200 dark:bg-[#131B2E] animate-pulse" />
    <div className="h-[230px] sm:h-[300px] lg:h-[340px] w-full rounded-3xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.06] animate-pulse p-6 flex items-end justify-between">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-slate-200 dark:bg-slate-800/80" />
        <div className="space-y-2.5">
          <div className="h-3.5 w-36 rounded bg-slate-200 dark:bg-slate-800/80" />
          <div className="h-6 w-56 rounded bg-slate-200 dark:bg-slate-800/80" />
          <div className="h-4 w-72 max-w-[60vw] rounded bg-slate-200/80 dark:bg-slate-800/60" />
        </div>
      </div>
      <div className="hidden sm:block h-11 w-28 rounded-xl bg-slate-200 dark:bg-slate-800/80" />
    </div>
  </div>
);
