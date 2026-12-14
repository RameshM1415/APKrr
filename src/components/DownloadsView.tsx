import React, {useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  HardDrive,
  RotateCcw,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import type {ActiveDownloadItem, DownloadHistoryItem} from '../types';
import {formatBytes, type DownloadTarget} from '../hooks/useDownloadManager';
import {AppImage} from './AppImage';

interface DownloadsViewProps {
  activeDownloads: ActiveDownloadItem[];
  history: DownloadHistoryItem[];
  onCancelDownload: (downloadId: string) => void;
  onRetryDownload: (downloadId: string) => void;
  onDismissActive: (downloadId: string) => void;
  onDownloadAgain: (target: DownloadTarget) => void;
  onRemoveHistory: (historyId: string) => void;
  onClearHistory: () => void;
  onBrowseStore: () => void;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const DownloadsView: React.FC<DownloadsViewProps> = ({
  activeDownloads,
  history,
  onCancelDownload,
  onRetryDownload,
  onDismissActive,
  onDownloadAgain,
  onRemoveHistory,
  onClearHistory,
  onBrowseStore,
}) => {
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const runningCount = activeDownloads.filter((d) => d.status === 'downloading').length;

  return (
    <div className="space-y-8">
      {/* Section 1: Active Downloads & Live Progress */}
      <section aria-label="Active downloads" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Downloads
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Live transfer progress and your saved APK download history
            </p>
          </div>
          {runningCount > 0 && (
            <span className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">
              {runningCount} active
            </span>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-sm font-semibold text-slate-700 dark:text-slate-300">
            Active Transfers
          </h2>

          {activeDownloads.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#131B2E]/75 border border-slate-200 dark:border-white/[0.08] px-5 py-8 text-center shadow-xs dark:shadow-none">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.08] mx-auto flex items-center justify-center text-slate-500 dark:text-slate-400">
                <Download className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-slate-200">
                No active downloads right now
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Tap Download or Get APK on any app to track transfer progress here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeDownloads.map((item) => {
                const isDownloading = item.status === 'downloading';
                const isDone = item.status === 'completed' || item.status === 'direct';
                const isFailed = item.status === 'error';
                const isCancelled = item.status === 'cancelled';

                const sizeProgressText =
                  item.status === 'direct'
                    ? item.sizeLabel || 'Direct browser transfer'
                    : item.totalBytes && item.totalBytes > 0
                      ? `${formatBytes(item.loadedBytes)} / ${formatBytes(item.totalBytes)}`
                      : `${formatBytes(item.loadedBytes)} / ${item.sizeLabel || '—'}`;

                return (
                  <article
                    key={item.downloadId}
                    className="rounded-2xl bg-white dark:bg-[#131B2E]/95 border border-slate-200 dark:border-white/[0.08] p-4 space-y-3.5 shadow-xs dark:shadow-none"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.08] shrink-0">
                        <AppImage
                          src={item.icon_url}
                          alt={`${item.name} icon`}
                          fallbackLabel={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                            {item.name}
                          </h3>
                          <span
                            className={`font-mono text-xs sm:text-sm font-semibold tabular-nums shrink-0 ${
                              isFailed
                                ? 'text-rose-600 dark:text-rose-400'
                                : isCancelled
                                  ? 'text-amber-600 dark:text-amber-300'
                                  : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {item.percent}%
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono tabular-nums">v{item.version}</span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {sizeProgressText}
                          </span>
                        </div>
                      </div>

                      {!isDownloading && (
                        <button
                          type="button"
                          onClick={() => onDismissActive(item.downloadId)}
                          aria-label={`Dismiss ${item.name}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] shrink-0 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Live Progress Bar */}
                    <div
                      className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-[#0B0F19] overflow-hidden border border-slate-200/60 dark:border-white/[0.05]"
                      role="progressbar"
                      aria-valuenow={item.percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${item.name} download progress`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${
                          isFailed
                            ? 'bg-rose-500'
                            : isCancelled
                              ? 'bg-amber-400'
                              : 'bg-[#10B981]'
                        }`}
                        style={{width: `${item.percent}%`}}
                      />
                    </div>

                    {/* Status Note + Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-1.5 text-xs min-w-0">
                        {isDone ? (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        ) : isFailed || isCancelled ? (
                          <AlertCircle
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isFailed
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-300'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <HardDrive
                            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-slate-600 dark:text-slate-300 truncate">
                          {item.statusNote || (isDownloading ? 'Downloading...' : 'Ready')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isDownloading && (
                          <button
                            type="button"
                            onClick={() => onCancelDownload(item.downloadId)}
                            className="min-h-[38px] px-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/12 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-display font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            Cancel
                          </button>
                        )}

                        {(isCancelled || isFailed) && (
                          <button
                            type="button"
                            onClick={() => onRetryDownload(item.downloadId)}
                            className="min-h-[38px] px-3.5 rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] text-xs font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            Retry
                          </button>
                        )}

                        {isDone && (
                          <button
                            type="button"
                            onClick={() => onRetryDownload(item.downloadId)}
                            className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#0B0F19] hover:bg-slate-200/80 dark:hover:bg-white/[0.06] border border-slate-200 dark:border-white/[0.1] text-slate-800 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            Download Again
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Download History (localStorage) */}
      <section aria-label="Download history" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Download History
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {history.length} {history.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          {history.length > 0 && (
            confirmClearAll ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClearAll(false);
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-rose-500 hover:bg-rose-600 dark:hover:bg-rose-400 text-white text-xs font-display font-semibold transition-colors cursor-pointer"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#131B2E] hover:bg-rose-50 dark:hover:bg-rose-500/15 border border-slate-200 dark:border-white/[0.08] hover:border-rose-300 dark:hover:border-rose-500/30 text-slate-700 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear All History
              </button>
            )
          )}
        </div>

        {history.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-[#131B2E]/80 border border-slate-200 dark:border-white/[0.08] px-6 py-12 text-center shadow-xs dark:shadow-none">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-[#0B0F19] border border-emerald-200/80 dark:border-white/[0.08] mx-auto flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="mt-3.5 font-display text-base font-semibold text-slate-900 dark:text-slate-200">
              Your download history is empty
            </p>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
              Every APK you download is automatically saved here so you can re-download anytime.
            </p>
            <button
              type="button"
              onClick={onBrowseStore}
              className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold text-sm inline-flex items-center gap-2 transition-colors active:scale-[0.98] cursor-pointer"
            >
              <Store className="w-4 h-4" aria-hidden="true" />
              Browse Store
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {history.map((entry) => (
              <article
                key={entry.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3.5 p-4 rounded-2xl bg-white dark:bg-[#131B2E]/90 border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.14] shadow-xs dark:shadow-none transition-colors"
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.08] shrink-0">
                    <AppImage
                      src={entry.icon_url}
                      alt={`${entry.name} icon`}
                      fallbackLabel={entry.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                      {entry.name}
                    </h3>

                    <div className="mt-1 flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      <span>v{entry.version}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span>{entry.size}</span>
                    </div>

                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                      {formatDateTime(entry.downloadedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-white/[0.06] shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onDownloadAgain({
                        id: entry.appId,
                        name: entry.name,
                        version: entry.version,
                        size: entry.size,
                        icon_url: entry.icon_url,
                        apk_url: entry.apk_url,
                      })
                    }
                    className="flex-1 sm:flex-initial min-h-[42px] px-3.5 rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                    Download Again
                  </button>

                  <a
                    href={entry.apk_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open direct APK URL"
                    aria-label={`Open direct APK link for ${entry.name}`}
                    className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-[#0B0F19] hover:bg-slate-200 dark:hover:bg-white/[0.07] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onRemoveHistory(entry.id)}
                    title="Remove from History"
                    aria-label={`Remove ${entry.name} from history`}
                    className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/25 text-rose-600 dark:text-rose-300 transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
