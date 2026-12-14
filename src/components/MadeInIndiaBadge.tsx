import React from 'react';

interface MadeInIndiaBadgeProps {
  className?: string;
}

export const MadeInIndiaBadge: React.FC<MadeInIndiaBadgeProps> = ({
  className = '',
}) => (
  <div
    className={`inline-flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300 ${className}`}
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 16"
      className="w-5 h-3.5 rounded-[2px] shrink-0 border border-slate-300 dark:border-white/15"
      role="img"
      aria-label="Indian Flag"
    >
      <rect width="24" height="5.33" y="0" fill="#FF9933" />
      <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
      <rect width="24" height="5.33" y="10.67" fill="#138808" />
      <circle cx="12" cy="8" r="1.9" fill="none" stroke="#000080" strokeWidth="0.7" />
      <circle cx="12" cy="8" r="0.45" fill="#000080" />
    </svg>
    <span className="font-medium tracking-tight">
      Made in India <span aria-hidden="true" className="text-slate-400 dark:text-slate-500 mx-0.5">•</span> Proudly Built for Indian Android Users
    </span>
  </div>
);
