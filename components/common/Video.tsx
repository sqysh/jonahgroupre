'use client'

import { useEffect } from 'react'
import usePageLoaded from '@/lib/hooks/usePageLoaded'
import { useAppStore } from '@/stores/appStore'

type Props = {
  videoRef: any
  src: string
  poster?: string
}

export default function Video({ videoRef, src, poster }: Props) {
  // Hold the video back until the page has loaded so it doesn't compete with the LCP image
  const pageLoaded = usePageLoaded()
  const motionOff = useAppStore((s) => s.motionOff)

  // Follow the "Stop all motion" switch in Sqysh's snow menu
  useEffect(() => {
    const video: HTMLVideoElement | null = videoRef.current
    if (!video) return
    if (motionOff) video.pause()
    else if (video.currentSrc) video.play().catch(() => {})
  }, [motionOff, videoRef])

  return (
    <video
      ref={videoRef}
      className="absolute inset-0 w-full h-full object-cover z-0"
      src={pageLoaded ? src : undefined}
      autoPlay={!motionOff}
      muted
      loop
      playsInline
      preload="auto"
      poster={poster}
    />
  )
}
