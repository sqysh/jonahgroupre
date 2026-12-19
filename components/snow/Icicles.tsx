import type { CSSProperties } from 'react'

// FNV-1a: the same seed always gives the same icicles, on the server and in the browser
function hash(seed: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

// Winter decoration: a drifted snow cap along the parent's top edge with icicles
// hanging over it. The parent must be positioned (relative). Drawn entirely by the
// .icicles styles in globals.css, so it costs no JavaScript. Each seed slides the
// icicle layers to a different spot and grows or shrinks them, so every surface
// gets its own edge; pass something unique to the element, like a listing's MLS number.
// Falling snow also drifts up on top of every element wearing these: Snowfall.tsx
// draws it into the .snow-drift canvas, which scrolls with the element.
// ground: just the snow cap, no icicles, for a surface that's the ground (the footer, below the street)
export default function Icicles({ seed, small = false, ground = false }: { seed: string; small?: boolean; ground?: boolean }) {
  const h = hash(seed)
  const style = {
    // Shifts within each tile's width (see .icicles in globals.css)
    '--ice-cap': `${-(h % 263)}px`,
    '--ice-a': `${-((h >>> 5) % 389)}px`,
    '--ice-b': `${-((h >>> 11) % 293)}px`,
    '--ice-c': `${-((h >>> 17) % 211)}px`,
    // 0.75 to 1.3: some surfaces drip long, some barely frost over
    '--ice-s': (0.75 + ((h >>> 23) % 56) / 100).toFixed(2)
  } as CSSProperties

  return (
    <>
      <span aria-hidden="true" className={`icicles${small ? ' icicles-sm' : ''}${ground ? ' icicles-ground' : ''}`} style={style} />
      {/* Snowfall sizes this canvas itself, sometimes before React has hydrated this part
          of the page (listing grids stream in later), so React mustn't check its attributes */}
      <canvas aria-hidden="true" className="snow-drift" suppressHydrationWarning />
    </>
  )
}
