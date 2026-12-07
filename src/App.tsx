import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  CheckCircle2,
  Download,
  RefreshCw,
  Search,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import {DEMO_APPS} from './data/demoApps';
import {
  deleteAppFromSupabase,
  fetchAppsFromSupabase,
  isSupabaseConfigured,
  publishAppToSupabase,
} from './lib/supabaseService';
import {useOnlineStatus, usePWAInstall} from './hooks/usePWAInstall';
import {
  FILTER_CATEGORIES,
  type AppItem,
  type FilterCategory,
  type NewAppUploadInput,
  type UploadProgressState,
} from './types';
import {FeaturedSlider, FeaturedSliderSkeleton} from './components/FeaturedSlider';
import {AppCard, AppCardSkeleton} from './components/AppCard';
import {AppDetailModal} from './components/AppDetailModal';
import {AdminModal} from './components/AdminModal';
import {InstallGuideModal} from './components/InstallGuideModal';

// ============================================================================
// CONFIGURATION — Paste your Supabase credentials & Admin password below
// ============================================================================
const SUPABASE_URL: string =
  import.meta.env.VITE_SUPABASE_URL || 'https://cfculqzxcmxmvebixuvg.supabase.co';
const SUPABASE_ANON_KEY: string =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_yYV3yNtamyjUglyUZGRk7A_VTks2n9Z';
const ADMIN_PASSWORD: string = import.meta.env.VITE_ADMIN_PASSWORD || 'admin123';
const SUPABASE_BUCKET = 'appstore-files';
const SUPABASE_TABLE = 'apps';
// ============================================================================

interface ToastNotice {
  id: number;
  title: string;
  subtitle?: string;
}

export default function App() {
  const supabaseReady = useMemo(
    () => isSupabaseConfigured(SUPABASE_URL, SUPABASE_ANON_KEY),
    []
  );

  const [apps, setApps] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('All');
  const [selectedApp, setSelectedApp] = useState<AppItem | null>(null);

  const [adminOpen, setAdminOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const isOnline = useOnlineStatus();

  // Secret 5-tap within 2 seconds detector on header logo/title
  const tapTimestampsRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((title: string, subtitle?: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({id: Date.now(), title, subtitle});
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setFetchError(null);

    if (!supabaseReady) {
      // Smooth short skeleton transition before displaying demo catalog
      await new Promise((resolve) => setTimeout(resolve, 260));
      setApps(DEMO_APPS);
      setLoading(false);
      return;
    }

    try {
      const remoteApps = await fetchAppsFromSupabase({
        url: SUPABASE_URL,
        anonKey: SUPABASE_ANON_KEY,
        bucket: SUPABASE_BUCKET,
        table: SUPABASE_TABLE,
      });
      setApps(remoteApps);
    } catch (err) {
      setFetchError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Supabase catalog. Showing cached preview.'
      );
      setApps(DEMO_APPS);
    } finally {
      setLoading(false);
    }
  }, [supabaseReady]);

  useEffect(() => {
    loadCatalog();
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [loadCatalog]);

  const handleBrandTap = () => {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((ts) => now - ts <= 2000);
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= 5) {
      tapTimestampsRef.current = [];
      setAdminOpen(true);
    }
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        showToast('Installing APKrr', 'App shortcut is being added to your home screen.');
      }
      return;
    }
    setInstallGuideOpen(true);
  };

  const handleDownloadApk = useCallback(
    (app: AppItem) => {
      const cleanUrl = app.apk_url.trim();
      const hasRealApk =
        cleanUrl.startsWith('https://') ||
        cleanUrl.startsWith('http://') ||
        cleanUrl.startsWith('blob:');

      if (hasRealApk) {
        const link = document.createElement('a');
        link.href = cleanUrl;
        link.download = `${app.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-v${app.version}.apk`;
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showToast(
          `Downloading ${app.name} v${app.version}`,
          "Tap 'Download Anyway' if warned, then allow 'Install from Unknown Sources'."
        );
      } else {
        showToast(
          `${app.name} v${app.version} (${app.size})`,
          'Demo listing — publish an app with a direct GitHub Release APK URL to enable downloads.'
        );
      }
    },
    [showToast]
  );

  const handlePublishApp = async (
    input: NewAppUploadInput,
    onProgress: (state: UploadProgressState) => void
  ) => {
    if (supabaseReady) {
      const created = await publishAppToSupabase(
        {
          url: SUPABASE_URL,
          anonKey: SUPABASE_ANON_KEY,
          bucket: SUPABASE_BUCKET,
          table: SUPABASE_TABLE,
        },
        input,
        onProgress
      );
      setApps((prev) => [created, ...prev]);
      return;
    }

    // Local preview publish when Supabase credentials are not pasted yet
    onProgress({percent: 35, label: 'Processing app assets...'});
    await new Promise((r) => setTimeout(r, 180));
    const iconUrl = input.iconFile
      ? URL.createObjectURL(input.iconFile)
      : input.iconUrl.trim();

    onProgress({percent: 75, label: 'Saving release listing...'});
    await new Promise((r) => setTimeout(r, 180));
    const uploadedScreenshots = input.screenshotFiles.map((file) =>
      URL.createObjectURL(file)
    );
    const allScreenshots = [...input.screenshotUrls, ...uploadedScreenshots];

    onProgress({percent: 100, label: 'Published to local preview'});
    const localApp: AppItem = {
      id: `local-${Date.now()}`,
      name: input.name,
      developer: input.developer,
      category: input.category,
      version: input.version,
      size: input.size,
      rating: input.rating,
      downloads: 'New',
      release_date: new Date().toISOString().slice(0, 10),
      description: input.description,
      icon_url: iconUrl,
      banner_url: allScreenshots[0] || iconUrl,
      screenshots: allScreenshots.length > 0 ? allScreenshots : [iconUrl],
      apk_url: input.apkUrl.trim(),
      featured: input.featured,
    };

    setApps((prev) => [localApp, ...prev]);
  };

  const handleDeleteApp = async (appId: string) => {
    if (supabaseReady && !appId.startsWith('demo-') && !appId.startsWith('local-')) {
      await deleteAppFromSupabase(
        {
          url: SUPABASE_URL,
          anonKey: SUPABASE_ANON_KEY,
          bucket: SUPABASE_BUCKET,
          table: SUPABASE_TABLE,
        },
        appId
      );
    }
    setApps((prev) => prev.filter((item) => item.id !== appId));
    setSelectedApp((current) => (current?.id === appId ? null : current));
  };

  const featuredApps = useMemo(() => {
    const explicitFeatured = apps.filter((app) => app.featured);
    if (explicitFeatured.length > 0) return explicitFeatured;
    return apps.slice(0, 3);
  }, [apps]);

  const filteredApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return apps.filter((app) => {
      const matchesCategory =
        selectedCategory === 'All' || app.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        app.name.toLowerCase().includes(query) ||
        app.developer.toLowerCase().includes(query) ||
        app.category.toLowerCase().includes(query) ||
        app.description.toLowerCase().includes(query)
      );
    });
  }, [apps, searchQuery, selectedCategory]);

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col">
      {/* Sticky Top Header (compact height, 3 balanced zones) */}
      <header className="sticky top-0 z-30 h-16 bg-[#0B0F19]/88 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="max-w-7xl mx-auto h-full px-3.5 sm:px-6 flex items-center justify-between gap-2.5 sm:gap-6">
          {/* Brand Logo + Name (5 taps within 2s unlocks Admin Panel) */}
          <button
            type="button"
            onClick={handleBrandTap}
            className="flex items-center gap-2.5 min-h-[44px] pr-1 rounded-xl select-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            aria-label="APKrr Home"
          >
            <div className="w-9 h-9 rounded-xl bg-[#131B2E] border border-white/[0.1] flex items-center justify-center shrink-0">
              <Download className="w-5 h-5 text-[#10B981] stroke-[2.5]" aria-hidden="true" />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
              APKrr
            </span>
          </button>

          {/* Live Search Bar */}
          <div className="flex-1 max-w-xl">
            <label htmlFor="store-search" className="sr-only">
              Search Android apps
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="store-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search APKs, games, tools..."
                className="w-full h-10 sm:h-11 rounded-xl bg-[#131B2E] border border-white/[0.08] pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500/70 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Primary PWA Install Action */}
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="min-h-[40px] sm:min-h-[42px] px-3 sm:px-4 rounded-xl bg-[#131B2E] hover:bg-[#1A2540] border border-emerald-500/35 text-emerald-400 font-display font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Install App</span>
              <span className="sm:hidden">Install</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-14 space-y-7 sm:space-y-9">
        {fetchError && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#131B2E] border border-amber-500/30 px-4 py-3 text-xs sm:text-sm text-amber-200">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={loadCatalog}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Featured Banner Slider */}
        {!isSearching && (
          loading ? (
            <FeaturedSliderSkeleton />
          ) : (
            <FeaturedSlider
              apps={featuredApps}
              onSelectApp={setSelectedApp}
              onDownloadApp={handleDownloadApk}
            />
          )
        )}

        {/* Category Filter Bar + App Catalog */}
        <section aria-label="Application catalog" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-100">
              {isSearching
                ? `Results for "${searchQuery.trim()}"`
                : selectedCategory === 'All'
                  ? 'Top Android APKs'
                  : selectedCategory}
            </h2>

            {!loading && (
              <p className="text-xs sm:text-sm text-slate-400 font-mono tabular-nums">
                {filteredApps.length} {filteredApps.length === 1 ? 'package' : 'packages'}
              </p>
            )}
          </div>

          {/* Horizontal Scrollable Category Filter Pills */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0"
            role="tablist"
            aria-label="Filter by category"
          >
            {FILTER_CATEGORIES.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 active:scale-[0.97] cursor-pointer ${
                    isActive
                      ? 'bg-[#10B981] text-[#041E15] font-display font-bold shadow-md shadow-emerald-950/30'
                      : 'bg-[#131B2E] text-slate-300 border border-white/[0.08] hover:text-white hover:border-white/20'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* App Grid / Loading Skeletons / Empty State */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {Array.from({length: 6}).map((_, index) => (
                <AppCardSkeleton key={index} />
              ))}
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="rounded-3xl bg-[#131B2E]/80 border border-white/[0.08] px-6 py-14 text-center">
              <p className="font-display text-base font-semibold text-slate-200">
                {apps.length === 0 ? 'No apps published yet' : 'No matching APKs found'}
              </p>
              <p className="mt-1.5 text-sm text-slate-400">
                {apps.length === 0
                  ? 'Your Supabase catalog is connected and ready. Publish your first APK from the Admin Panel.'
                  : 'Try a different keyword or switch back to all categories.'}
              </p>
              {apps.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                  className="mt-5 min-h-[42px] px-5 rounded-xl bg-[#10B981] hover:bg-emerald-400 text-[#041E15] font-display font-bold text-sm transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {filteredApps.map((app) => (
                <AppCard
                  key={app.id}
                  app={app}
                  onSelect={setSelectedApp}
                  onDownload={handleDownloadApk}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Quiet Clean Footer */}
      <footer className="border-t border-white/[0.06] py-6 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-display text-slate-400 font-semibold">APKrr</p>
          <p>Direct Android APK distribution · Verify signatures before installing.</p>
        </div>
      </footer>

      {/* App Details Modal */}
      <AppDetailModal
        app={selectedApp}
        onClose={() => setSelectedApp(null)}
        onDownload={handleDownloadApk}
      />

      {/* Secret 5-Tap Admin Panel Modal */}
      <AdminModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        adminPassword={ADMIN_PASSWORD}
        isSupabaseReady={supabaseReady}
        apps={apps}
        onPublishApp={handlePublishApp}
        onDeleteApp={handleDeleteApp}
      />

      {/* PWA Install Guide Modal (for iOS / browsers without native prompt) */}
      <InstallGuideModal
        open={installGuideOpen}
        isIOS={isIOS}
        onClose={() => setInstallGuideOpen(false)}
      />

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-5 sm:max-w-sm z-50 rounded-2xl bg-[#131B2E] border border-emerald-500/35 px-4 py-3.5 shadow-2xl flex items-start gap-3"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-semibold text-white">{toast.title}</p>
            {toast.subtitle && (
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Offline Connectivity Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl bg-amber-500/95 text-slate-950 px-3.5 py-2 text-xs font-semibold shadow-lg"
        >
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Offline mode — showing cached catalog</span>
        </div>
      )}
    </div>
  );
}
