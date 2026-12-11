import { useState } from 'react';
import { Layers } from 'lucide-react';
import { resolveMediaUrl } from '../lib/api';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveMediaUrl(src);

  if (!resolvedSrc || failed) {
    return (
      <div
        className="w-full h-full min-h-[180px] bg-gradient-to-br from-[#F3F5F8] via-white to-[#E6ECF8] flex flex-col items-center justify-center p-6 text-center border border-[#101828]/8"
        role="img"
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-lg bg-[#3563E9]/10 text-[#3563E9] flex items-center justify-center mb-3">
          <Layers className="w-5 h-5" />
        </div>
        <span className="text-sm font-medium text-[#101828]/80 max-w-[22ch] truncate">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
