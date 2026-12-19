// Usage: node scripts/generate-frost.mjs [public/images/winter]
// Draws the frost that creeps in from the corners of the dark panels in winter: fern-like
// ice crystals growing off the two edges that meet at the top-left corner, branching at
// ice's 60° angles and fading as they reach into the panel. <Frost /> mirrors it into the
// other corners. Seeded, so the output is the same every run.
import { mkdirSync, writeFileSync } from 'node:fs'

const outDir = process.argv[2] ?? 'public/images/winter'
const S = 220

const mulberry32 = (a) => () => {
  a |= 0
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const rand = mulberry32(31)
const f = (n) => +n.toFixed(1)
const rad = (d) => (d * Math.PI) / 180
const strokes = []

// Fainter the further it reaches from the corner
const fade = (x, y) => Math.max(0, 1 - Math.hypot(x, y) / (S * 1.05))

// One crystal arm: a slightly jagged line, with side arms at ±60° that branch again
const arm = (x, y, angle, len, depth, width) => {
  if (len < 4 || width < 0.25) return
  const steps = 3
  let px = x
  let py = y
  let d = `M${f(x)},${f(y)}`
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const jitter = i < steps ? (rand() - 0.5) * len * 0.06 : 0
    px = x + Math.cos(rad(angle)) * len * t - Math.sin(rad(angle)) * jitter
    py = y + Math.sin(rad(angle)) * len * t + Math.cos(rad(angle)) * jitter
    d += `L${f(px)},${f(py)}`
  }
  const o = fade((x + px) / 2, (y + py) / 2) * (0.55 + rand() * 0.4)
  if (o > 0.04) strokes.push(`<path d='${d}' stroke-width='${f(width)}' stroke-opacity='${o.toFixed(2)}'/>`)
  if (depth >= 3) return
  // Many short side arms close together: feathery, like frost on a window
  for (const t of [0.14, 0.27, 0.4, 0.53, 0.66, 0.78, 0.9]) {
    if (rand() < 0.15) continue
    const bx = x + Math.cos(rad(angle)) * len * t
    const by = y + Math.sin(rad(angle)) * len * t
    const sub = len * (0.16 + rand() * 0.16) * (1 - t * 0.6)
    for (const side of [-1, 1]) {
      if (rand() < 0.2) continue
      arm(bx, by, angle + side * (58 + rand() * 6), sub, depth + 1, width * 0.6)
    }
  }
}

// Crystals seeded along both edges, thickest near the corner, growing into the panel
for (let i = 0; i < 26; i++) {
  const along = Math.pow(rand(), 1.4) * S * 0.8
  const len = (1 - along / S) * (30 + rand() * 55)
  if (rand() < 0.5) arm(along, 0, 55 + rand() * 70, len, 0, 1.1)
  else arm(0, along, -25 + rand() * 70, len, 0, 1.1)
}
// A few from the corner itself
for (let i = 0; i < 3; i++) arm(0, 0, 25 + rand() * 40, 50 + rand() * 45, 0, 1.3)
// Glints
const glints = Array.from({ length: 26 }, () => {
  const x = Math.pow(rand(), 1.5) * S * 0.8
  const y = Math.pow(rand(), 1.5) * S * 0.8
  return `<circle cx='${f(x)}' cy='${f(y)}' r='${f(0.5 + rand() * 0.9)}' fill='#fff' opacity='${(fade(x, y) * 0.9).toFixed(2)}'/>`
}).join('')

const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${S}' height='${S}' viewBox='0 0 ${S} ${S}'><g fill='none' stroke='#e9f6fd' stroke-linecap='round'>${strokes.join('')}</g>${glints}</svg>`
mkdirSync(outDir, { recursive: true })
writeFileSync(`${outDir}/frost-corner.svg`, svg)
console.log(`wrote ${outDir}/frost-corner.svg (${svg.length} bytes, ${strokes.length} strokes)`)
