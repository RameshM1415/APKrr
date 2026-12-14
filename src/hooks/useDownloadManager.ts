import {useCallback, useEffect, useRef, useState} from 'react';
import type {ActiveDownloadItem, AppItem, DownloadHistoryItem} from '../types';

const HISTORY_STORAGE_KEY = 'apkrr_download_history_v1';

export interface DownloadTarget {
  id: string;
  name: string;
  version: string;
  size: string;
  icon_url: string;
  apk_url: string;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.00 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} GB`;
  }
  if (mb >= 10) {
    return `${mb.toFixed(1)} MB`;
  }
  return `${mb.toFixed(2)} MB`;
}

function parseEstimatedBytes(sizeLabel: string): number | null {
  const match = /([\d.]+)\s*(gb|mb|kb|b)/i.exec(sizeLabel.trim());
  if (!match) return null;
  const val = Number(match[1]);
  if (!Number.isFinite(val) || val <= 0) return null;
  const unit = match[2].toLowerCase();
  if (unit === 'gb') return Math.round(val * 1024 * 1024 * 1024);
  if (unit === 'mb') return Math.round(val * 1024 * 1024);
  if (unit === 'kb') return Math.round(val * 1024);
  return Math.round(val);
}

function makeApkFileName(name: string, version: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const cleanVer = version.replace(/[^a-z0-9._-]+/gi, '');
  return `${slug || 'app'}-v${cleanVer || '1.0'}.apk`;
}

function triggerAnchorDownload(href: string, filename: string): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function loadHistoryFromStorage(): DownloadHistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is DownloadHistoryItem =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.apk_url === 'string'
    );
  } catch {
    return [];
  }
}

export function useDownloadManager(
  onNotify: (title: string, subtitle?: string, variant?: 'success' | 'error') => void,
  options?: {autoSaveHistory?: boolean}
) {
  const autoSaveHistory = options?.autoSaveHistory ?? true;
  const [activeDownloads, setActiveDownloads] = useState<ActiveDownloadItem[]>([]);
  const [history, setHistory] = useState<DownloadHistoryItem[]>(() =>
    loadHistoryFromStorage()
  );

  const controllersRef = useRef<Map<string, AbortController>>(new Map());

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [history]);

  useEffect(() => {
    const controllers = controllersRef.current;
    return () => {
      controllers.forEach((ctrl) => ctrl.abort());
      controllers.clear();
    };
  }, []);

  const recordHistory = useCallback(
    (target: DownloadTarget, resolvedBytes?: number | null) => {
      if (!autoSaveHistory) return;
      const entry: DownloadHistoryItem = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        appId: target.id,
        name: target.name,
        version: target.version,
        size:
          resolvedBytes && resolvedBytes > 0
            ? formatBytes(resolvedBytes)
            : target.size || '—',
        icon_url: target.icon_url,
        apk_url: target.apk_url.trim(),
        downloadedAt: new Date().toISOString(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 100));
    },
    [autoSaveHistory]
  );

  const startDownload = useCallback(
    async (target: DownloadTarget | AppItem, existingDownloadId?: string) => {
      const cleanUrl = target.apk_url.trim();
      const hasRealApk =
        cleanUrl.startsWith('https://') ||
        cleanUrl.startsWith('http://') ||
        cleanUrl.startsWith('blob:');

      if (!hasRealApk) {
        onNotify(
          `${target.name} v${target.version} (${target.size})`,
          'Demo listing — publish an app with a direct GitHub Release APK URL to enable downloads.'
        );
        return;
      }

      const downloadId =
        existingDownloadId ||
        `dl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      // Abort any previous stream sharing this id
      const existingCtrl = controllersRef.current.get(downloadId);
      if (existingCtrl) {
        existingCtrl.abort();
      }

      const controller = new AbortController();
      controllersRef.current.set(downloadId, controller);

      const estimatedTotal = parseEstimatedBytes(target.size);
      const initialItem: ActiveDownloadItem = {
        downloadId,
        appId: target.id,
        name: target.name,
        version: target.version,
        sizeLabel: target.size,
        icon_url: target.icon_url,
        apk_url: cleanUrl,
        loadedBytes: 0,
        totalBytes: estimatedTotal,
        percent: 0,
        status: 'downloading',
        statusNote: 'Connecting...',
        startedAt: new Date().toISOString(),
      };

      setActiveDownloads((prev) => {
        const idx = prev.findIndex((item) => item.downloadId === downloadId);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = initialItem;
          return next;
        }
        return [initialItem, ...prev];
      });

      const filename = makeApkFileName(target.name, target.version);

      try {
        const response = await fetch(cleanUrl, {
          signal: controller.signal,
          mode: 'cors',
        });

        if (!response.ok) {
          throw new Error(`HTTP_${response.status}`);
        }

        const headerLength = Number(response.headers.get('content-length') || '0');
        const totalBytes =
          Number.isFinite(headerLength) && headerLength > 0
            ? headerLength
            : estimatedTotal;

        if (!response.body) {
          const blob = await response.blob();
          const finalBytes = blob.size || totalBytes || 0;
          const blobUrl = URL.createObjectURL(blob);
          triggerAnchorDownload(blobUrl, filename);
          window.setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);

          controllersRef.current.delete(downloadId);
          setActiveDownloads((prev) =>
            prev.map((item) =>
              item.downloadId === downloadId
                ? {
                    ...item,
                    loadedBytes: finalBytes,
                    totalBytes: finalBytes || item.totalBytes,
                    percent: 100,
                    status: 'completed',
                    statusNote: 'Saved to device',
                  }
                : item
            )
          );
          recordHistory(target, finalBytes);
          onNotify(
            `Downloaded ${target.name} v${target.version}`,
            "Tap 'Download Anyway' if warned, then allow 'Install from Unknown Sources'."
          );
          return;
        }

        const reader = response.body.getReader();
        const chunks: BlobPart[] = [];
        let loadedBytes = 0;
        let lastUiUpdate = 0;

        setActiveDownloads((prev) =>
          prev.map((item) =>
            item.downloadId === downloadId
              ? {...item, totalBytes, statusNote: 'Downloading APK...'}
              : item
          )
        );

        while (true) {
          const {done, value} = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            loadedBytes += value.byteLength;

            const now = performance.now();
            if (now - lastUiUpdate >= 60) {
              lastUiUpdate = now;
              const effectiveTotal =
                totalBytes && totalBytes >= loadedBytes ? totalBytes : null;
              const pct = effectiveTotal
                ? Math.min(99, Math.round((loadedBytes / effectiveTotal) * 100))
                : Math.min(95, Math.round((loadedBytes / (loadedBytes + 512 * 1024)) * 100));

              setActiveDownloads((prev) =>
                prev.map((item) =>
                  item.downloadId === downloadId
                    ? {
                        ...item,
                        loadedBytes,
                        totalBytes: effectiveTotal ?? item.totalBytes,
                        percent: pct,
                        statusNote: 'Downloading APK...',
                      }
                    : item
                )
              );
            }
          }
        }

        const blob = new Blob(chunks, {
          type: 'application/vnd.android.package-archive',
        });
        const blobUrl = URL.createObjectURL(blob);
        triggerAnchorDownload(blobUrl, filename);
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);

        const finalTotal = loadedBytes || totalBytes || 0;
        controllersRef.current.delete(downloadId);
        setActiveDownloads((prev) =>
          prev.map((item) =>
            item.downloadId === downloadId
              ? {
                  ...item,
                  loadedBytes: finalTotal,
                  totalBytes: finalTotal || item.totalBytes,
                  percent: 100,
                  status: 'completed',
                  statusNote: 'Download complete',
                }
              : item
          )
        );

        recordHistory(target, finalTotal);
        onNotify(
          `Downloaded ${target.name} v${target.version}`,
          "Tap 'Download Anyway' if warned, then allow 'Install from Unknown Sources'."
        );
      } catch (err) {
        controllersRef.current.delete(downloadId);

        if (err instanceof DOMException && err.name === 'AbortError') {
          setActiveDownloads((prev) =>
            prev.map((item) =>
              item.downloadId === downloadId
                ? {
                    ...item,
                    status: 'cancelled',
                    statusNote: 'Download cancelled',
                  }
                : item
            )
          );
          return;
        }

        const errMessage = err instanceof Error ? err.message : '';
        const isHttpFailure = errMessage.startsWith('HTTP_');

        if (isHttpFailure) {
          const code = errMessage.replace('HTTP_', '');
          setActiveDownloads((prev) =>
            prev.map((item) =>
              item.downloadId === downloadId
                ? {
                    ...item,
                    status: 'error',
                    statusNote: `Server returned HTTP ${code}. Tap Retry to try again.`,
                  }
                : item
            )
          );
          onNotify(
            `Download failed (${target.name})`,
            `Server responded with HTTP ${code}.`,
            'error'
          );
          return;
        }

        // CORS or opaque redirect fallback: trigger direct browser download seamlessly
        triggerAnchorDownload(cleanUrl, filename);
        setActiveDownloads((prev) =>
          prev.map((item) =>
            item.downloadId === downloadId
              ? {
                  ...item,
                  loadedBytes: item.totalBytes || item.loadedBytes,
                  percent: 100,
                  status: 'direct',
                  statusNote: 'Direct browser download started (CORS fallback)',
                }
              : item
          )
        );
        recordHistory(target, estimatedTotal);
        onNotify(
          `Downloading ${target.name} v${target.version}`,
          "Direct download started. Tap 'Download Anyway' if warned, then allow 'Install from Unknown Sources'."
        );
      }
    },
    [onNotify, recordHistory]
  );

  const cancelDownload = useCallback((downloadId: string) => {
    const ctrl = controllersRef.current.get(downloadId);
    if (ctrl) {
      ctrl.abort();
      controllersRef.current.delete(downloadId);
    }
    setActiveDownloads((prev) =>
      prev.map((item) =>
        item.downloadId === downloadId
          ? {...item, status: 'cancelled', statusNote: 'Download cancelled'}
          : item
      )
    );
  }, []);

  const retryDownload = useCallback(
    (downloadId: string) => {
      const target = activeDownloads.find((item) => item.downloadId === downloadId);
      if (!target) return;
      void startDownload(
        {
          id: target.appId,
          name: target.name,
          version: target.version,
          size: target.sizeLabel,
          icon_url: target.icon_url,
          apk_url: target.apk_url,
        },
        downloadId
      );
    },
    [activeDownloads, startDownload]
  );

  const dismissActiveDownload = useCallback((downloadId: string) => {
    const ctrl = controllersRef.current.get(downloadId);
    if (ctrl) {
      ctrl.abort();
      controllersRef.current.delete(downloadId);
    }
    setActiveDownloads((prev) => prev.filter((item) => item.downloadId !== downloadId));
  }, []);

  const removeFromHistory = useCallback((historyId: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== historyId));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const downloadingCount = activeDownloads.filter(
    (item) => item.status === 'downloading'
  ).length;

  return {
    activeDownloads,
    downloadingCount,
    history,
    startDownload,
    cancelDownload,
    retryDownload,
    dismissActiveDownload,
    removeFromHistory,
    clearHistory,
  };
}
