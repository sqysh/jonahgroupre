import { create } from 'zustand'

/**
 * Flips the `dark` class, suppressing transitions across the swap so colors
 * snap instead of smearing. Pairs with `[data-theme-switching]` in globals.css.
 */
const applyDocumentTheme = (isDark: boolean) => {
  if (typeof document === 'undefined') return

  const root = document.documentElement
  root.setAttribute('data-theme-switching', '')
  root.classList.toggle('dark', isDark)

  requestAnimationFrame(() => {
    requestAnimationFrame(() => root.removeAttribute('data-theme-switching'))
  })
}

export type SnowLevel = 'flurries' | 'snow' | 'storm'

const SNOW_KEY = 'jgre-snow'
// Also read before first paint by the inline script in app/layout.tsx
const MOTION_KEY = 'jgre-motion'

const save = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {}
}

const load = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** `data-motion="off"` on <html> switches off every CSS animation and transition (globals.css). */
const applyDocumentMotion = (motionOff: boolean) => {
  if (typeof document === 'undefined') return
  if (motionOff) document.documentElement.dataset.motion = 'off'
  else delete document.documentElement.dataset.motion
}

interface AppState {
  // Navigation
  navigationDrawer: boolean
  openNavigationDrawer: () => void
  closeNavigationDrawer: () => void

  // Theme
  isDark: boolean
  /** False until the client has read the media query — guard theme-dependent UI on this. */
  hydrated: boolean
  setIsDark: (isDark: boolean) => void

  // Snow and "stop motion", remembered per visitor
  snowLevel: SnowLevel
  motionOff: boolean
  /** False until the saved preferences have been read — guard motion-dependent UI on this. */
  motionHydrated: boolean
  hydrateMotion: () => void
  setSnowLevel: (snowLevel: SnowLevel) => void
  setMotionOff: (motionOff: boolean) => void
}

export const useAppStore = create<AppState>((set) => ({
  // Navigation
  navigationDrawer: false,
  openNavigationDrawer: () => set({ navigationDrawer: true }),
  closeNavigationDrawer: () => set({ navigationDrawer: false }),

  // Theme
  isDark: false,
  hydrated: false,
  setIsDark: (isDark) => {
    applyDocumentTheme(isDark)
    set({ isDark, hydrated: true })
  },

  // Snow and "stop motion"
  snowLevel: 'snow',
  motionOff: false,
  motionHydrated: false,
  hydrateMotion: () => {
    const savedLevel = load(SNOW_KEY)
    const savedMotion = load(MOTION_KEY)
    // Visitors whose OS asks for reduced motion start with it off until they turn it on
    const motionOff = savedMotion
      ? savedMotion === 'off'
      : window.matchMedia('(prefers-reduced-motion: reduce)').matches
    applyDocumentMotion(motionOff)
    set({
      snowLevel:
        savedLevel === 'flurries' || savedLevel === 'storm' || savedLevel === 'snow'
          ? savedLevel
          : 'snow',
      motionOff,
      motionHydrated: true
    })
  },
  setSnowLevel: (snowLevel) => {
    save(SNOW_KEY, snowLevel)
    set({ snowLevel })
  },
  setMotionOff: (motionOff) => {
    save(MOTION_KEY, motionOff ? 'off' : 'on')
    applyDocumentMotion(motionOff)
    set({ motionOff })
  }
}))

/** Drop-in replacement for the Redux `isDark` selector. */
export const useIsDark = (): boolean => useAppStore((s) => s.isDark)
