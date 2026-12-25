import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Smartphone,
  Store,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import {DEMO_APPS} from './data/demoApps';
import {
  ADMIN_PASSWORD,
  deleteAppFromSupabase,
  fetchAppsFromSupabase,
  publishAppToSupabase,
  updateAppInSupabase,
} from './lib/supabaseService';
import {useOnlineStatus, usePWAInstall} from './hooks/usePWAInstall';
import {useDownloadManager} from './hooks/useDownloadManager';
import {useUserSettings} from './hooks/useUserSettings';
import {useTheme} from './hooks/useTheme';
import {
  FILTER_CATEGORIES,
  type AppItem,
  type FilterCategory,
  type NewAppUploadInput,
  type UpdateAppInput,
  type UploadProgressState,
} from './types';
import {FeaturedSlider, FeaturedSliderSkeleton} from './components/FeaturedSlider';
import {AppCard, AppCardSkeleton} from './components/AppCard';
import {AppDetailModal} from './components/AppDetailModal';
import {AdminModal} from './components/AdminModal';
import {InstallGuideModal} from './components/InstallGuideModal';
import {DownloadsView} from './components/DownloadsView';
import {SettingsView} from './components/SettingsView';
import {MadeInIndiaBadge} from './components/MadeInIndiaBadge';

interface ToastNotice {
  id: number;
  title: string;
  subtitle?: string;
  variant?: 'success' | 'error';
}

export default function App() {
  const supabaseReady = true;

  const [apps, setApps] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<'store' | 'downloads' | 'settings'>('store');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('All');
  const [selectedApp, setSelectedApp] = useState<AppItem | null>(null);

  const [adminOpen, setAdminOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const isOnline = useOnlineStatus();
  const {settings, updateSettings} = useUserSettings();
  const {isDark, toggleTheme} = useTheme();

  // Secret 5-tap within 2 seconds detector on header logo/title
  const tapTimestampsRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (title: string, subtitle?: string, variant: 'success' | 'error' = 'success') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({id: Date.now(), title, subtitle, variant});
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4500);
    },
    []
  );

  const {
    activeDownloads,
    downloadingCount,
    history: downloadHistory,
    startDownload,
    cancelDownload,
    retryDownload,
    dismissActiveDownload,
    removeFromHistory,
    clearHistory,
  } = useDownloadManager(showToast, {autoSaveHistory: settings.autoSaveHistory});

  const downloadsBadgeCount =
    downloadingCount > 0 ? downloadingCount : downloadHistory.length;

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setFetchError(null);

    try {
      const remoteApps = await fetchAppsFromSupabase();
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
  }, []);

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
      void startDownload(app);
    },
    [startDownload]
  );

  const handlePublishApp = async (
    input: NewAppUploadInput,
    onProgress: (state: UploadProgressState) => void
  ) => {
    const created = await publishAppToSupabase(input, onProgress);
    setApps((prev) => [created, ...prev]);
  };

  const handleUpdateApp = async (
    appId: string,
    input: UpdateAppInput,
    onProgress: (state: UploadProgressState) => void
  ) => {
    if (appId.startsWith('demo-') || appId.startsWith('local-')) {
      const updatedScreenshots = [...input.screenshotUrls];
      const nextIconUrl = input.iconFile
        ? URL.createObjectURL(input.iconFile)
        : input.iconUrl.trim();
      setApps((prev) =>
        prev.map((item) =>
          item.id === appId
            ? {
                ...item,
                name: input.name.trim(),
                developer: input.developer.trim(),
                category: input.category,
                version: input.version.trim(),
                size: input.size.trim(),
                rating: input.rating,
                description: input.description.trim(),
                icon_url: nextIconUrl,
                banner_url:
                  input.bannerUrl?.trim() || updatedScreenshots[0] || item.banner_url,
                screenshots: updatedScreenshots,
                apk_url: input.apkUrl.trim(),
                featured: input.featured,
              }
            : item
        )
      );
      setSelectedApp((current) =>
        current?.id === appId
          ? {
              ...current,
              name: input.name.trim(),
              developer: input.developer.trim(),
              category: input.category,
              version: input.version.trim(),
              size: input.size.trim(),
              rating: input.rating,
              description: input.description.trim(),
              icon_url: nextIconUrl,
              banner_url:
                input.bannerUrl?.trim() || updatedScreenshots[0] || current.banner_url,
              screenshots: updatedScreenshots,
              apk_url: input.apkUrl.trim(),
              featured: input.featured,
            }
          : current
      );
      onProgress({percent: 100, label: 'Changes saved'});
      return;
    }

    const updated = await updateAppInSupabase(appId, input, onProgress);
    setApps((prev) => prev.map((item) => (item.id === appId ? updated : item)));
    setSelectedApp((current) => (current?.id === appId ? updated : current));

    try {
      const refreshedApps = await fetchAppsFromSupabase();
      setApps(refreshedApps);
      const refreshedTarget = refreshedApps.find((item) => item.id === appId);
      if (refreshedTarget) {
        setSelectedApp((current) =>
          current?.id === appId ? refreshedTarget : current
        );
      }
    } catch {
      // Keep the updated row already returned from Supabase
    }
  };

  const handleDeleteApp = async (appId: string) => {
    if (!appId.startsWith('demo-') && !appId.startsWith('local-')) {
      await deleteAppFromSupabase(appId);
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
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/90 dark:bg-[#0B0F19]/88 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/[0.07] transition-colors duration-200">
        <div className="max-w-7xl mx-auto h-full px-3.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-5">
          {/* Brand Logo + Name (5 taps within 2s unlocks Admin Panel) */}
          <button
            type="button"
            onClick={handleBrandTap}
            className="flex items-center gap-2 sm:gap-2.5 min-h-[44px] pr-1 rounded-xl select-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            aria-label="APKrr Home"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 dark:bg-[#131B2E] border border-emerald-200/80 dark:border-white/[0.1] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-[#10B981] stroke-[2.5]" aria-hidden="true" />
            </div>
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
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
                className="w-4 h-4 text-slate-400 dark:text-slate-400 absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="store-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeNav !== 'store') {
                    setActiveNav('store');
                  }
                }}
                placeholder="Search APKs, games, tools..."
                className="w-full h-10 sm:h-11 rounded-xl bg-slate-100 dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.08] pl-9 sm:pl-10 pr-8 sm:pr-9 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-[#131B2E] focus:border-emerald-500 dark:focus:border-emerald-500/70 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right Header Controls: Theme Toggle (Sun/Moon) & Optional Install App */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="min-h-[40px] min-w-[40px] sm:min-h-[42px] sm:min-w-[42px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-amber-300 hover:text-slate-900 dark:hover:text-amber-200 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-200/70 dark:hover:bg-[#1A2540] transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {isDark ? (
                <Sun className="w-[18px] h-[18px]" aria-hidden="true" />
              ) : (
                <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
              )}
            </button>

            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="min-h-[40px] sm:min-h-[42px] px-2.5 sm:px-4 rounded-xl bg-emerald-50 dark:bg-[#131B2E] hover:bg-emerald-100/80 dark:hover:bg-[#1A2540] border border-emerald-500/40 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-400 font-display font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Install App</span>
                <span className="sm:hidden">Install</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-10 space-y-7 sm:space-y-9">
        {activeNav === 'downloads' ? (
          <DownloadsView
            activeDownloads={activeDownloads}
            history={downloadHistory}
            onCancelDownload={cancelDownload}
            onRetryDownload={retryDownload}
            onDismissActive={dismissActiveDownload}
            onDownloadAgain={(target) => void startDownload(target)}
            onRemoveHistory={removeFromHistory}
            onClearHistory={clearHistory}
            onBrowseStore={() => setActiveNav('store')}
          />
        ) : activeNav === 'settings' ? (
          <SettingsView
            settings={settings}
            onUpdateSettings={updateSettings}
            downloadHistoryCount={downloadHistory.length}
            onClearHistory={clearHistory}
            onRefreshCatalog={loadCatalog}
            onNotify={showToast}
          />
        ) : (
          <>
        {fetchError && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50 dark:bg-[#131B2E] border border-amber-300/80 dark:border-amber-500/30 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={loadCatalog}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-200/70 dark:bg-white/[0.06] hover:bg-amber-200 dark:hover:bg-white/[0.12] text-amber-950 dark:text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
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
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {isSearching
                ? `Results for "${searchQuery.trim()}"`
                : selectedCategory === 'All'
                  ? 'Top Android APKs'
                  : selectedCategory}
            </h2>

            {!loading && (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono tabular-nums">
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
                      ? 'bg-[#10B981] text-[#041E15] font-display font-bold shadow-sm shadow-emerald-600/20 dark:shadow-emerald-950/30'
                      : 'bg-white dark:bg-[#131B2E] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/[0.08] hover:text-slate-950 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/20'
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
            <div className="rounded-3xl bg-white dark:bg-[#131B2E]/80 border border-slate-200 dark:border-white/[0.08] px-6 py-14 text-center shadow-xs dark:shadow-none">
              <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-200">
                {apps.length === 0 ? 'No apps published yet' : 'No matching APKs found'}
              </p>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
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
            <div
              className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 ${
                settings.compactView ? 'gap-2.5' : 'gap-3.5 sm:gap-4'
              }`}
            >
              {filteredApps.map((app) => (
                <AppCard
                  key={app.id}
                  app={app}
                  onSelect={setSelectedApp}
                  onDownload={handleDownloadApk}
                  compact={settings.compactView}
                />
              ))}
            </div>
          )}
        </section>
          </>
        )}
      </main>

      {/* Quiet Clean Footer (spaced cleanly above fixed bottom navigation) */}
      <footer className="border-t border-slate-200/90 dark:border-white/[0.06] pt-6 pb-24 px-4 sm:px-6 transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex flex-col items-center gap-3 text-xs text-slate-500 dark:text-slate-500 text-center">
          <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2">
            <p className="font-display text-slate-700 dark:text-slate-400 font-semibold">APKrr</p>
            <p>Direct Android APK distribution · Verify signatures before installing.</p>
          </div>
          <MadeInIndiaBadge className="pt-1" />
        </div>
      </footer>

      {/* Fixed Bottom Navigation Bar (3 Tabs: Home / Store, Downloads, Settings) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-[#0B0F19]/92 backdrop-blur-xl border-t border-slate-200 dark:border-white/[0.08] transition-colors duration-200"
      >
        <div className="max-w-lg mx-auto h-full grid grid-cols-3 px-2">
          <button
            type="button"
            onClick={() => setActiveNav('store')}
            aria-current={activeNav === 'store' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-colors cursor-pointer ${
              activeNav === 'store'
                ? 'text-emerald-600 dark:text-[#10B981]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Store
              className={`w-5 h-5 ${activeNav === 'store' ? 'stroke-[2.4]' : 'stroke-[1.9]'}`}
              aria-hidden="true"
            />
            <span className="text-[11px] font-display font-semibold tracking-tight whitespace-nowrap">
              Home / Store
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveNav('downloads')}
            aria-current={activeNav === 'downloads' ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-colors cursor-pointer ${
              activeNav === 'downloads'
                ? 'text-emerald-600 dark:text-[#10B981]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span className="relative inline-flex items-center justify-center">
              <Download
                className={`w-5 h-5 ${activeNav === 'downloads' ? 'stroke-[2.4]' : 'stroke-[1.9]'}`}
                aria-hidden="true"
              />
              {downloadsBadgeCount > 0 && (
                <span
                  className={`absolute -top-1.5 -right-3.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-mono font-bold tabular-nums flex items-center justify-center border-2 border-white dark:border-[#0B0F19] ${
                    downloadingCount > 0
                      ? 'bg-[#10B981] text-[#041E15]'
                      : 'bg-slate-800 dark:bg-slate-200 text-white dark:text-[#0B0F19]'
                  }`}
                >
                  {downloadsBadgeCount > 99 ? '99+' : downloadsBadgeCount}
                </span>
              )}
            </span>
            <span className="text-[11px] font-display font-semibold tracking-tight whitespace-nowrap">
              Downloads
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveNav('settings')}
            aria-current={activeNav === 'settings' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-colors cursor-pointer ${
              activeNav === 'settings'
                ? 'text-emerald-600 dark:text-[#10B981]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Settings
              className={`w-5 h-5 ${activeNav === 'settings' ? 'stroke-[2.4]' : 'stroke-[1.9]'}`}
              aria-hidden="true"
            />
            <span className="text-[11px] font-display font-semibold tracking-tight whitespace-nowrap">
              Settings
            </span>
          </button>
        </div>
      </nav>

      {/* App Details Modal */}
      <AppDetailModal
        app={selectedApp}
        onClose={() => setSelectedApp(null)}
        onDownload={handleDownloadApk}
        showInstallGuide={settings.showInstallGuide}
      />

      {/* Secret 5-Tap Admin Panel Modal */}
      <AdminModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        adminPassword={ADMIN_PASSWORD}
        isSupabaseReady={supabaseReady}
        apps={apps}
        onPublishApp={handlePublishApp}
        onUpdateApp={handleUpdateApp}
        onDeleteApp={handleDeleteApp}
        onNotify={showToast}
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
          role={toast.variant === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`fixed bottom-20 inset-x-4 sm:inset-x-auto sm:right-5 sm:max-w-sm z-[70] rounded-2xl bg-white dark:bg-[#131B2E] border px-4 py-3.5 shadow-xl dark:shadow-2xl flex items-start gap-3 ${
            toast.variant === 'error'
              ? 'border-rose-300 dark:border-rose-500/45'
              : 'border-emerald-300 dark:border-emerald-500/35'
          }`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">{toast.title}</p>
            {toast.subtitle && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">{toast.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Offline Connectivity Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 left-4 z-40 inline-flex items-center gap-2 rounded-xl bg-amber-500/95 text-slate-950 px-3.5 py-2 text-xs font-semibold shadow-lg"
        >
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Offline mode — showing cached catalog</span>
        </div>
      )}
    </div>
  );
}
