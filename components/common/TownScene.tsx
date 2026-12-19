'use client'

import Image from 'next/image'
import { useAppStore } from '@/stores/appStore'

// A town's winter night scene, drawn by scripts/generate-town-scenes.mjs. The animated one
// (twinkling stars and one small thing moving per town) shows only once the visitor's motion
// setting has loaded and motion is on; until then, and whenever motion is off, the still one does.
export default function TownScene({
  slug,
  alt,
  className,
  priority = false
}: {
  slug: string
  alt: string
  className: string
  priority?: boolean
}) {
  const animate = useAppStore((s) => s.motionHydrated && !s.motionOff)

  return (
    <Image
      src={`/images/towns/${slug}${animate ? '-animated' : ''}.svg`}
      alt={alt}
      width={800}
      height={500}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
    />
  )
}
