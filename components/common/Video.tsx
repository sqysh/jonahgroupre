'use client'

import usePageLoaded from '@/lib/hooks/usePageLoaded'

type Props = {
  videoRef: any
  src: string
  poster?: string
}

export default function Video({ videoRef, src, poster }: Props) {
  // Hold the video back until the page has loaded so it doesn't compete with the LCP image
  const pageLoaded = usePageLoaded()

  return (
    <video
      ref={videoRef}
      className="absolute inset-0 w-full h-full object-cover z-0"
      src={pageLoaded ? src : undefined}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      poster={poster}
    />
  )
}
