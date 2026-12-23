import { useState } from 'react';
import { Footprints } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  mirror?: boolean;
  title?: string;
}

export function ProductImage({ src, alt, className = '', mirror = false, title }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-[#E4E3DE] text-[#5A5A55] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Footprints className="mb-2 h-8 w-8 opacity-40" aria-hidden="true" />
        <span className="text-xs font-medium">{title || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} ${mirror ? '-scale-x-100' : ''}`}
      loading="lazy"
    />
  );
}
