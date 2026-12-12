import { useEffect, useRef, useState } from 'react'

// Hides the header while scrolling down and brings it back the moment the
// visitor scrolls up. Always shown within `offset` px of the top.
const useHideOnScroll = (offset = 80) => {
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const lastY = useRef(0)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      // iOS rubber-banding can report negative offsets at the top
      const y = Math.max(window.scrollY, 0)
      const delta = y - lastY.current
      lastY.current = y

      setScrolled(y > 8)
      if (y <= offset) setHidden(false)
      else if (delta > 4) setHidden(true)
      else if (delta < -2) setHidden(false)
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    lastY.current = Math.max(window.scrollY, 0)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [offset])

  return { hidden, scrolled, reveal: () => setHidden(false) }
}

export default useHideOnScroll
