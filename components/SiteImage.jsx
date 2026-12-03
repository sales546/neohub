import Image from "next/image";

/**
 * next/image wrapper for local /assets and configured remote hosts.
 * Decorative images must pass alt="" (and get aria-hidden).
 */
export default function SiteImage({
  src,
  alt,
  width,
  height,
  fill = false,
  priority = false,
  preload = false,
  fetchPriority = undefined,
  loading = undefined,
  decoding = undefined,
  sizes = undefined,
  className = undefined,
  style = undefined,
  quality = undefined,
  unoptimized = false,
}) {
  const decorative = alt === "";
  // Next.js 16 recommends loading="eager" / fetchPriority="high" when multiple
  // candidates exist, reserving preload={true} for a single unambiguous LCP image.
  const shouldPreload = Boolean(preload || priority);
  const common = {
    src,
    alt,
    className,
    style,
    quality,
    unoptimized: unoptimized || undefined,
    preload: shouldPreload || undefined,
    fetchPriority: fetchPriority ?? (shouldPreload ? "high" : undefined),
    loading: shouldPreload ? undefined : loading,
    decoding,
    sizes,
    "aria-hidden": decorative ? true : undefined,
  };

  if (fill) {
    return <Image {...common} fill />;
  }

  return <Image {...common} width={width} height={height} />;
}
