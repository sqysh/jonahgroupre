// Usage: node scripts/generate-icicles.mjs public/images/winter > /tmp/icicles.css
// Writes the SVG artwork into the given folder and prints the WINTER ICICLES CSS block,
// which goes in app/globals.css. Change a seed or a tile's options to get new icicles.
//
// Generates the WINTER ICICLES CSS block: a lumpy snow cap with a soft shadow under it,
// and three wide icicle tiles of co-prime widths. Every icicle has its own irregular
// outline (taper, bulges, bend, thickness); they come in clusters, some fused at the
// root, with bare gaps and stray drips. Seeded, so the output is the same every run.
const f = (n) => +n.toFixed(1)

const mulberry32 = (a) => () => {
  a |= 0
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const defs = `<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.97'/><stop offset='.45' stop-color='#dcf0fa' stop-opacity='.88'/><stop offset='1' stop-color='#a6dbf1' stop-opacity='.72'/></linearGradient></defs>`

// Smooth path through points: quadratic curves between midpoints
const smooth = (pts) => {
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]
    const [nx, ny] = pts[i + 1]
    d += ` Q${f(x)},${f(y)} ${f((x + nx) / 2)},${f((y + ny) / 2)}`
  }
  const [lx, ly] = pts[pts.length - 1]
  return d + ` L${f(lx)},${f(ly)}`
}

const icicle = (rand, x, w, len, drip) => {
  const steps = Math.max(4, Math.round(len / 3.5))
  const lean = (rand() - 0.5) * len * 0.14
  const taper = 0.7 + rand() * 0.7
  const bulge = rand() * 0.22
  const bk = 5 + rand() * 9
  const bp = rand() * 6.28
  const left = []
  const right = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const y = 1 + t * (len - 1)
    const cx = x + w / 2 + lean * t * t
    const hw = (w / 2) * Math.pow(1 - t, taper) * (1 + bulge * Math.sin(t * bk + bp)) + (i === steps ? 0 : 0.15)
    left.push([cx - hw * (1 + (rand() - 0.5) * 0.12), y])
    right.push([cx + hw * (1 + (rand() - 0.5) * 0.12), y])
  }
  const tip = [x + w / 2 + lean, len + 0.4]
  const outline = smooth([...left, tip, ...right.reverse()]) + ' Z'
  let out = `<path d='${outline}' fill='url(#g)' stroke='#5a96b9' stroke-opacity='.4' stroke-width='.5'/>`
  // A wet highlight down one side, fading before the tip
  const hl = left.slice(1, Math.ceil(steps * 0.7)).map(([lx, ly], i) => [lx + (w / 2) * 0.45 * Math.pow(1 - i / steps, taper), ly])
  if (hl.length > 1 && w > 2.5) {
    out += `<path d='${smooth(hl)}' fill='none' stroke='#fff' stroke-opacity='.8' stroke-width='${f(Math.min(1.1, w * 0.16))}' stroke-linecap='round'/>`
  }
  if (drip) {
    const rx = Math.max(0.8, w * 0.14)
    out += `<ellipse cx='${f(tip[0])}' cy='${f(len + rx * 1.1)}' rx='${f(rx)}' ry='${f(rx * 1.3)}' fill='#d3eefa' stroke='#5a96b9' stroke-opacity='.35' stroke-width='.4'/>`
  }
  return out
}

// Clusters of icicles (one or two long, the rest shorter, some fused at the root),
// bare gaps between them and the odd stray drip. Nothing crosses the tile's edges
const tile = (width, height, seed, { gapChance, minW, maxW, stray }) => {
  const rand = mulberry32(seed)
  const parts = []
  let x = 2 + rand() * 8
  while (x < width - maxW - 2) {
    if (rand() < gapChance) {
      x += 10 + rand() * 36
      if (stray && rand() < 0.6 && x < width - 6) parts.push(icicle(rand, x, 1.4 + rand(), 2.5 + rand() * 5, rand() < 0.4))
      x += 4 + rand() * 10
      continue
    }
    const count = 2 + Math.floor(rand() * 5)
    const longest = (0.4 + rand() * 0.6) * (height - 3)
    for (let k = 0; k < count && x < width - maxW - 2; k++) {
      const w = minW + rand() * (maxW - minW)
      const len = Math.max(3, longest * (0.2 + 0.8 * Math.pow(rand(), 1.4)))
      parts.push(icicle(rand, x, w, Math.min(len, height - 3), rand() < 0.22))
      // Under 1 width apart they fuse at the root
      x += w * (0.5 + rand() * 0.8)
    }
    x += 3 + rand() * 12
  }
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>${defs}${parts.join('')}</svg>`
}

// Lumpy snow cap that tiles seamlessly (its bumps are whole sine periods of the tile),
// shading toward icy blue underneath, with a faint shadow cast on the surface below
const cap = (width, seed) => {
  const rand = mulberry32(seed)
  const waves = Array.from({ length: 5 }, (_, i) => ({ k: [1, 2, 3, 5, 8][i], a: [2.2, 1.4, 1.0, 0.7, 0.45][i] * (0.7 + rand() * 0.6), p: rand() * 6.28 }))
  const yAt = (x) => 5.5 - waves.reduce((s, w) => s + w.a * Math.sin((2 * Math.PI * w.k * x) / width + w.p), 0)
  const top = []
  for (let x = 0; x <= width; x += 3) top.push([x, Math.max(0.5, Math.min(10, yAt(x)))])
  top[top.length - 1] = [width, top[0][1]]
  const contour = smooth(top)
  const shadowLine = []
  for (let x = 0; x <= width; x += 6) shadowLine.push([x, 14.2 + 1.0 * Math.sin((2 * Math.PI * 3 * x) / width + 1) + 0.5 * Math.sin((2 * Math.PI * 7 * x) / width)])
  shadowLine[shadowLine.length - 1] = [width, shadowLine[0][1]]
  const shadow = smooth(shadowLine.slice().reverse())
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='16' viewBox='0 0 ${width} 16'><defs><linearGradient id='c' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff'/><stop offset='.75' stop-color='#f1f8fc'/><stop offset='1' stop-color='#ddeef7'/></linearGradient></defs><path d='M0,12.4 L${width},12.4 ${shadow.replace(/^M/, 'L')} Z' fill='#3c6e96' fill-opacity='.16'/><path d='${contour} L${width},12.5 L0,12.5 Z' fill='url(#c)'/><path d='${contour}' fill='none' stroke='#78aac8' stroke-opacity='.5' stroke-width='.6'/></svg>`
}

import { writeFileSync, mkdirSync } from 'node:fs'
const outDir = process.argv[2] ?? 'public/images/winter'
mkdirSync(outDir, { recursive: true })
const CAP = cap(263, 7)
const A = tile(389, 40, 11, { gapChance: 0.3, minW: 2.5, maxW: 8, stray: true })
const B = tile(293, 28, 23, { gapChance: 0.45, minW: 2, maxW: 6, stray: true })
const C = tile(211, 13, 37, { gapChance: 0.55, minW: 1.4, maxW: 3, stray: false })

for (const [name, svg] of Object.entries({ 'snow-cap': CAP, 'icicles-a': A, 'icicles-b': B, 'icicles-c': C })) writeFileSync(`${outDir}/${name}.svg`, svg)
const url = (name) => `url("/images/winter/${name}.svg")`
process.stdout.write(`/* ─── WINTER ICICLES ───────────────────────────────────────────────────────── */
/* <Icicles seed="…" /> (components/snow/Icicles.tsx): a lumpy snow cap along the
   parent's top edge with icicles hanging over it. Each icicle has its own irregular
   outline, and they hang in clusters, some fused at the root, with bare gaps and
   stray drips. The artwork is in public/images/winter (generated by a seeded script,
   so it's cached once instead of inlined into every page). Three wide icicle tiles of co-prime widths overlap so an edge never
   repeats, and each seed shifts the layers and scales the icicles so no two surfaces
   match. Static, so "Stop motion" leaves it alone. Delete this block in spring and every <Icicles /> renders nothing. */
.icicles {
  /* --ice-u sizes the whole thing; --ice-k also folds in the per-surface length */
  --ice-u: 1;
  --ice-k: calc(var(--ice-u) * var(--ice-s, 1));
  position: absolute;
  top: calc(-7px * var(--ice-u));
  left: -3px;
  right: -3px;
  height: calc(11px * var(--ice-u) + 42px * var(--ice-k));
  z-index: 20;
  pointer-events: none;
  background-image:
    ${url('snow-cap')},
    ${url('icicles-a')},
    ${url('icicles-b')},
    ${url('icicles-c')};
  background-repeat: repeat-x;
  background-size:
    calc(263px * var(--ice-u)) calc(16px * var(--ice-u)),
    calc(389px * var(--ice-k)) calc(40px * var(--ice-k)),
    calc(293px * var(--ice-k)) calc(28px * var(--ice-k)),
    calc(211px * var(--ice-k)) calc(13px * var(--ice-k));
  background-position:
    var(--ice-cap, 0px) 0,
    var(--ice-a, 0px) calc(11px * var(--ice-u)),
    var(--ice-b, 0px) calc(11px * var(--ice-u)),
    var(--ice-c, 0px) calc(11px * var(--ice-u));
}
/* Buttons get a lighter dusting, short enough to stay clear of the label */
.icicles-sm {
  --ice-u: 0.5;
  --ice-k: 0.34;
  left: -2px;
  right: -2px;
}
`)
