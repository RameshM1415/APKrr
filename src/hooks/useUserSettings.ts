import {useCallback, useEffect, useState} from 'react';

const SETTINGS_STORAGE_KEY = 'apkrr_user_settings_v1';

export interface UserSettings {
  displayName: string;
  autoSaveHistory: boolean;
  showInstallGuide: boolean;
  compactView: boolean;
}

const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'APKrr User',
  autoSaveHistory: true,
  showInstallGuide: true,
  compactView: false,
};

function loadSettings(): UserSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim().length > 0
          ? parsed.displayName.trim()
          : DEFAULT_SETTINGS.displayName,
      autoSaveHistory:
        typeof parsed.autoSaveHistory === 'boolean'
          ? parsed.autoSaveHistory
          : DEFAULT_SETTINGS.autoSaveHistory,
      showInstallGuide:
        typeof parsed.showInstallGuide === 'boolean'
          ? parsed.showInstallGuide
          : DEFAULT_SETTINGS.showInstallGuide,
      compactView:
        typeof parsed.compactView === 'boolean'
          ? parsed.compactView
          : DEFAULT_SETTINGS.compactView,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export interface DetectedDeviceInfo {
  os: string;
  browser: string;
  mode: 'Installed App' | 'Web Browser';
}

export function detectDeviceInfo(): DetectedDeviceInfo {
  if (typeof navigator === 'undefined') {
    return {os: 'Android', browser: 'Chrome', mode: 'Web Browser'};
  }

  const ua = navigator.userAgent;

  let os = 'Unknown OS';
  const androidMatch = /Android\s([\d.]+)/i.exec(ua);
  if (androidMatch) {
    os = `Android ${androidMatch[1]}`;
  } else if (/Android/i.test(ua)) {
    os = 'Android';
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    os = 'iOS';
  } else if (/Windows NT/i.test(ua)) {
    os = 'Windows';
  } else if (/Mac OS X/i.test(ua)) {
    os = 'macOS';
  } else if (/CrOS/i.test(ua)) {
    os = 'ChromeOS';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
  }

  let browser = 'Browser';
  if (/SamsungBrowser/i.test(ua)) {
    browser = 'Samsung Internet';
  } else if (/EdgA?|Edge/i.test(ua)) {
    browser = 'Microsoft Edge';
  } else if (/OPR|Opera/i.test(ua)) {
    browser = 'Opera';
  } else if (/Firefox|FxiOS/i.test(ua)) {
    browser = 'Firefox';
  } else if (/Chrome|CriOS/i.test(ua)) {
    browser = 'Chrome';
  } else if (/Safari/i.test(ua)) {
    browser = 'Safari';
  }

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as unknown as {standalone?: boolean}).standalone === true);

  return {
    os,
    browser,
    mode: isStandalone ? 'Installed App' : 'Web Browser',
  };
}

export function useUserSettings() {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors cleanly
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => ({...prev, ...patch}));
  }, []);

  return {
    settings,
    updateSettings,
  };
}
