import type { CSSProperties, ImgHTMLAttributes } from "react";
import { MEDIA_WIDTHS, imageRouteUrl, isResizable } from "./shared";

type MediaImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "width" | "height"> & {
  src: string;
  alt: string;
  /** Fills the nearest positioned ancestor, like next/image `fill`. */
  fill?: boolean;
  width?: number;
  height?: number;
  /** Loads eagerly with high fetch priority, for the largest image above the fold. */
  priority?: boolean;
};

const FILL_STYLE: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
};

/**
 * An <img> whose srcset is served by the app's /img route (Cloudflare Images on
 * Workers). Sources the route can't resize render as given.
 */
export function MediaImage({ src, fill, width, height, priority, sizes, style, loading, ...rest }: MediaImageProps) {
  const resizable = isResizable(src);
  return (
    <img
      {...rest}
      src={resizable ? imageRouteUrl(src, 1080) : src}
      srcSet={resizable ? MEDIA_WIDTHS.map((w) => `${imageRouteUrl(src, w)} ${w}w`).join(", ") : undefined}
      sizes={resizable ? (sizes ?? (fill ? "100vw" : width ? `${width}px` : "100vw")) : undefined}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={priority ? "eager" : (loading ?? "lazy")}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      style={fill ? { ...FILL_STYLE, ...style } : style}
    />
  );
}

export { MEDIA_WIDTHS, isResizable } from "./shared";
