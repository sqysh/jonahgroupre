'use client'

import { useEffect } from 'react'
import usePageLoaded from '@/lib/hooks/usePageLoaded'
import { useAppStore } from '@/stores/appStore'
import Snowfall from './Snowfall'

// Winter snow over the public pages. Sqysh's "Snow & motion" menu sets how hard it
// falls and can stop all motion on the site (snow, hero video, CSS animations).
export default function SnowEffects() {
  const { snowLevel, motionOff, motionHydrated, hydrateMotion } = useAppStore()
  // Snow waits for the page to load so it doesn't compete with the LCP image
  const pageLoaded = usePageLoaded()

  useEffect(() => {
    hydrateMotion()
  }, [hydrateMotion])

  if (!motionHydrated || !pageLoaded || motionOff) return null

  return <Snowfall level={snowLevel} />
}
