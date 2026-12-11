import { useSyncExternalStore } from 'react'

const subscribe = (callback: () => void) => {
  window.addEventListener('load', callback)
  return () => window.removeEventListener('load', callback)
}

// True once the window load event has fired. Used to hold back below-the-fold
// media so it doesn't compete with the LCP image for bandwidth.
const usePageLoaded = () =>
  useSyncExternalStore(
    subscribe,
    () => document.readyState === 'complete',
    () => false
  )

export default usePageLoaded
