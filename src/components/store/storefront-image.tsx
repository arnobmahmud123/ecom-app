"use client";

import { useEffect, useState } from "react";
import Image, { type ImageProps } from "next/image";

import { medicineImageFallback, resolveStorefrontMedicineImage } from "@/lib/images/medicine-image";

type StorefrontImageProps = Omit<ImageProps, "src"> & {
  src?: string | null;
  fallbackName: string;
};

export function StorefrontImage({ src, fallbackName, alt, onError, ...props }: StorefrontImageProps) {
  const resolvedSrc = resolveStorefrontMedicineImage(src, fallbackName);
  const [imageSrc, setImageSrc] = useState(resolvedSrc);

  useEffect(() => {
    setImageSrc(resolvedSrc);
  }, [resolvedSrc]);

  return (
    <Image
      {...props}
      src={imageSrc}
      alt={alt}
      onError={(event) => {
        const fallbackSrc = medicineImageFallback(fallbackName);
        if (imageSrc !== fallbackSrc) {
          setImageSrc(fallbackSrc);
        }
        onError?.(event);
      }}
    />
  );
}
