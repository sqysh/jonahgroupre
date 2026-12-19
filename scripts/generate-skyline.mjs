// Usage: node scripts/generate-skyline.mjs [public/images/winter]
// Draws the snowy North Shore street at night that sits above the footer in winter:
// a deep blue sky with stars and a moon, snow-dusted hills, a row of capes, colonials,
// saltboxes, triple-deckers and a church with snowy roofs and warm lit windows, a
// lighthouse on the point and snowy pines. Seeded, so the output is the same every run.
import { mkdirSync, writeFileSync } from 'node:fs'

const outDir = process.argv[2] ?? 'public/images/winter'
const W = 1440
const H = 160
const GROUND = 152

const mulberry32 = (a) => () => {
  a |= 0
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const rand = mulberry32(2026)
const f = (n) => +n.toFixed(1)
const pick = (list) => list[Math.floor(rand() * list.length)]

const WALLS = ['#0a2131', '#0b2537', '#0c283b', '#09202f']
const SNOW = '#eef6fb'
const LIT = '#ffd27a'
const DARK = '#071824'

const parts = { stars: [], hills: [], glows: [], back: [], front: [] }

// Stars, denser toward the top
for (let i = 0; i < 90; i++) {
  const y = Math.pow(rand(), 1.6) * 95
  parts.stars.push(`<circle cx='${f(rand() * W)}' cy='${f(y)}' r='${f(0.4 + rand() * 0.9)}' fill='#fff' opacity='${f(0.35 + rand() * 0.6)}'/>`)
}

// Two layers of rolling hills with a dusting of snow along their tops
const hill = (base, amp, color, seed) => {
  const r = mulberry32(seed)
  const phases = [r() * 6.28, r() * 6.28, r() * 6.28]
  const pts = []
  for (let x = 0; x <= W; x += 20) {
    const y = base - amp * (0.5 * Math.sin(x / 210 + phases[0]) + 0.3 * Math.sin(x / 97 + phases[1]) + 0.2 * Math.sin(x / 41 + phases[2]))
    pts.push([x, y])
  }
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${f(y)}`).join('')
  return `<path d='${line}L${W},${H}L0,${H}Z' fill='${color}'/><path d='${line}' fill='none' stroke='${SNOW}' stroke-opacity='.45' stroke-width='2'/>`
}
parts.hills.push(hill(112, 16, '#0f3550', 5), hill(126, 10, '#0c2c43', 9))

// A lit window with a soft warm glow behind it, or a dark one
const windowAt = (x, y, w = 6, h = 8) => {
  if (rand() < 0.62) {
    parts.glows.push(`<circle cx='${f(x + w / 2)}' cy='${f(y + h / 2)}' r='${f(w * 1.9)}' fill='url(#glow)'/>`)
    return `<rect x='${f(x)}' y='${f(y)}' width='${w}' height='${h}' fill='${LIT}'/><path d='M${f(x + w / 2)},${f(y)}v${h}M${f(x)},${f(y + h / 2)}h${w}' stroke='${DARK}' stroke-width='.8'/>`
  }
  return `<rect x='${f(x)}' y='${f(y)}' width='${w}' height='${h}' fill='${DARK}'/>`
}

// Snow lying along a roof line, thicker in the middle of each slope
const roofSnow = (pts) => {
  const top = pts.map(([x, y]) => `${x},${f(y - 1)}`).join(' L')
  return `<path d='M${top}' fill='none' stroke='${SNOW}' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/>`
}

// A shade lighter than the sky, so the chimney (not just its snow) shows
const chimney = (x, roofY) => `<rect x='${f(x)}' y='${f(roofY - 12)}' width='7' height='14' fill='#163c55'/><rect x='${f(x - 1)}' y='${f(roofY - 14)}' width='9' height='3' rx='1.5' fill='${SNOW}'/>`

// A house: its body, roof (gable, saltbox or flat), snow on the roof, a chimney and windows
const house = (x, kind) => {
  const wall = pick(WALLS)
  let out = ''
  if (kind === 'triple') {
    // A Lynn and Salem triple-decker: tall and narrow with a flat roof and porches
    const w = 46 + rand() * 10
    const h = 78 + rand() * 10
    const top = GROUND - h
    out += `<rect x='${f(x)}' y='${f(top)}' width='${f(w)}' height='${f(h)}' fill='${wall}'/>`
    out += `<rect x='${f(x - 3)}' y='${f(top - 3)}' width='${f(w + 6)}' height='4' fill='#0a1d2b'/>`
    out += roofSnow([[x - 3, top - 3], [x + w + 3, top - 3]])
    for (let floor = 0; floor < 3; floor++) {
      const fy = top + 10 + floor * (h / 3.2)
      out += windowAt(x + 7, fy) + windowAt(x + w - 13, fy)
      out += `<rect x='${f(x + w * 0.42)}' y='${f(fy + 12)}' width='${f(w * 0.5)}' height='1.6' fill='${SNOW}' opacity='.7'/>`
    }
    return { out, w }
  }
  const w = 62 + rand() * 30
  const h = 30 + rand() * 16
  const top = GROUND - h
  const peak = 20 + rand() * 12
  out += `<rect x='${f(x)}' y='${f(top)}' width='${f(w)}' height='${f(h)}' fill='${wall}'/>`
  let ridge
  if (kind === 'saltbox') {
    // Long back slope down to the first floor
    ridge = [[x - 3, top + 1], [x + w * 0.38, top - peak], [x + w + 3, top + h * 0.45]]
    out += `<path d='M${f(x - 3)},${f(top + 1)}L${f(x + w * 0.38)},${f(top - peak)}L${f(x + w + 3)},${f(top + h * 0.45)}L${f(x + w)},${f(top + h * 0.45)}L${f(x + w)},${f(top)}Z' fill='#0a1d2b'/>`
  } else {
    ridge = [[x - 4, top + 1], [x + w / 2, top - peak], [x + w + 4, top + 1]]
    out += `<path d='M${f(x - 4)},${f(top + 1)}L${f(x + w / 2)},${f(top - peak)}L${f(x + w + 4)},${f(top + 1)}Z' fill='#0a1d2b'/>`
  }
  out = chimney(x + w * (rand() < 0.5 ? 0.22 : 0.7), top - peak * 0.45) + out
  out += roofSnow(ridge)
  const cols = Math.max(2, Math.round(w / 22))
  for (let c = 0; c < cols; c++) {
    const wx = x + 8 + (c * (w - 22)) / Math.max(1, cols - 1)
    out += windowAt(wx, top + 7)
    if (h > 38 && kind === 'colonial') out += windowAt(wx, top + 22)
  }
  // Front door, now and then with its light on
  out += `<rect x='${f(x + w / 2 - 4)}' y='${f(GROUND - 13)}' width='8' height='13' fill='${rand() < 0.4 ? LIT : DARK}'/>`
  return { out, w }
}

const church = (x) => {
  const w = 44
  const h = 48
  const top = GROUND - h
  let out = `<rect x='${x}' y='${f(top)}' width='${w}' height='${h}' fill='#0b2537'/>`
  out += `<path d='M${x - 3},${f(top + 1)}L${x + w / 2},${f(top - 18)}L${x + w + 3},${f(top + 1)}Z' fill='#0a1d2b'/>`
  out += roofSnow([[x - 3, top + 1], [x + w / 2, top - 18], [x + w + 3, top + 1]])
  // Steeple: tower, belfry and spire
  const sx = x + w / 2 - 7
  out += `<rect x='${sx}' y='${f(top - 46)}' width='14' height='30' fill='#0b2537'/>`
  out += `<path d='M${sx - 1},${f(top - 46)}L${sx + 7},${f(top - 84)}L${sx + 15},${f(top - 46)}Z' fill='#0a1d2b'/>`
  out += roofSnow([[sx - 1, top - 46], [sx + 7, top - 84], [sx + 15, top - 46]])
  out += windowAt(sx + 4, top - 38, 6, 9)
  out += `<path d='M${x + w / 2 - 5},${f(GROUND)}v-16a5,5 0 0 1 10,0v16Z' fill='${LIT}'/>`
  parts.glows.push(`<circle cx='${x + w / 2}' cy='${GROUND - 10}' r='16' fill='url(#glow)'/>`)
  return { out, w }
}

// A pine with snow along each tier
const pine = (x, h) => {
  const tiers = 3
  let out = `<rect x='${f(x - 2)}' y='${f(GROUND - 8)}' width='4' height='8' fill='#071824'/>`
  for (let i = 0; i < tiers; i++) {
    const tw = (h * 0.62 * (tiers - i)) / tiers
    const ty = GROUND - 6 - i * (h / (tiers + 0.6))
    const tip = ty - h / (tiers - 0.4)
    out += `<path d='M${f(x - tw / 2)},${f(ty)}L${f(x)},${f(tip)}L${f(x + tw / 2)},${f(ty)}Z' fill='#082033'/>`
    out += `<path d='M${f(x - tw / 2)},${f(ty)}Q${f(x)},${f(ty - 4)} ${f(x + tw / 2)},${f(ty)}' fill='none' stroke='${SNOW}' stroke-width='2.2' stroke-linecap='round'/>`
  }
  return out
}

// The street, left to right, leaving the point on the right for the lighthouse
let x = -10
const kinds = ['cape', 'colonial', 'triple', 'saltbox', 'cape', 'colonial', 'triple', 'church', 'cape', 'saltbox', 'colonial', 'triple', 'cape', 'colonial', 'saltbox', 'cape', 'triple', 'colonial']
for (const kind of kinds) {
  if (x > 1180) break
  if (rand() < 0.45) {
    parts.front.push(pine(x + 6, 26 + rand() * 22))
    x += 14
  }
  const { out, w } = kind === 'church' ? church(x) : house(x, kind)
  parts.back.push(out)
  x += w + 6 + rand() * 18
}

// Lighthouse on a rocky point, its lamp lit and a faint beam out over the water
const lx = 1330
parts.back.push(
  `<path d='M1236,${GROUND}Q1262,128 1300,124Q1338,118 1372,126Q1410,132 1440,130L1440,${GROUND}Z' fill='#0a1d2b'/>`,
  `<path d='M1236,${GROUND}Q1262,128 1300,124Q1338,118 1372,126Q1410,132 1440,130' fill='none' stroke='${SNOW}' stroke-width='2.4' stroke-opacity='.85'/>`,
  `<path d='M${lx - 9},124L${lx - 6},62L${lx + 6},62L${lx + 9},124Z' fill='#e8eef2'/>`,
  `<path d='M${lx - 8.2},108L${lx + 8.2},108L${lx + 7.6},96L${lx - 7.6},96Z M${lx - 7},84L${lx + 7},84L${lx + 6.6},74L${lx - 6.6},74Z' fill='#0b2f46'/>`,
  `<rect x='${lx - 9}' y='58' width='18' height='4' fill='#0a1d2b'/>`,
  `<rect x='${lx - 5}' y='48' width='10' height='10' fill='${LIT}'/>`,
  `<path d='M${lx - 7},48L${lx},40L${lx + 7},48Z' fill='#0a1d2b'/>`,
  `<path d='M${lx - 7},48L${lx},40L${lx + 7},48' fill='none' stroke='${SNOW}' stroke-width='1.8'/>`
)
parts.glows.push(`<path d='M${lx},53L1100,30L1100,76Z' fill='url(#beam)'/>`, `<circle cx='${lx}' cy='53' r='22' fill='url(#glow)'/>`)
parts.front.push(pine(1250, 30), pine(1268, 22))

const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}' preserveAspectRatio='xMidYMax slice'>
<defs>
<linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#05182a'/><stop offset='1' stop-color='#0d3047'/></linearGradient>
<radialGradient id='glow'><stop offset='0' stop-color='${LIT}' stop-opacity='.5'/><stop offset='1' stop-color='${LIT}' stop-opacity='0'/></radialGradient>
<radialGradient id='moon'><stop offset='0' stop-color='#f6f3e6' stop-opacity='.45'/><stop offset='1' stop-color='#f6f3e6' stop-opacity='0'/></radialGradient>
<linearGradient id='beam' x1='1' y1='0' x2='0' y2='0'><stop offset='0' stop-color='${LIT}' stop-opacity='.35'/><stop offset='1' stop-color='${LIT}' stop-opacity='0'/></linearGradient>
</defs>
<rect width='${W}' height='${H}' fill='url(#sky)'/>
${parts.stars.join('')}
<circle cx='1110' cy='34' r='42' fill='url(#moon)'/><circle cx='1110' cy='34' r='13' fill='#f6f3e6'/><circle cx='1115' cy='30' r='11' fill='#0a2840' opacity='.12'/>
${parts.hills.join('')}
${parts.glows.join('')}
${parts.back.join('')}
${parts.front.join('')}
</svg>`

mkdirSync(outDir, { recursive: true })
writeFileSync(`${outDir}/north-shore.svg`, svg.replace(/\n/g, ''))
console.log(`wrote ${outDir}/north-shore.svg (${svg.length} bytes)`)
