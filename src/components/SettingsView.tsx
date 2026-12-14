import React, {useMemo, useState} from 'react';
import {
  Check,
  Database,
  Edit3,
  Info,
  RefreshCw,
  Share2,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {detectDeviceInfo, type UserSettings} from '../hooks/useUserSettings';
import {MadeInIndiaBadge} from './MadeInIndiaBadge';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  downloadHistoryCount: number;
  onClearHistory: () => void;
  onRefreshCatalog: () => Promise<void>;
  onNotify: (title: string, subtitle?: string, variant?: 'success' | 'error') => void;
}

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  id,
  label,
  description,
  checked,
  onChange,
}) => (
  <div className="flex items-center justify-between gap-4 py-3.5">
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="block font-display text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
      >
        {label}
      </label>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{description}</p>
    </div>

    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-7 rounded-full transition-colors duration-200 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
        checked ? 'bg-[#10B981]' : 'bg-slate-300 dark:bg-slate-700/90'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  downloadHistoryCount,
  onClearHistory,
  onRefreshCatalog,
  onNotify,
}) => {
  const deviceInfo = useMemo(() => detectDeviceInfo(), []);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(settings.displayName);
  const [confirmClear, setConfirmClear] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const initials = settings.displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'AU';

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim() || 'APKrr User';
    onUpdateSettings({displayName: cleaned});
    setNameDraft(cleaned);
    setEditingName(false);
    onNotify('Profile updated', `Display name saved as "${cleaned}".`);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshCatalog();
      onNotify('Catalog refreshed', 'Latest APKs loaded from Supabase.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleShareStore = async () => {
    const shareUrl = window.location.origin;
    const shareData = {
      title: 'APKrr — Download Free Android APKs & Games',
      text: 'Discover and download direct Android APKs on APKrr.',
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      onNotify('Store link copied', shareUrl);
    } catch {
      onNotify('Share APKrr', `Copy link: ${shareUrl}`);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Personalize APKrr preferences, storage, and Android install helpers
        </p>
      </div>

      {/* 1. User Profile Card */}
      <section
        aria-label="User profile"
        className="rounded-2xl bg-white dark:bg-[#131B2E]/95 border border-slate-200 dark:border-white/[0.08] p-5 shadow-xs dark:shadow-none"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-[#10B981]/15 border border-emerald-200 dark:border-emerald-500/35 flex items-center justify-center font-display text-lg font-bold text-emerald-700 dark:text-emerald-400 shrink-0 select-none">
            {initials}
          </div>

          <div className="flex-1 min-w-0">
            {editingName ? (
              <form onSubmit={handleSaveName} className="flex flex-wrap items-center gap-2">
                <label htmlFor="profile-display-name" className="sr-only">
                  Display name
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  maxLength={40}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  autoFocus
                  placeholder="Enter display name"
                  className="flex-1 min-w-[160px] h-10 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-emerald-500 dark:border-emerald-500/60 px-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(settings.displayName);
                    setEditingName(false);
                  }}
                  aria-label="Cancel editing name"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">
                  {settings.displayName}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(settings.displayName);
                    setEditingName(true);
                  }}
                  aria-label="Edit display name"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <Smartphone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                {deviceInfo.os}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span>{deviceInfo.browser}</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span>{deviceInfo.mode}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. App Preferences (Working Toggles) */}
      <section
        aria-label="App preferences"
        className="rounded-2xl bg-white dark:bg-[#131B2E]/95 border border-slate-200 dark:border-white/[0.08] px-5 py-2 divide-y divide-slate-100 dark:divide-white/[0.06] shadow-xs dark:shadow-none"
      >
        <div className="py-3">
          <h2 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
            App Preferences
          </h2>
        </div>

        <ToggleRow
          id="pref-auto-save-history"
          label="Auto-save Download History"
          description="Automatically log every downloaded APK in your local Downloads tab."
          checked={settings.autoSaveHistory}
          onChange={(val) => onUpdateSettings({autoSaveHistory: val})}
        />

        <div className="py-1">
          <ToggleRow
            id="pref-install-guide"
            label="Show 'Unknown Sources' Install Guide"
            description="Display step-by-step sideloading instructions for Android devices."
            checked={settings.showInstallGuide}
            onChange={(val) => onUpdateSettings({showInstallGuide: val})}
          />

          {settings.showInstallGuide && (
            <div className="mb-3 rounded-xl bg-emerald-50/70 dark:bg-[#0B0F19]/85 border border-emerald-200 dark:border-emerald-500/20 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-display font-semibold text-emerald-700 dark:text-emerald-400">
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>How to install APKs on Android</span>
              </div>
              <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed list-decimal list-inside">
                <li>
                  Tap the downloaded <span className="font-mono text-slate-900 dark:text-slate-200">.apk</span> file from your browser Downloads or Files app (tap <strong className="text-slate-950 dark:text-white">Download Anyway</strong> if Chrome prompts).
                </li>
                <li>
                  When Android asks for permission, tap <strong className="text-slate-950 dark:text-white">Settings</strong> and switch on <strong className="text-slate-950 dark:text-white">Allow from this source</strong>.
                </li>
                <li>
                  Return and tap <strong className="text-slate-950 dark:text-white">Install</strong> to add the app to your phone.
                </li>
              </ol>
            </div>
          )}
        </div>

        <ToggleRow
          id="pref-compact-view"
          label="Compact App List View"
          description="Use tighter spacing and denser cards in the main store catalog."
          checked={settings.compactView}
          onChange={(val) => onUpdateSettings({compactView: val})}
        />
      </section>

      {/* 3. Storage & Data Management */}
      <section
        aria-label="Storage and data management"
        className="rounded-2xl bg-white dark:bg-[#131B2E]/95 border border-slate-200 dark:border-white/[0.08] p-5 space-y-4 shadow-xs dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
              Storage &amp; Data Management
            </h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {downloadHistoryCount} cached {downloadHistoryCount === 1 ? 'download' : 'downloads'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="min-h-[46px] px-4 rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {refreshing ? 'Refreshing Catalog...' : 'Refresh App Store Catalog'}
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                  onNotify('Download history cleared', 'All cached history items have been removed.');
                }}
                className="flex-1 min-h-[46px] px-3 rounded-xl bg-rose-500 hover:bg-rose-600 dark:hover:bg-rose-400 text-white font-display font-semibold text-xs transition-colors cursor-pointer"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[46px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={downloadHistoryCount === 0}
              onClick={() => setConfirmClear(true)}
              className="min-h-[46px] px-4 rounded-xl bg-slate-50 dark:bg-[#0B0F19] hover:bg-rose-50 dark:hover:bg-rose-500/15 border border-slate-200 dark:border-white/[0.1] hover:border-rose-300 dark:hover:border-rose-500/35 text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 font-display font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Clear Download History
            </button>
          )}
        </div>
      </section>

      {/* 4. Share & Support */}
      <section
        aria-label="Share and support"
        className="rounded-2xl bg-white dark:bg-[#131B2E]/95 border border-slate-200 dark:border-white/[0.08] p-5 space-y-4 shadow-xs dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
            Share &amp; About
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">v1.0.0</span>
        </div>

        <button
          type="button"
          onClick={handleShareStore}
          className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-50 dark:bg-[#0B0F19] hover:bg-emerald-100/80 dark:hover:bg-white/[0.05] border border-emerald-300 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-400 font-display font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] cursor-pointer"
        >
          <Share2 className="w-4 h-4" aria-hidden="true" />
          Share APKrr Store
        </button>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0B0F19]/80 border border-slate-200/80 dark:border-white/[0.07] p-4 space-y-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">About APKrr</h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            APKrr provides fast, direct Android APK distribution with transparent version tags, file sizes, and release history. Always verify package signatures before installing updates on your device.
          </p>
        </div>
      </section>

      {/* Bottom Settings Branding */}
      <div className="pt-2 pb-4 flex justify-center">
        <div className="rounded-2xl bg-white dark:bg-[#131B2E]/75 border border-slate-200 dark:border-white/[0.07] px-4 py-2.5 shadow-xs dark:shadow-none">
          <MadeInIndiaBadge />
        </div>
      </div>
    </div>
  );
};
