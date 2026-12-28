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

  const [displaySrc, setDisplaySrc] = useState(hdSrc);

  useEffect(() => {
    setDisplaySrc(hdSrc);

    if (!uhdSrc || uhdSrc === hdSrc) return;

    let cancelled = false;
    let img: HTMLImageElement | null = null;

    // Wait 200ms before requesting 4K so rapid Next/Prev clicks don't waste bandwidth
    const timer = window.setTimeout(() => {
      img = new window.Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!cancelled) {
          setDisplaySrc(uhdSrc);
        }
      };
      img.src = uhdSrc;
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (img) {
        img.onload = null;
      }
    };
  }, [hdSrc, uhdSrc]);

  return (
    <img
      src={displaySrc}
      alt={alt}
      draggable={draggable}
      onContextMenu={onContextMenu}
      onClick={onClick}
      onPointerDown={onPointerDown}
      decoding="async"
      className={className}
    />
  );
}
