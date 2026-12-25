import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  fallbackLabel?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  aspectClassName = 'aspect-video',
  fallbackLabel,
}: ImageWithFallbackProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#10253F] text-white/80 ${aspectClassName} ${className}`}
      >
        <BookOpen className="w-8 h-8 mb-2 text-[#18A6A6]" aria-hidden="true" />
        <span className="text-xs font-medium px-4 text-center">{fallbackLabel ?? alt}</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#E2E8F0] ${aspectClassName}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    </div>
  );
}
