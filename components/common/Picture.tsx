"use client";

import Image from "next/image";
import React, { FC, MouseEventHandler, RefObject } from "react";
import { repliersImageLoader } from "@/lib/utils/repliers.utils";

interface PitureProps {
  src: string;
  alt: string;
  className: string;
  priority: boolean;
  sizes?: string;
  fetchPriority?: "high" | "low" | "auto";
  imgRef?: RefObject<HTMLImageElement>;
  onClick?: MouseEventHandler<HTMLImageElement>;
  // Serve the file as-is: for small images where resizing saves almost nothing
  unoptimized?: boolean;
}

const Picture: FC<PitureProps> = ({
  src,
  alt,
  className,
  priority = false,
  sizes = "100vw",
  fetchPriority,
  imgRef,
  onClick,
  unoptimized = false,
}) => {
  return (
    <Image
      onClick={onClick}
      ref={imgRef}
      src={src}
      alt={alt}
      width="0"
      height="0"
      sizes={sizes}
      className={className}
      // `priority` is deprecated in Next 16; eager + high fetch priority is the replacement
      loading={priority ? "eager" : "lazy"}
      fetchPriority={fetchPriority ?? (priority ? "high" : "auto")}
      loader={src.startsWith("https://cdn.repliers.io/") ? repliersImageLoader : undefined}
      unoptimized={unoptimized}
    />
  );
};

export default Picture;
