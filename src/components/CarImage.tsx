import { useState } from 'react';
import { Car } from 'lucide-react';

interface CarImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function CarImage({ src, alt, className = '' }: CarImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFEEEA] dark:bg-[#22262D] text-[#52565E] dark:text-[#B1B6C0] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Car className="w-8 h-8 mb-2 stroke-[1.5]" />
        <span className="text-xs font-medium text-center px-4 line-clamp-1">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
