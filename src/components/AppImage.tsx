import React, {useState} from 'react';
import {Package} from 'lucide-react';

interface AppImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const AppImage: React.FC<AppImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    const initial = (fallbackLabel || alt || 'A').trim().charAt(0).toUpperCase();
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#18243D] to-[#0E1526] text-emerald-400 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-6 h-6 opacity-80" aria-hidden="true" />
        <span className="mt-1 text-xs font-display font-bold tracking-tight text-slate-300">
          {initial}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
