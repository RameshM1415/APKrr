import React from 'react';
import {MoreVertical, PlusSquare, Share, Smartphone, X} from 'lucide-react';

interface InstallGuideModalProps {
  open: boolean;
  isIOS: boolean;
  onClose: () => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  open,
  isIOS,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-guide-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="pwa-install-guide-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                Install APKrr App
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Launch full-screen from your home screen
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-sm text-slate-600 dark:text-slate-300">
          {isIOS ? (
            <>
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/80 border border-slate-200/80 dark:border-white/[0.07]">
                <Share className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  1. Tap the <strong className="text-slate-900 dark:text-white">Share</strong> button in Safari&apos;s bottom toolbar.
                </p>
              </div>
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/80 border border-slate-200/80 dark:border-white/[0.07]">
                <PlusSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  2. Scroll down and select <strong className="text-slate-900 dark:text-white">Add to Home Screen</strong>, then tap <strong className="text-slate-900 dark:text-white">Add</strong>.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/80 border border-slate-200/80 dark:border-white/[0.07]">
                <MoreVertical className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  1. Open this site directly in <strong className="text-slate-900 dark:text-white">Chrome</strong> and tap the browser menu (<strong className="text-slate-900 dark:text-white">⋮</strong>) or install icon in the address bar.
                </p>
              </div>
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/80 border border-slate-200/80 dark:border-white/[0.07]">
                <PlusSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  2. Choose <strong className="text-slate-900 dark:text-white">Install app</strong> or <strong className="text-slate-900 dark:text-white">Add to Home screen</strong> to run APKrr as a standalone native-style app.
                </p>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[44px] rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold text-sm transition-colors active:scale-[0.98] cursor-pointer"
        >
          Got It
        </button>
      </div>
    </div>
  );
};
