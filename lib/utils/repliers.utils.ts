export function getListingImageUrl(path: string): string {
  if (!path) return ''
  if (path.startsWith('http')) return path // already absolute
  return `https://cdn.repliers.io/${path}`
}

// Repliers' CDN resizes on its own (small 400w, medium 800w, large 1200w = source)
// and serves webp, so these images bypass Vercel's optimizer entirely.
export function repliersImageLoader({ src, width }: { src: string; width: number }): string {
  const size = width <= 400 ? 'small' : width <= 800 ? 'medium' : 'large'
  return `${src}?class=${size}`
}
