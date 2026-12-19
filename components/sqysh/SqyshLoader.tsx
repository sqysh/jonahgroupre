'use client'

import dynamic from 'next/dynamic'
import usePageLoaded from '@/lib/hooks/usePageLoaded'

const SqyshWidget = dynamic(() => import('./SqyshWidget'), { ssr: false })

// Sqysh and the animation library he brings are fetched only after the page has
// loaded, so they never compete with the LCP image
export default function SqyshLoader() {
  const pageLoaded = usePageLoaded()
  return pageLoaded ? <SqyshWidget /> : null
}
