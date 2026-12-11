import React from "react";
import Picture from "./Picture";

const Logo = ({
  width,
  src,
  sizes,
  priority = true,
}: {
  width: string;
  src?: string;
  sizes: string;
  priority?: boolean;
}) => {
  return (
    <Picture
      src={`${src ? src : "/images/logo.jpg"}`}
      alt="21 North East"
      className={`${width}`}
      sizes={sizes}
      priority={priority}
      fetchPriority="auto"
    />
  );
};

export default Logo;
