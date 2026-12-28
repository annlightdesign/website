"use client";

import { useEffect, useState } from 'react';
import { optimizeCloudinaryUrl } from '@/lib/images';

interface ProgressiveLightboxImageProps {
  src: string;
  alt: string;
  className?: string;
  draggable?: boolean;
  onContextMenu?: React.MouseEventHandler<HTMLImageElement>;
  onClick?: React.MouseEventHandler<HTMLImageElement>;
  onPointerDown?: React.PointerEventHandler<HTMLImageElement>;
}

export default function ProgressiveLightboxImage({
  src,
  alt,
  className = '',
  draggable,
  onContextMenu,
  onClick,
  onPointerDown,
}: ProgressiveLightboxImageProps) {
  const hdSrc = optimizeCloudinaryUrl(src, 1920);
  const uhdSrc = optimizeCloudinaryUrl(src, 3840);

  const [uhdReadySrc, setUhdReadySrc] = useState<string | null>(null);

  useEffect(() => {
    setUhdReadySrc(null);

    if (!uhdSrc || uhdSrc === hdSrc) return;

    let cancelled = false;
    let img: HTMLImageElement | null = null;

    // Wait 200ms before fetching 4K so rapid Next/Prev clicks don't waste bandwidth
    const timer = window.setTimeout(() => {
      img = new window.Image();
      img.src = uhdSrc;

      const reveal = () => {
        if (!cancelled) {
          setUhdReadySrc(uhdSrc);
        }
      };

      // Decode the 4K bitmap completely in memory before rendering it (prevents black flash)
      if (typeof img.decode === 'function') {
        img.decode().then(reveal).catch(() => {
          if (img && img.complete && img.naturalWidth > 0) reveal();
        });
      } else {
        img.onload = reveal;
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (img) {
        img.onload = null;
      }
    };
  }, [hdSrc, uhdSrc]);

  const showUhd = uhdReadySrc === uhdSrc;

  return (
    <div className="relative w-full h-full flex items-center justify-center pointer-events-none">
      {/* Base 1920px Full HD image stays visible underneath — never cleared */}
      <img
        src={hdSrc}
        alt={alt}
        draggable={draggable}
        onContextMenu={onContextMenu}
        onClick={onClick}
        onPointerDown={onPointerDown}
        decoding="sync"
        className={className}
      />
      {/* Decoded 4K layer sits directly on top with zero flash */}
      {showUhd && (
        <img
          src={uhdSrc}
          alt={alt}
          draggable={draggable}
          onContextMenu={onContextMenu}
          onClick={onClick}
          onPointerDown={onPointerDown}
          decoding="sync"
          className={`absolute ${className}`}
        />
      )}
    </div>
  );
}
