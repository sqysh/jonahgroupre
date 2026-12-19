// Usage: node scripts/generate-town-scenes.mjs [public/images/towns]
// Draws the town pictures on /areas and the town pages: one winter night scene per town in the
// style of the street above the footer (scripts/generate-skyline.mjs), each built around something
// the town is known for: Swampscott's Fish House, Marblehead's harbor and Abbot Hall, the Friendship
// at Salem's Derby Wharf, the Saugus Iron Works waterwheel, Revere Beach's pavilions, and so on.
// Seeded per town, so the output is the same every run. Winter only, like the footer street.
//
// Each town gets two files: <town>.svg, still, and <town>-animated.svg, where stars twinkle,
// moonlight shimmers on the water and one thing moves per town (the Saugus waterwheel turns,
// Beverly's marquee bulbs chase, ...). components/common/TownScene.tsx shows the still one
// when the visitor has stopped motion.
import { mkdirSync, writeFileSync } from 'node:fs'

const outDir = process.argv[2] ?? 'public/images/towns'
const W = 800
const H = 500

const mulberry32 = (a) => () => {
  a |= 0
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const f = (n) => +n.toFixed(1)

// The footer street's palette, so the cards and the footer read as one set
const SNOW = '#eef6fb'
const LIT = '#ffd27a'
const DARK = '#071824'
const ROOF = '#0a1d2b'
const WALLS = ['#0a2131', '#0b2537', '#0c283b', '#09202f']
const FAR = '#14405f'
const ROCK = '#0b2233'
const TRIM = '#c9d6df'
const MOON = '#f6f3e6'
// Masts, yards and rigging: dark, so they stand out against the sky
const SPAR = '#081a28'

let rand = mulberry32(1)
// Animation choices draw from their own sequence, so adding motion never changes the drawing
let arand = mulberry32(1)
// Share of lit windows that go off and on again in the animated version
let flicker = 0
let L = {}
const LAYERS = ['far', 'water', 'back', 'mid', 'front', 'top']
const push = (layer, ...svg) => L[layer].push(...svg)
const pick = (list) => list[Math.floor(rand() * list.length)]
const range = (a, b) => a + rand() * (b - a)

const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x='${f(x)}' y='${f(y)}' width='${f(w)}' height='${f(h)}' fill='${fill}'${extra}/>`
const poly = (pts, fill, extra = '') =>
  `<path d='M${pts.map(([x, y]) => `${f(x)},${f(y)}`).join('L')}Z' fill='${fill}'${extra}/>`
const line = (x1, y1, x2, y2, stroke, width, extra = '') =>
  `<path d='M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}' stroke='${stroke}' stroke-width='${f(width)}'${extra}/>`
const dot = (x, y, r, fill, extra = '') => `<circle cx='${f(x)}' cy='${f(y)}' r='${f(r)}' fill='${fill}'${extra}/>`
const glow = (x, y, r) => dot(x, y, r, 'url(#glow)')

// Snow lying along a roof line or ledge
const snowLine = (pts, sw = 3) =>
  `<path d='M${pts.map(([x, y]) => `${f(x)},${f(y - sw / 3)}`).join('L')}' fill='none' stroke='${SNOW}' stroke-width='${f(sw)}' stroke-linecap='round' stroke-linejoin='round'/>`

// Height of a polyline at x, to set things on a hill or roof
const yAt = (pts, x) => {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1)
  }
  return x < pts[0][0] ? pts[0][1] : pts.at(-1)[1]
}

// A window, lit with a warm glow more often than not
const win = (x, y, w, h, p = 0.6) => {
  if (rand() >= p) return rect(x, y, w, h, DARK)
  const mullions =
    w >= 5 ? `<path d='M${f(x + w / 2)},${f(y)}v${f(h)}M${f(x)},${f(y + h / 2)}h${f(w)}' stroke='${DARK}' stroke-width='${f(Math.max(0.6, w / 9))}'/>` : ''
  const lit = glow(x + w / 2, y + h / 2, Math.max(w, h) * 1.7) + rect(x, y, w, h, LIT) + mullions
  if (flicker && arand() < flicker) return rect(x, y, w, h, DARK) + `<g class='f${1 + Math.floor(arand() * 3)}'>${lit}</g>`
  return lit
}

// Moonlight on the water: broken bands that widen toward the viewer, shimmering when animated
const glade = (cx, y0) => {
  let y = y0 + 2
  let n = 0
  while (y < H) {
    const d = y - y0
    const w = (5 + d * 0.32) * (0.45 + rand())
    const x = cx - w / 2 + (rand() - 0.5) * d * 0.14
    push('water', line(x, y, x + w, y, MOON, 1 + d / 110, ` stroke-opacity='${f(Math.max(0.1, 0.62 - d / 380))}' class='g${(n++ % 2) + 1}'`))
    y += 2.4 + d * 0.055
  }
}

// A light's reflection: a short run of warm dashes below it
const streak = (x, y0, len, s = 1, cls = '') => {
  for (let y = y0; y < y0 + len; y += 3.2 * s) {
    const w = (1.5 + rand() * 3.5) * s
    push('water', line(x - w / 2, y, x + w / 2, y, LIT, 1.1 * s, ` stroke-opacity='${f(0.55 * (1 - (y - y0) / len))}'${cls ? ` class='${cls}'` : ''}`))
  }
}

// Smoke curling up from a chimney: invisible in the still version, drifting puffs when animated
const chimneySmoke = (layer, x, y, s = 1) => {
  for (const k of [1, 2, 3]) push(layer, dot(x, y, 4 * s, '#8aa2b4', ` opacity='0' class='sm${k}'`))
}

// The motion, added only to the -animated files. Slow and small on purpose
const ANIMATION = `
@keyframes tw{0%,100%{opacity:.9}50%{opacity:.15}}
.t1{animation:tw 3.2s ease-in-out infinite}.t2{animation:tw 4.6s ease-in-out -1.3s infinite}.t3{animation:tw 5.8s ease-in-out -2.9s infinite}
@keyframes sh{0%,100%{opacity:1}50%{opacity:.35}}
.g1{animation:sh 2.6s ease-in-out infinite}.g2{animation:sh 3.4s ease-in-out -1.2s infinite}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(1.6px)}}
.bob1{animation:bob 4s ease-in-out infinite}.bob2{animation:bob 5s ease-in-out -1.8s infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.spin{animation:spin 40s linear infinite;transform-box:view-box}
@keyframes chase{0%,49%{opacity:1}50%,100%{opacity:.2}}
.c1{animation:chase 1.2s linear infinite}.c2{animation:chase 1.2s linear -.6s infinite}
.s1{animation:tw 2.4s ease-in-out infinite}.s2{animation:tw 2.4s ease-in-out -1.2s infinite}
@keyframes beam{0%,100%{opacity:.3}50%{opacity:1}}
.beam{animation:beam 5s ease-in-out infinite}
@keyframes flick{0%,42%,100%{opacity:1}45%,88%{opacity:0}}
.f1{animation:flick 9s linear infinite}.f2{animation:flick 13s linear -4s infinite}.f3{animation:flick 17s linear -11s infinite}
@keyframes smoke{0%{opacity:0;transform:translate(0,0) scale(.6)}20%{opacity:.45}100%{opacity:0;transform:translate(10px,-46px) scale(1.8)}}
.sm1,.sm2,.sm3{animation:smoke 6s ease-out infinite;transform-box:fill-box;transform-origin:center}.sm2{animation-delay:-2s}.sm3{animation-delay:-4s}
@keyframes surf{0%,100%{opacity:.15}50%{opacity:.9}}
.w1{animation:surf 5s ease-in-out infinite}.w2{animation:surf 5s ease-in-out -1.2s infinite}.w3{animation:surf 5s ease-in-out -2.4s infinite}.w4{animation:surf 5s ease-in-out -3.6s infinite}
`.replace(/\n/g, '')

const water = (y, x0 = 0, x1 = W) => {
  push('water', rect(x0, y, x1 - x0, H - y, 'url(#water)'))
  for (let i = 0; i < 50; i++) {
    const yy = y + 4 + Math.pow(rand(), 1.3) * (H - y - 4)
    const len = 5 + (yy - y) * 0.2 * (0.5 + rand())
    const xx = x0 + rand() * (x1 - x0)
    push('water', line(xx, yy, xx + len, yy, '#4a7a9c', 1, ` stroke-opacity='${f(0.12 + rand() * 0.2)}'`))
  }
}

// Rolling hills with a dusting of snow along the top; returns the outline
const hill = (layer, { base, amp, color, seed, snow = 0.5, x0 = 0, x1 = W }) => {
  const r = mulberry32(seed)
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28]
  const pts = []
  for (let x = x0; x <= x1; x += 10) {
    pts.push([x, base - amp * (0.5 * Math.sin(x / 120 + ph[0]) + 0.3 * Math.sin(x / 55 + ph[1]) + 0.2 * Math.sin(x / 23 + ph[2]))])
  }
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)},${f(y)}`).join('')
  push(layer, `<path d='${d}L${x1},${H}L${x0},${H}Z' fill='${color}'/>`)
  if (snow) push(layer, `<path d='${d}' fill='none' stroke='${SNOW}' stroke-opacity='${snow}' stroke-width='2'/>`)
  return pts
}

// A smooth line through the points, curving at each one. With a and b it draws only the part
// between points a and b-1, along exactly the same curve
const smooth = (pts, a = 0, b = pts.length) => {
  const mid = (i) => `${f((pts[i - 1][0] + pts[i][0]) / 2)},${f((pts[i - 1][1] + pts[i][1]) / 2)}`
  let d = a === 0 ? `M${f(pts[0][0])},${f(pts[0][1])}` : `M${mid(a + 1)}`
  for (let i = a === 0 ? 1 : a + 2; i < b; i++) d += `Q${f(pts[i - 1][0])},${f(pts[i - 1][1])} ${mid(i)}`
  return b === pts.length ? `${d}L${f(pts.at(-1)[0])},${f(pts.at(-1)[1])}` : d
}

// Ground through the given points, smoothed and filled to the bottom: snow unless told otherwise
const ground = (layer, pts, fill = 'url(#snowfield)', edge = 0.85) => {
  push(layer, `<path d='${smooth(pts)}L${f(pts.at(-1)[0])},${H}L${f(pts[0][0])},${H}Z' fill='${fill}'/>`)
  // Snow settles along the top, not down a steep shore or one that runs off the bottom
  const steep = (p, q) => Math.abs(q[1] - p[1]) > Math.abs(q[0] - p[0]) * 0.8
  let a = 0
  let b = pts.length
  while (a < b - 3 && (pts[a][1] >= H || steep(pts[a], pts[a + 1]))) a++
  while (b > a + 3 && (pts[b - 1][1] >= H || steep(pts[b - 2], pts[b - 1]))) b--
  push(layer, `<path d='${smooth(pts, a, b)}' fill='none' stroke='${SNOW}' stroke-width='2' stroke-opacity='${edge}'/>`)
}

// Faint blue shadows across a snowfield, so it isn't one flat color
const drifts = (layer, y0, y1, n = 6, x0 = 0, x1 = W) => {
  for (let i = 0; i < n; i++) {
    const cx = range(x0, x1)
    const cy = range(y0, y1)
    const rx = range(60, 160)
    push(layer, `<ellipse cx='${f(cx)}' cy='${f(cy)}' rx='${f(rx)}' ry='${f(rx * 0.06)}' fill='#5f84a2' opacity='${f(range(0.12, 0.25))}'/>`)
  }
}

const chimney = (x, roofY, s) =>
  rect(x, roofY - 12 * s, 7 * s, 16 * s, '#163c55') + rect(x - s, roofY - 14 * s, 9 * s, 3 * s, SNOW, ` rx='${f(1.5 * s)}'`)

// A house: gable cape or colonial, saltbox, hip, gambrel, or a flat-roofed triple-decker
const house = (layer, { x, base, w, h, kind = 'colonial', wall = pick(WALLS), peak = h * 0.55, s = 1, lit = 0.6, smoke = true }) => {
  const top = base - h
  const ww = 7 * s
  const wh = 9 * s
  let out = ''
  if (kind === 'triple') {
    out += rect(x, top, w, h, wall) + rect(x - 3 * s, top - 3 * s, w + 6 * s, 4 * s, ROOF)
    for (let fl = 0; fl < 3; fl++) {
      const fy = top + 7 * s + (fl * h) / 3.1
      out += win(x + 6 * s, fy, ww, wh, lit) + win(x + w - 6 * s - ww, fy, ww, wh, lit)
      out += rect(x + w * 0.38, fy + wh + 3 * s, w * 0.56, 1.6 * s, SNOW, ` opacity='.7'`)
    }
    out += snowLine([[x - 3 * s, top - 3 * s], [x + w + 3 * s, top - 3 * s]], 3 * s)
    push(layer, out)
    return
  }
  const e = 4 * s
  let ridge
  let roof
  if (kind === 'saltbox') {
    ridge = [[x - e, top + 1], [x + w * 0.38, top - peak], [x + w + e, top + h * 0.45]]
    roof = poly([...ridge, [x + w, top + h * 0.45], [x + w, top]], ROOF)
  } else {
    if (kind === 'hip') ridge = [[x - e, top + 1], [x + w * 0.22, top - peak], [x + w * 0.78, top - peak], [x + w + e, top + 1]]
    else if (kind === 'gambrel') ridge = [[x - e, top + 1], [x + w * 0.1, top - peak * 0.62], [x + w / 2, top - peak], [x + w * 0.9, top - peak * 0.62], [x + w + e, top + 1]]
    else ridge = [[x - e, top + 1], [x + w / 2, top - peak], [x + w + e, top + 1]]
    roof = poly(ridge, ROOF)
  }
  let chimneyTop = null
  if (smoke) {
    const cx = x + w * (rand() < 0.5 ? 0.22 : 0.7)
    const roofY = yAt(ridge, cx + 3.5 * s)
    out += chimney(cx, roofY, s)
    chimneyTop = [cx + 3.5 * s, roofY - 14 * s]
  }
  out += rect(x, top, w, h, wall) + roof + snowLine(ridge, 3.2 * s)
  const rows = kind === 'cape' || kind === 'gambrel' ? 1 : 2
  const cols = 2 * Math.max(1, Math.round(w / (50 * s)))
  for (let r = 0; r < rows; r++) {
    const wy = rows === 1 ? top + h * 0.28 : top + h * (r === 0 ? 0.14 : 0.54)
    for (let c = 0; c < cols; c++) out += win(x + 8 * s + (c * (w - 16 * s - ww)) / (cols - 1), wy, ww, wh, lit)
  }
  out += rect(x + w / 2 - 4 * s, base - 13 * s, 8 * s, 13 * s, rand() < 0.45 ? LIT : DARK)
  push(layer, out)
  return { chimneyTop }
}

// A white New England church, gable end on, with a steeple
const church = (layer, { cx, base, w, h, steeple, wall = '#1b4462', s = 1, clock = true }) => {
  const x = cx - w / 2
  const top = base - h
  const peak = w * 0.4
  const tw = w * 0.36
  const towerTop = top - peak - steeple * 0.45
  let out = rect(cx - tw / 2, towerTop, tw, steeple * 0.45 + peak, wall)
  out += rect(cx - tw / 2 - 2 * s, towerTop - 3 * s, tw + 4 * s, 4 * s, ROOF) + snowLine([[cx - tw / 2 - 2 * s, towerTop - 3 * s], [cx + tw / 2 + 2 * s, towerTop - 3 * s]], 2.4 * s)
  out += `<path d='M${f(cx - tw * 0.26)},${f(towerTop + tw * 1.2)}v${f(-tw * 0.55)}a${f(tw * 0.26)},${f(tw * 0.26)} 0 0 1 ${f(tw * 0.52)},0v${f(tw * 0.55)}Z' fill='${DARK}'/>`
  if (clock) out += dot(cx, towerTop + tw * 1.75, tw * 0.24, '#f4e6c0') + glow(cx, towerTop + tw * 1.75, tw * 0.7)
  const spire = [[cx - tw / 2, towerTop - 3 * s], [cx, towerTop - steeple * 0.55], [cx + tw / 2, towerTop - 3 * s]]
  out += poly(spire, ROOF) + snowLine(spire, 2.2 * s)
  const gable = [[x - 4 * s, top + 1], [cx, top - peak], [x + w + 4 * s, top + 1]]
  out += rect(x, top, w, h, wall) + poly(gable, ROOF) + snowLine(gable, 3.2 * s)
  for (const wx of [x + w * 0.16, x + w * 0.72]) {
    out += glow(wx + w * 0.06, top + h * 0.42, w * 0.2)
    out += `<path d='M${f(wx)},${f(top + h * 0.62)}v${f(-h * 0.3)}a${f(w * 0.06)},${f(w * 0.06)} 0 0 1 ${f(w * 0.12)},0v${f(h * 0.3)}Z' fill='${LIT}'/>`
  }
  out += glow(cx, base - h * 0.2, w * 0.35)
  out += `<path d='M${f(cx - w * 0.09)},${f(base)}v${f(-h * 0.26)}a${f(w * 0.09)},${f(w * 0.09)} 0 0 1 ${f(w * 0.18)},0v${f(h * 0.26)}Z' fill='${LIT}'/>`
  push(layer, out)
}

// A civic clock tower on a hall: Abbot Hall, Lynn City Hall
const clockTower = (layer, { cx, base, w, h, capH, hallW, hallH, wall = '#0d2b40', s = 1 }) => {
  let out = ''
  const top = base - h
  if (hallW) {
    const hx = cx - hallW / 2
    const ht = base - hallH
    const gable = [[hx - 4 * s, ht + 1], [cx, ht - hallH * 0.35], [hx + hallW + 4 * s, ht + 1]]
    out += rect(hx, ht, hallW, hallH, wall) + poly(gable, ROOF) + snowLine(gable, 3 * s)
    const cols = Math.round(hallW / (16 * s))
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = hx + 6 * s + (c * (hallW - 18 * s)) / (cols - 1)
        if (Math.abs(wx + 3 * s - cx) > w * 0.6) out += win(wx, ht + hallH * (0.18 + r * 0.42), 6 * s, 10 * s, 0.7)
      }
    }
  }
  out += rect(cx - w / 2, top, w, h, wall)
  for (const ly of [top + w * 1.6, top + h * 0.55]) out += snowLine([[cx - w / 2 - 2 * s, ly], [cx + w / 2 + 2 * s, ly]], 2.2 * s)
  for (let i = 0; i < 3; i++) out += win(cx - 3 * s, top + h * (0.62 + i * 0.11), 6 * s, 9 * s, 0.5)
  out += `<path d='M${f(cx - w * 0.28)},${f(top + w * 1.35)}v${f(-w * 0.5)}a${f(w * 0.28)},${f(w * 0.28)} 0 0 1 ${f(w * 0.56)},0v${f(w * 0.5)}Z' fill='${DARK}'/>`
  const cy = top + w * 2.2
  out += glow(cx, cy, w * 0.9) + dot(cx, cy, w * 0.3, '#f4e6c0')
  out += `<path d='M${f(cx)},${f(cy)}l0,${f(-w * 0.2)}M${f(cx)},${f(cy)}l${f(w * 0.14)},${f(w * 0.06)}' stroke='${DARK}' stroke-width='${f(1.2 * s)}'/>`
  const cap = [[cx - w / 2 - 3 * s, top], [cx, top - capH], [cx + w / 2 + 3 * s, top]]
  out += poly(cap, ROOF) + snowLine(cap, 2.6 * s)
  out += line(cx, top - capH, cx, top - capH - 10 * s, ROOF, 1.2 * s)
  push(layer, out)
}

// A lantern on a post
const lamp = (layer, { x, base, h, s = 1 }) => {
  const ly = base - h
  let out = glow(x, ly - 3 * s, 16 * s) + rect(x - 1.2 * s, ly, 2.4 * s, h, ROOF)
  out += rect(x - 3 * s, ly - 7 * s, 6 * s, 8 * s, LIT)
  const cap = [[x - 4.5 * s, ly - 7 * s], [x, ly - 12 * s], [x + 4.5 * s, ly - 7 * s]]
  out += poly(cap, ROOF) + snowLine(cap, 1.8 * s)
  push(layer, out)
}

const pine = (layer, { x, base, h, color = '#082033' }) => {
  const tiers = h > 60 ? 4 : 3
  let out = rect(x - h * 0.03, base - h * 0.12, h * 0.06, h * 0.12, DARK)
  for (let i = 0; i < tiers; i++) {
    const tw = (h * 0.62 * (tiers - i)) / tiers
    const ty = base - h * 0.08 - i * (h / (tiers + 0.6))
    const tip = ty - h / (tiers - 0.4)
    out += poly([[x - tw / 2, ty], [x, tip], [x + tw / 2, ty]], color)
    out += `<path d='M${f(x - tw / 2)},${f(ty)}Q${f(x)},${f(ty - h * 0.05)} ${f(x + tw / 2)},${f(ty)}' fill='none' stroke='${SNOW}' stroke-width='${f(Math.max(1.4, h * 0.035))}' stroke-linecap='round'/>`
  }
  push(layer, out)
}

// A bare winter tree: a trunk that forks, with snow resting on the bigger limbs
const bareTree = (layer, { x, base, h }) => {
  let out = ''
  const limb = (x0, y0, len, ang, w, depth) => {
    const x1 = x0 + Math.cos(ang) * len
    const y1 = y0 - Math.sin(ang) * len
    out += line(x0, y0, x1, y1, ROOF, w, ` stroke-linecap='round'`)
    // Snow only settles on limbs that lean out, never down the trunk
    if (depth >= 1 && depth <= 3 && w > 1.2 && Math.abs(Math.cos(ang)) > 0.4) {
      out += line(x0, y0 - w * 0.45, x1, y1 - w * 0.45, SNOW, w * 0.4, ` stroke-linecap='round' stroke-opacity='.75'`)
    }
    if (depth === 0) return
    const n = depth > 2 ? 2 : 3
    for (let i = 0; i < n; i++) {
      const a = ang + (i - (n - 1) / 2) * range(0.4, 0.65) + range(-0.12, 0.12)
      limb(x1, y1, len * range(0.62, 0.78), a, w * 0.62, depth - 1)
    }
  }
  limb(x, base, h * 0.34, Math.PI / 2 + range(-0.06, 0.06), h * 0.06, 4)
  push(layer, out)
}

// A cluster of rounded boulders with snow on their tops, the tallest in the middle
const rocks = (layer, { x, base, w, h, fill = ROCK }) => {
  const count = w > 70 ? 3 : 2
  let out = ''
  for (let k = 0; k < count; k++) {
    const bw = w * range(0.45, 0.65)
    const bx = x + ((w - bw) * k) / (count - 1)
    const bh = h * (k === 1 ? 1 : range(0.55, 0.8))
    const pts = [
      [bx, base],
      [bx + bw * 0.06, base - bh * 0.5],
      [bx + bw * range(0.25, 0.35), base - bh * range(0.9, 1)],
      [bx + bw * range(0.6, 0.7), base - bh],
      [bx + bw * 0.94, base - bh * range(0.4, 0.6)],
      [bx + bw, base]
    ]
    out += `<path d='${smooth(pts)}Z' fill='${fill}'/>`
    out += `<path d='${smooth(pts, 1, 5)}' fill='none' stroke='${SNOW}' stroke-width='2.2' stroke-linecap='round'/>`
  }
  push(layer, out)
}

const wharf = (layer, { x1, x2, y, t = 7, s = 1, every = 22, legs = 16 }) => {
  let out = ''
  for (let px = x1 + 6 * s; px < x2; px += every * s) {
    out += rect(px, y + t, 3 * s, legs * s, DARK)
    push('water', line(px + 1.5 * s, y + t + legs * s + 2, px + 1.5 * s, y + t + legs * s + 14 * s, '#0a2436', 3 * s, ` stroke-opacity='.6'`))
  }
  out += rect(x1, y, x2 - x1, t, ROOF) + snowLine([[x1, y], [x2, y]], 2.6 * s)
  push(layer, out)
}

// Boats take a bob class (bob1, bob2) to ride the swell in the animated version
const bobbing = (bob, out) => (bob ? `<g class='${bob}'>${out}</g>` : out)

const sailboat = (layer, { x, y, s = 1, bob = '' }) => {
  let out = poly([[x - 20 * s, y - 5 * s], [x + 22 * s, y - 6 * s], [x + 15 * s, y + 2 * s], [x - 14 * s, y + 2 * s]], ROOF)
  out += line(x - 19 * s, y - 5.6 * s, x + 21 * s, y - 6.4 * s, SNOW, 1.4 * s, ` stroke-opacity='.8'`)
  out += line(x, y - 5 * s, x, y - 64 * s, SPAR, 1.3 * s)
  out += line(x, y - 16 * s, x + 18 * s, y - 14 * s, TRIM, 2.8 * s, ` stroke-linecap='round' stroke-opacity='.85'`)
  out += glow(x, y - 65 * s, 7 * s) + dot(x, y - 65 * s, 1.4 * s, LIT)
  push(layer, bobbing(bob, out))
  push('water', line(x, y + 4 * s, x, y + 40 * s, SPAR, 1.2 * s, ` stroke-opacity='.45' stroke-dasharray='${f(4 * s)} ${f(3 * s)}'`))
  push('water', poly([[x - 14 * s, y + 2 * s], [x + 15 * s, y + 2 * s], [x + 11 * s, y + 7 * s], [x - 10 * s, y + 7 * s]], '#06192a', ` opacity='.6'`))
}

const lobsterBoat = (layer, { x, y, s = 1, bob = '' }) => {
  let out = poly([[x - 22 * s, y - 6 * s], [x + 25 * s, y - 10 * s], [x + 18 * s, y + 3 * s], [x - 18 * s, y + 3 * s]], ROOF)
  out += line(x - 21 * s, y - 6.4 * s, x + 24 * s, y - 10 * s, SNOW, 1.4 * s, ` stroke-opacity='.8'`)
  out += rect(x + 2 * s, y - 21 * s, 15 * s, 13 * s, '#163c55') + snowLine([[x + 1 * s, y - 21 * s], [x + 18 * s, y - 21 * s]], 2.2 * s)
  out += glow(x + 9 * s, y - 15 * s, 8 * s) + rect(x + 5 * s, y - 18 * s, 8 * s, 5 * s, LIT)
  out += line(x + 6 * s, y - 21 * s, x + 6 * s, y - 36 * s, SPAR, 1 * s)
  push(layer, bobbing(bob, out))
  streak(x + 9 * s, y + 5 * s, 26 * s, s)
}

// A three-masted tall ship with her sails furled on the yards, like Salem's Friendship
const tallShip = (layer, { x, y, len, s = 1, bob = '' }) => {
  let out = ''
  const deck = (px) => y - 20 * s - ((px - x) / len) * 5 * s
  const masts = [[0.22, 128], [0.5, 146], [0.77, 120]]
  // Rigging first, so the masts and yards sit over it
  const tops = masts.map(([p, mh]) => [x + len * p, deck(x + len * p) - mh * s])
  const bow = [x + len + 46 * s, deck(x + len) - 20 * s]
  const rig = [[x + 4 * s, deck(x)], ...tops, bow]
  for (let i = 1; i < rig.length; i++) out += line(rig[i - 1][0], rig[i - 1][1], rig[i][0], rig[i][1], SPAR, 0.7 * s, ` stroke-opacity='.8'`)
  for (const [tx, ty] of tops) {
    out += line(tx, ty, tx - 30 * s, deck(tx - 30 * s), SPAR, 0.6 * s, ` stroke-opacity='.6'`)
    out += line(tx, ty, tx + 30 * s, deck(tx + 30 * s), SPAR, 0.6 * s, ` stroke-opacity='.6'`)
  }
  for (const [p, mh] of masts) {
    const mx = x + len * p
    const base = deck(mx)
    out += line(mx, base, mx, base - mh * s, SPAR, 2.2 * s)
    for (const [at, half] of [[0.34, 34], [0.58, 27], [0.8, 19]]) {
      const yy = base - mh * s * at
      out += line(mx - half * s, yy + 2.4 * s, mx + half * s, yy + 2.4 * s, TRIM, 2.6 * s, ` stroke-linecap='round' stroke-opacity='.8'`)
      out += line(mx - half * s, yy, mx + half * s, yy, SPAR, 1.6 * s) + line(mx - half * s, yy - 1.1 * s, mx + half * s, yy - 1.1 * s, SNOW, 0.9 * s, ` stroke-opacity='.85'`)
    }
  }
  out += line(x + len, deck(x + len), bow[0], bow[1], SPAR, 2 * s)
  const hull = [[x, deck(x) - 4 * s], [x + len * 0.15, deck(x + len * 0.15)], [x + len, deck(x + len)], [x + len - 16 * s, y + 3 * s], [x + 10 * s, y + 3 * s]]
  out += poly(hull, ROOF)
  out += line(x + 4 * s, y - 11 * s, x + len - 12 * s, y - 14 * s, '#c9a85e', 3 * s, ` stroke-opacity='.75'`)
  for (let i = 1; i < 9; i++) {
    const px = x + (len * i) / 9.4
    out += rect(px, y - 12.5 * s - ((px - x) / len) * 3 * s, 4 * s, 3 * s, DARK)
  }
  out += line(x, deck(x) - 4 * s, x + len, deck(x + len), SNOW, 1.6 * s, ` stroke-opacity='.85'`)
  out += glow(x + 3 * s, deck(x) - 10 * s, 12 * s) + rect(x + 1 * s, deck(x) - 13 * s, 5 * s, 7 * s, LIT)
  for (let i = 0; i < 3; i++) out += rect(x + 8 * s + i * 7 * s, y - 6 * s, 4 * s, 3 * s, LIT)
  push(layer, bobbing(bob, out))
  streak(x + 4 * s, y + 5 * s, 40 * s, s)
  push('water', poly([[x + 10 * s, y + 3 * s], [x + len - 16 * s, y + 3 * s], [x + len - 26 * s, y + 12 * s], [x + 18 * s, y + 12 * s]], '#06192a', ` opacity='.55'`))
}

const highrise = (layer, { x, base, w, h, color = '#0c283b', lit = 0.4, s = 1 }) => {
  let out = rect(x, base - h, w, h, color) + snowLine([[x - s, base - h], [x + w + s, base - h]], 2.4 * s)
  const cols = Math.max(2, Math.floor((w - 6 * s) / (9 * s)))
  const gap = (w - 6 * s - cols * 4 * s) / Math.max(1, cols - 1)
  for (let yy = base - h + 8 * s; yy < base - 10 * s; yy += 10 * s) {
    for (let c = 0; c < cols; c++) if (rand() < lit) out += rect(x + 3 * s + c * (4 * s + gap), yy, 4 * s, 5.5 * s, LIT, ` opacity='${f(range(0.65, 1))}'`)
  }
  push(layer, out)
}

// A long brick mill or factory block, rows of tall windows, sometimes with a smokestack
const mill = (layer, { x, base, w, h, floors, color = '#1a2a3a', s = 1, stack = 0, lit = 0.5 }) => {
  let out = ''
  if (stack) {
    const sx = x + w * 0.2
    out += poly([[sx - 9 * s, base - h], [sx - 6 * s, base - h - stack], [sx + 6 * s, base - h - stack], [sx + 9 * s, base - h]], '#1d2d3b')
    out += rect(sx - 7.5 * s, base - h - stack, 15 * s, 4 * s, ROOF) + snowLine([[sx - 7.5 * s, base - h - stack], [sx + 7.5 * s, base - h - stack]], 2 * s)
    out += line(sx - 7 * s, base - h - stack * 0.45, sx + 7 * s, base - h - stack * 0.45, '#2b3e4e', 3 * s)
  }
  out += rect(x, base - h, w, h, color) + rect(x - 2 * s, base - h - 3 * s, w + 4 * s, 4 * s, ROOF)
  out += snowLine([[x - 2 * s, base - h - 3 * s], [x + w + 2 * s, base - h - 3 * s]], 2.6 * s)
  const cols = Math.floor((w - 8 * s) / (14 * s))
  for (let fl = 0; fl < floors; fl++) {
    const yy = base - h + 8 * s + (fl * (h - 12 * s)) / floors
    for (let c = 0; c < cols; c++) out += win(x + 7 * s + c * ((w - 20 * s) / Math.max(1, cols - 1)), yy, 6 * s, 9 * s, lit)
  }
  push(layer, out)
}

const scene = (slug, { seed, horizon, moon: [mx, my, mr] }, draw) => {
  rand = mulberry32(seed)
  arand = mulberry32(seed + 1)
  flicker = 0
  L = Object.fromEntries(LAYERS.map((k) => [k, []]))
  const stars = []
  for (let i = 0; i < 120; i++) {
    const x = rand() * W
    const y = Math.pow(rand(), 1.5) * (horizon - 30)
    if (Math.hypot(x - mx, y - my) < mr * 3.2) continue
    const twinkle = arand() < 0.16 ? ` class='t${1 + Math.floor(arand() * 3)}'` : ''
    stars.push(dot(x, y, 0.4 + rand() * 0.9, '#fff', ` opacity='${f(0.3 + rand() * 0.6)}'${twinkle}`))
  }
  draw()
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'>
<defs>
<linearGradient id='sky' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='0' y2='${horizon}'><stop offset='0' stop-color='#05182a'/><stop offset='.65' stop-color='#0c2d46'/><stop offset='1' stop-color='#1a4a6b'/></linearGradient>
<linearGradient id='water' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#123a58'/><stop offset='1' stop-color='#061b2d'/></linearGradient>
<linearGradient id='snowfield' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#b4cadc'/><stop offset='1' stop-color='#7393ad'/></linearGradient>
<radialGradient id='glow'><stop offset='0' stop-color='${LIT}' stop-opacity='.5'/><stop offset='1' stop-color='${LIT}' stop-opacity='0'/></radialGradient>
<radialGradient id='moon'><stop offset='0' stop-color='${MOON}' stop-opacity='.4'/><stop offset='1' stop-color='${MOON}' stop-opacity='0'/></radialGradient>
<linearGradient id='beam' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='${LIT}' stop-opacity='.3'/><stop offset='1' stop-color='${LIT}' stop-opacity='0'/></linearGradient>
</defs>
<rect width='${W}' height='${H}' fill='url(#sky)'/>
${stars.join('')}
<circle cx='${mx}' cy='${my}' r='${mr * 4.5}' fill='url(#moon)'/><circle cx='${mx}' cy='${my}' r='${mr}' fill='${MOON}'/><circle cx='${mx + mr * 0.35}' cy='${my - mr * 0.3}' r='${mr * 0.85}' fill='#0a2840' opacity='.12'/>
${LAYERS.map((k) => L[k].join('')).join('\n')}
</svg>`
  const still = svg.replace(/\n/g, '')
  const animated = still.replace('</defs>', `</defs><style>${ANIMATION}</style>`)
  writeFileSync(`${outDir}/${slug}.svg`, still)
  writeFileSync(`${outDir}/${slug}-animated.svg`, animated)
  console.log(`wrote ${outDir}/${slug}.svg and ${slug}-animated.svg (${(animated.length / 1024).toFixed(1)} KB)`)
}

mkdirSync(outDir, { recursive: true })

// Swampscott: the Fish House at the end of its pier, lobster boats on their moorings, Nahant and
// Egg Rock low across the water, and houses along the bluff
scene('swampscott', { seed: 101, horizon: 292, moon: [160, 88, 17] }, () => {
  push('far', poly([[0, 293], [24, 285], [80, 281], [150, 284], [205, 288], [236, 293]], FAR))
  for (let i = 0; i < 7; i++) push('far', dot(range(20, 210), range(286, 290), 0.9, LIT, ` opacity='.8'`))
  push('far', poly([[300, 293], [312, 287], [326, 286], [336, 293]], FAR))
  water(292)
  glade(160, 293)
  ground('back', [[380, 500], [420, 392], [470, 348], [540, 324], [640, 316], [800, 308]], '#0c2a40')
  house('back', { x: 552, base: 324, w: 62, h: 38, s: 0.9 })
  pine('back', { x: 624, base: 320, h: 34 })
  house('back', { x: 636, base: 318, w: 52, h: 28, kind: 'cape', s: 0.9 })
  house('back', { x: 700, base: 314, w: 66, h: 40, s: 0.9 })
  house('back', { x: 778, base: 310, w: 60, h: 36, kind: 'saltbox', s: 0.9 })
  lamp('back', { x: 500, base: 337, h: 30, s: 0.8 })
  lamp('back', { x: 590, base: 322, h: 28, s: 0.75 })
  wharf('mid', { x1: 236, x2: 486, y: 352, t: 8, every: 20 })
  house('mid', { x: 250, base: 352, w: 144, h: 58, kind: 'hip', wall: '#1a4563', peak: 30, s: 1.3, smoke: false, lit: 0.75 })
  const cx = 322
  push('mid', rect(cx - 11, 248, 22, 18, '#1a4563') + win(cx - 5, 251, 10, 11, 1) + poly([[cx - 14, 248], [cx, 234], [cx + 14, 248]], ROOF) + snowLine([[cx - 14, 248], [cx, 234], [cx + 14, 248]], 2.6) + line(cx, 234, cx, 222, ROOF, 1.4))
  lamp('mid', { x: 440, base: 352, h: 30, s: 0.9 })
  streak(322, 364, 56)
  sailboat('mid', { x: 70, y: 318, s: 0.55, bob: 'bob2' })
  lobsterBoat('mid', { x: 120, y: 340, s: 0.8, bob: 'bob1' })
  lobsterBoat('mid', { x: 190, y: 384, s: 1.15, bob: 'bob2' })
  ground('front', [[0, 448], [140, 434], [300, 444], [440, 454], [600, 448], [800, 442]])
  for (const [y, op] of [[430, 0.5], [421, 0.3]]) push('front', `<path d='M0,${y}Q60,${y - 5} 120,${y}T240,${y}T360,${y + 4}' fill='none' stroke='${SNOW}' stroke-width='1.6' stroke-opacity='${op}'/>`)
  drifts('front', 462, 495, 5)
  rocks('front', { x: 30, base: 458, w: 74, h: 22 })
  rocks('front', { x: 520, base: 462, w: 96, h: 28 })
  rocks('front', { x: 600, base: 466, w: 50, h: 15 })
})

// Lynn: City Hall's clock tower over downtown's brick shoe factories, and the seawall along
// Lynn Shore Drive with its lamps
scene('lynn', { seed: 202, horizon: 300, moon: [150, 92, 17] }, () => {
  push('far', poly([[0, 301], [40, 293], [130, 290], [210, 294], [260, 301]], FAR))
  water(300)
  glade(150, 301)
  ground('back', [[300, 420], [336, 312], [420, 304], [800, 302]], '#0b2537')
  highrise('back', { x: 360, base: 312, w: 44, h: 120, color: '#133652', lit: 0.3 })
  highrise('back', { x: 720, base: 312, w: 50, h: 150, color: '#133652', lit: 0.3 })
  highrise('back', { x: 660, base: 312, w: 38, h: 96, color: '#123350', lit: 0.25 })
  clockTower('back', { cx: 560, base: 340, w: 30, h: 190, capH: 44, hallW: 130, hallH: 64, wall: '#123652' })
  // A few of downtown's lights go off and on again
  flicker = 0.12
  mill('mid', { x: 395, base: 352, w: 110, h: 92, floors: 4, stack: 150 })
  mill('mid', { x: 618, base: 356, w: 182, h: 80, floors: 3 })
  house('mid', { x: 460, base: 392, w: 46, h: 86, kind: 'triple' })
  house('mid', { x: 524, base: 392, w: 48, h: 82, kind: 'triple' })
  house('mid', { x: 590, base: 392, w: 46, h: 88, kind: 'triple' })
  house('mid', { x: 656, base: 392, w: 50, h: 80, kind: 'triple' })
  house('mid', { x: 724, base: 392, w: 48, h: 86, kind: 'triple' })
  flicker = 0
  ground('front', [[0, 412], [200, 398], [400, 390], [600, 392], [800, 394]])
  push('front', `<path d='M0,412Q100,404 200,398T400,390' fill='none' stroke='#2a4e6b' stroke-width='5'/>`)
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    lamp('front', { x: 30 + t * 380, base: 412 - t * 22, h: 64 - t * 34, s: 1.1 - t * 0.5 })
  }
  drifts('front', 430, 495, 7)
  pine('front', { x: 440, base: 430, h: 60 })
  bareTree('front', { x: 770, base: 470, h: 150 })
})

// Marblehead: boats on their moorings in the harbor, Old Town's houses climbing to Abbot Hall,
// and Marblehead Light's iron frame across the water on the Neck
scene('marblehead', { seed: 303, horizon: 296, moon: [300, 82, 17] }, () => {
  push('far', poly([[0, 297], [20, 288], [120, 283], [230, 288], [270, 297]], FAR))
  const lx = 72
  push('far', `<path d='M${lx - 9},285L${lx - 3},244M${lx + 9},285L${lx + 3},244M${lx - 8},276L${lx + 7},264M${lx + 8},276L${lx - 7},264M${lx - 6},262L${lx + 5},252M${lx + 6},262L${lx - 5},252M${lx},285V244' stroke='#6f8ea6' stroke-width='1.3'/>`)
  push('far', rect(lx - 4, 236, 8, 8, LIT) + poly([[lx - 5, 236], [lx, 230], [lx + 5, 236]], ROOF) + glow(lx, 240, 18))
  push('far', `<path d='M${lx},240L270,222L270,258Z' fill='url(#beam)' class='beam'/>`)
  water(296)
  glade(300, 297)
  const hillPts = [[350, 420], [380, 350], [470, 318], [560, 290], [640, 258], [720, 236], [800, 226]]
  ground('back', hillPts, '#0b2639')
  clockTower('back', { cx: 712, base: 244, w: 26, h: 130, capH: 66, hallW: 110, hallH: 46, wall: '#123652' })
  church('back', { cx: 540, base: 300, w: 46, h: 40, steeple: 110, s: 0.8 })
  for (const [x, w, h, kind] of [[600, 56, 36, 'colonial'], [656, 48, 28, 'cape'], [766, 54, 38, 'colonial'], [470, 58, 38, 'colonial'], [412, 52, 30, 'saltbox']]) {
    house('back', { x, base: yAt(hillPts, x + w / 2) + 6, w, h, kind, s: 0.85 })
  }
  for (const [x, base, w, h, kind] of [[560, 345, 64, 42, 'colonial'], [640, 330, 58, 34, 'cape'], [716, 318, 66, 44, 'colonial']]) {
    house('mid', { x, base, w, h, kind, s: 1 })
  }
  for (const [x, y, s] of [[150, 312, 0.45], [230, 322, 0.6], [330, 316, 0.5], [110, 346, 0.85], [262, 360, 0.95], [420, 372, 0.9]]) {
    sailboat('mid', { x, y, s })
  }
  ground('front', [[340, 500], [420, 440], [560, 420], [800, 412]])
  wharf('front', { x1: 0, x2: 360, y: 436, t: 9, s: 1.2, every: 26, legs: 20 })
  lamp('front', { x: 120, base: 436, h: 52 })
  lamp('front', { x: 300, base: 436, h: 46, s: 0.9 })
  drifts('front', 440, 495, 4)
  pine('front', { x: 610, base: 440, h: 70 })
  pine('front', { x: 650, base: 446, h: 54 })
})

// Salem: the tall ship Friendship at Derby Wharf, the little Derby Wharf Light at its end, and
// the Custom House with its gilded eagle, steep First Period gables and steeples behind
scene('salem', { seed: 404, horizon: 300, moon: [120, 86, 16] }, () => {
  push('far', rect(0, 292, 800, 9, FAR))
  for (let i = 0; i < 12; i++) push('far', dot(range(10, 790), range(294, 298), 0.9, LIT, ` opacity='.75'`))
  water(300)
  glade(120, 301)
  ground('back', [[600, 500], [606, 340], [640, 318], [720, 314], [800, 312]], '#0b2537')
  for (const [x, w, h, peak] of [[600, 40, 34, 34], [650, 44, 40, 40], [760, 50, 36, 36]]) house('back', { x, base: 320, w, h, peak, kind: 'colonial', s: 0.8, wall: '#0a1f2e' })
  church('back', { cx: 708, base: 316, w: 40, h: 34, steeple: 120, s: 0.75 })
  tallShip('mid', { x: 196, y: 346, len: 270, s: 1.25, bob: 'bob1' })
  wharf('mid', { x1: 112, x2: 640, y: 360, t: 8, every: 24 })
  const lx = 128
  push('mid', rect(lx - 7, 336, 14, 24, '#d9e3ea') + rect(lx - 9, 334, 18, 3, ROOF) + glow(lx, 328, 20) + rect(lx - 4, 324, 8, 10, LIT) + poly([[lx - 6, 324], [lx, 317], [lx + 6, 324]], ROOF) + snowLine([[lx - 6, 324], [lx, 317], [lx + 6, 324]], 2))
  streak(lx, 372, 60)
  for (const x of [170, 520]) lamp('mid', { x, base: 360, h: 28, s: 0.8 })
  ground('mid', [[530, 500], [580, 410], [610, 366], [660, 350], [800, 346]])
  // Custom House
  const cx = 704
  let out = rect(624, 288, 160, 60, '#102f45') + rect(620, 284, 168, 5, TRIM, ` opacity='.75'`)
  for (let i = 0; i < 17; i++) out += rect(624 + i * 9.6, 276, 2.6, 8, TRIM, ` opacity='.6'`)
  out += line(622, 276, 786, 276, TRIM, 2, ` stroke-opacity='.75'`) + snowLine([[622, 276], [786, 276]], 2.4)
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) out += win(634 + c * 26 + (c > 2 ? 12 : 0), 294 + r * 24, 7, 12, 0.7)
  for (let i = 0; i < 4; i++) out += rect(cx - 21 + i * 13, 318, 3, 30, TRIM, ` opacity='.85'`)
  out += rect(cx - 26, 314, 52, 5, TRIM, ` opacity='.85'`) + snowLine([[cx - 26, 314], [cx + 26, 314]], 2)
  out += glow(cx, 338, 18) + rect(cx - 5, 330, 10, 18, LIT)
  out += rect(cx - 10, 252, 20, 24, '#163c55') + win(cx - 4, 257, 8, 12, 1)
  out += `<path d='M${cx - 12},252Q${cx},236 ${cx + 12},252Z' fill='${ROOF}'/>` + `<path d='M${cx - 12},251Q${cx},236 ${cx + 12},251' fill='none' stroke='${SNOW}' stroke-width='2.2'/>`
  out += `<path d='M${cx},242l-13,-5l6,-1l7,-6l7,6l6,1Z' fill='#e0b04f'/>` + glow(cx, 236, 14)
  push('mid', out)
})

// Peabody: the Civil War monument in Peabody Square, brick blocks with lit shopfronts, a steeple,
// and a tannery smokestack from the Leather City days
scene('peabody', { seed: 505, horizon: 330, moon: [140, 86, 17] }, () => {
  hill('far', { base: 300, amp: 14, color: FAR, seed: 51, snow: 0.22 })
  hill('far', { base: 320, amp: 10, color: '#103552', seed: 52, snow: 0.22 })
  mill('back', { x: 40, base: 360, w: 140, h: 70, floors: 3, stack: 170 })
  chimneySmoke('back', 68, 116, 1.4)
  church('back', { cx: 610, base: 330, w: 56, h: 52, steeple: 170, s: 0.9 })
  const blocks = [[170, 76, 86], [252, 70, 64], [328, 80, 96], [520, 70, 70], [596, 86, 88], [688, 112, 74]]
  for (const [x, w, h] of blocks) {
    let out = rect(x, 380 - h, w, h, pick(['#162c3d', '#1a2d3d', '#142a3a'])) + rect(x - 2, 380 - h - 4, w + 4, 5, ROOF) + snowLine([[x - 2, 380 - h - 4], [x + w + 2, 380 - h - 4]], 2.6)
    const floors = Math.floor((h - 30) / 20)
    for (let fl = 0; fl < floors; fl++) for (let c = 0; c < Math.floor(w / 18); c++) out += win(x + 7 + c * 18, 380 - h + 10 + fl * 20, 7, 11, 0.55)
    out += glow(x + w / 2, 368, w * 0.45) + rect(x + 5, 358, w - 10, 16, LIT, ` opacity='.9'`) + line(x + 3, 356, x + w - 3, 356, ROOF, 3)
    push('mid', out)
  }
  ground('front', [[0, 382], [400, 380], [800, 382]])
  push('front', `<path d='M0,420Q400,404 800,420' fill='none' stroke='#8eaac0' stroke-width='18' stroke-opacity='.55'/>`)
  push('front', `<ellipse cx='440' cy='452' rx='150' ry='22' fill='#c7d9e6'/>`)
  const mx = 440
  let m = rect(mx - 40, 436, 80, 12, '#5f7b90') + rect(mx - 30, 426, 60, 11, '#6a8599') + rect(mx - 16, 360, 32, 66, '#6a8599')
  m += rect(mx - 20, 356, 40, 6, '#7d97aa') + rect(mx - 9, 262, 18, 96, '#7d97aa') + rect(mx - 13, 258, 26, 5, '#8aa2b4')
  m += dot(mx, 236, 5, '#8aa2b4') + poly([[mx - 7, 258], [mx - 6, 242], [mx + 6, 242], [mx + 7, 258]], '#8aa2b4') + line(mx + 6, 244, mx + 12, 226, '#8aa2b4', 2.2)
  for (const [y, hw] of [[436, 40], [426, 30], [356, 20], [258, 13]]) m += snowLine([[mx - hw, y], [mx + hw, y]], 2.6)
  m += dot(mx, 232, 4, SNOW, ` opacity='.8'`)
  push('front', m)
  for (const x of [300, 580]) lamp('front', { x, base: 450, h: 76, s: 1.2 })
  for (const x of [60, 790]) lamp('front', { x, base: 486, h: 104, s: 1.5 })
  bareTree('front', { x: 140, base: 470, h: 150 })
  bareTree('front', { x: 700, base: 476, h: 160 })
  drifts('front', 470, 498, 4)
})

// Beverly: Cabot Street with the Cabot theatre's lit marquee and blade sign, and the bridge to
// Salem across the harbor
scene('beverly', { seed: 606, horizon: 318, moon: [650, 88, 17] }, () => {
  push('far', rect(330, 309, 470, 10, FAR))
  for (let i = 0; i < 10; i++) push('far', dot(range(340, 790), range(311, 316), 0.9, LIT, ` opacity='.8'`))
  water(318, 330)
  glade(650, 319)
  church('back', { cx: 120, base: 300, w: 50, h: 40, steeple: 150, s: 0.85 })
  house('back', { x: 200, base: 300, w: 60, h: 40, s: 0.9 })
  push('back', rect(0, 300, 340, 200, '#0b2537'))
  // The bridge to Salem, low across the harbor on its piers
  const by = 350
  let b = ''
  for (let px = 350; px < 800; px += 48) {
    b += rect(px, by + 8, 10, 22, '#0a2131')
    push('water', rect(px, by + 32, 10, 14, '#0a2436', ` opacity='.5'`))
  }
  b += rect(330, by, 470, 9, ROOF) + snowLine([[330, by], [800, by]], 2.6) + line(330, by - 8, 800, by - 8, '#2a4a62', 1.4)
  push('mid', b)
  for (let px = 380; px < 800; px += 70) {
    lamp('mid', { x: px, base: by, h: 30, s: 0.75 })
    streak(px, by + 34, 60, 0.8)
  }
  // Cabot Street: the theatre between shopfront blocks
  const tx = 120
  let t = rect(tx, 220, 150, 170, '#14293a') + rect(tx - 3, 216, 156, 6, ROOF) + snowLine([[tx - 3, 216], [tx + 153, 216]], 2.6)
  for (let c = 0; c < 5; c++) t += win(tx + 14 + c * 27, 238, 9, 16, 0.5) + win(tx + 14 + c * 27, 268, 9, 16, 0.5)
  t += glow(tx + 75, 330, 120) + rect(tx - 10, 300, 170, 26, '#ffe2a3') + rect(tx - 10, 296, 170, 5, ROOF) + snowLine([[tx - 10, 296], [tx + 160, 296]], 2.8)
  // Marquee and blade-sign bulbs in two sets, which chase when animated
  const bulb = (i) => ` class='c${(i % 2) + 1}'`
  for (let i = 0; i < 28; i++) t += dot(tx - 6 + i * 6, 303, 1.3, '#fff6d8', bulb(i)) + dot(tx - 6 + i * 6, 323, 1.3, '#fff6d8', bulb(i + 1))
  t += rect(tx + 4, 306, 142, 4, '#c98a3a', ` opacity='.55'`) + rect(tx + 4, 314, 120, 4, '#c98a3a', ` opacity='.55'`)
  t += rect(tx + 30, 336, 90, 54, LIT, ` opacity='.85'`) + line(tx + 75, 336, tx + 75, 390, ROOF, 2)
  const sx = tx + 118
  t += glow(sx + 9, 230, 50) + rect(sx, 168, 18, 126, '#0a1d2b') + snowLine([[sx, 168], [sx + 18, 168]], 2.4)
  for (let i = 0; i < 20; i++) t += dot(sx + 3.5, 174 + i * 6, 1.2, LIT, bulb(i)) + dot(sx + 14.5, 174 + i * 6, 1.2, LIT, bulb(i))
  for (let i = 0; i < 6; i++) t += rect(sx + 6, 178 + i * 19, 6, 12, '#ffe2a3', ` opacity='.9'`)
  push('mid', t)
  for (const [x, w, h] of [[0, 112, 140], [276, 64, 120]]) {
    let out = rect(x, 390 - h, w, h, '#162c3d') + rect(x - 2, 390 - h - 4, w + 4, 5, ROOF) + snowLine([[x - 2, 390 - h - 4], [x + w + 2, 390 - h - 4]], 2.6)
    for (let fl = 0; fl < 3; fl++) for (let c = 0; c < Math.floor(w / 20); c++) out += win(x + 8 + c * 20, 390 - h + 12 + fl * 24, 8, 13, 0.55)
    out += glow(x + w / 2, 376, w * 0.4) + rect(x + 6, 364, w - 12, 20, LIT, ` opacity='.85'`)
    push('mid', out)
  }
  ground('front', [[0, 392], [200, 392], [340, 396], [480, 430], [640, 446], [800, 444]])
  for (const x of [40, 300]) lamp('front', { x, base: 420, h: 84, s: 1.3 })
  drifts('front', 440, 495, 6)
  pine('front', { x: 560, base: 470, h: 80 })
  pine('front', { x: 610, base: 466, h: 60 })
})

// Danvers: the bandstand on the town common, the white church and colonials around it, and the
// Rebecca Nurse homestead's saltbox on its hill
scene('danvers', { seed: 707, horizon: 330, moon: [120, 80, 17] }, () => {
  const far = hill('far', { base: 296, amp: 18, color: FAR, seed: 71, snow: 0.3 })
  house('far', { x: 236, base: yAt(far, 256) + 6, w: 40, h: 22, kind: 'saltbox', s: 0.6, wall: '#0e2d44', lit: 0.8 })
  push('far', line(196, yAt(far, 196) + 4, 316, yAt(far, 316) + 4, '#2a4e6b', 1.4))
  hill('far', { base: 322, amp: 8, color: '#103552', seed: 72, snow: 0.22 })
  church('back', { cx: 620, base: 362, w: 84, h: 74, steeple: 190, wall: '#1d4867' })
  house('back', { x: 420, base: 352, w: 84, h: 50 })
  house('back', { x: 700, base: 360, w: 100, h: 52 })
  house('back', { x: 20, base: 356, w: 90, h: 48 })
  house('back', { x: 120, base: 350, w: 70, h: 36, kind: 'cape' })
  ground('mid', [[0, 372], [260, 364], [520, 368], [800, 374]])
  // The bandstand, strung with lights
  const cx = 300
  const fl = 400
  let b = rect(cx - 66, fl, 132, 14, ROOF) + snowLine([[cx - 66, fl], [cx + 66, fl]], 2.6)
  for (let i = 0; i < 12; i++) b += line(cx - 62 + i * 11, fl + 3, cx - 56 + i * 11, fl + 13, '#1f3d55', 1.2)
  b += glow(cx, fl - 30, 70)
  for (const px of [-58, -28, 0, 28, 58]) b += rect(cx + px - 2, fl - 58, 4, 58, '#1a3b55')
  b += line(cx - 58, fl - 18, cx + 58, fl - 18, '#1a3b55', 2)
  const roof = `M${cx - 78},${fl - 56}Q${cx - 50},${fl - 62} ${cx - 30},${fl - 84}L${cx},${fl - 112}L${cx + 30},${fl - 84}Q${cx + 50},${fl - 62} ${cx + 78},${fl - 56}Z`
  b += `<path d='${roof}' fill='${ROOF}'/>` + `<path d='M${cx - 78},${fl - 57}Q${cx - 50},${fl - 63} ${cx - 30},${fl - 85}L${cx},${fl - 113}L${cx + 30},${fl - 85}Q${cx + 50},${fl - 63} ${cx + 78},${fl - 57}' fill='none' stroke='${SNOW}' stroke-width='3' stroke-linejoin='round'/>`
  b += line(cx, fl - 112, cx, fl - 126, ROOF, 1.6) + dot(cx, fl - 128, 2.2, '#e0b04f')
  for (let i = 0; i <= 16; i++) {
    const px = cx - 76 + i * 9.5
    b += dot(px, fl - 52 + Math.sin((i / 16) * Math.PI * 4) * 2, 1.6, LIT, ` class='s${(i % 2) + 1}'`)
  }
  push('mid', b)
  push('front', `<path d='M180,500Q260,440 300,416Q360,440 520,500Z' fill='#d3e2ec' opacity='.6'/>`)
  for (const [x, base, h] of [[150, 430, 64], [450, 426, 58], [540, 450, 76]]) lamp('front', { x, base, h, s: 1.1 })
  bareTree('front', { x: 70, base: 470, h: 190 })
  bareTree('front', { x: 760, base: 476, h: 200 })
  bareTree('mid', { x: 470, base: 380, h: 110 })
  drifts('front', 440, 498, 6)
})

// Middleton: a red barn and silo with the farmhouse lights on, snowy fields rolling away, a frozen
// pond and a split-rail fence
scene('middleton', { seed: 808, horizon: 320, moon: [190, 96, 21] }, () => {
  const ridge = hill('far', { base: 300, amp: 20, color: FAR, seed: 81 })
  for (let x = 380; x < 800; x += range(14, 26)) pine('far', { x, base: yAt(ridge, x) + 4, h: range(16, 28), color: '#0b2a40' })
  hill('back', { base: 330, amp: 14, color: '#7d9cb5', seed: 82, snow: 0.7 })
  hill('back', { base: 352, amp: 10, color: '#93b0c6', seed: 83, snow: 0.8 })
  const bx = 430
  const base = 380
  let barn = rect(bx + 130, base - 112, 34, 112, '#2a3d4f')
  barn += `<path d='M${bx + 130},${base - 112}a17,14 0 0 1 34,0Z' fill='#3a5266'/>` + `<path d='M${bx + 130},${base - 113}a17,14 0 0 1 34,0' fill='none' stroke='${SNOW}' stroke-width='3'/>`
  for (const y of [base - 80, base - 46]) barn += line(bx + 130, y, bx + 164, y, '#1d2d3b', 2)
  push('mid', barn)
  house('mid', { x: bx, base, w: 124, h: 56, kind: 'gambrel', wall: '#4a2328', peak: 46, smoke: false, lit: 0 })
  let doors = rect(bx + 40, base - 40, 44, 40, '#3a1b20') + `<path d='M${bx + 40},${base - 40}L${bx + 84},${base}M${bx + 84},${base - 40}L${bx + 40},${base}' stroke='${TRIM}' stroke-width='1.6' stroke-opacity='.7'/>`
  doors += rect(bx + 40, base - 40, 44, 40, 'none', ` stroke='${TRIM}' stroke-width='1.6' stroke-opacity='.7'`) + glow(bx + 62, base - 66, 14) + rect(bx + 54, base - 72, 16, 12, LIT)
  push('mid', doors)
  const farmhouse = house('mid', { x: 616, base: 384, w: 110, h: 50, wall: '#1a3a52', lit: 0.85 })
  chimneySmoke('mid', ...farmhouse.chimneyTop)
  bareTree('mid', { x: 760, base: 386, h: 120 })
  ground('front', [[0, 404], [200, 392], [420, 398], [620, 406], [800, 400]])
  push('front', `<ellipse cx='180' cy='446' rx='130' ry='20' fill='#2b5574'/>` + `<ellipse cx='180' cy='446' rx='130' ry='20' fill='none' stroke='${SNOW}' stroke-width='2' stroke-opacity='.7'/>`)
  for (let y = 432; y < 464; y += 4) push('front', line(180 - (464 - y) * 0.9, y, 180 + (464 - y) * 0.6, y, MOON, 1.2, ` stroke-opacity='.3'`))
  for (const [x, h] of [[30, 120], [74, 90], [104, 70], [350, 64]]) pine('front', { x, base: 420, h })
  const fence = [[0, 470], [160, 474], [340, 466], [520, 470], [700, 462], [800, 464]]
  let fe = ''
  for (let x = 10; x < 800; x += 46) {
    const y = yAt(fence, x)
    fe += rect(x - 2, y - 30, 4, 34, ROOF) + snowLine([[x - 3, y - 30], [x + 3, y - 30]], 2.4)
  }
  for (const dy of [26, 14]) fe += `<path d='M${fence.map(([x, y]) => `${x},${y - dy}`).join('L')}' fill='none' stroke='${ROOF}' stroke-width='3'/>`
  fe += `<path d='M${fence.map(([x, y]) => `${x},${y - 28}`).join('L')}' fill='none' stroke='${SNOW}' stroke-width='1.6' stroke-opacity='.8'/>`
  push('front', fe)
  drifts('front', 478, 498, 4)
})

// Nahant: the causeway's lamps running out across the water to the rocky island and its houses,
// with Egg Rock offshore
scene('nahant', { seed: 909, horizon: 300, moon: [170, 96, 17] }, () => {
  push('far', poly([[80, 301], [92, 290], [108, 284], [126, 287], [140, 295], [150, 301]], FAR))
  water(300)
  glade(170, 301)
  // The island, close enough to make out its houses, a Victorian with a turret among them
  const isle = [[420, 500], [440, 352], [500, 318], [580, 302], [680, 296], [800, 292]]
  ground('back', isle, '#0c2a40')
  church('back', { cx: 716, base: 304, w: 44, h: 36, steeple: 110, s: 0.85 })
  for (const [x, w, h, kind] of [[500, 62, 38, 'colonial'], [574, 52, 30, 'cape'], [770, 60, 38, 'colonial']]) house('back', { x, base: yAt(isle, x + w / 2) + 8, w, h, kind, s: 1 })
  house('back', { x: 630, base: 306, w: 50, h: 46, kind: 'colonial', s: 1 })
  const vx = 662
  push('back', rect(vx, 236, 20, 72, '#0c283b') + poly([[vx - 3, 236], [vx + 10, 214], [vx + 23, 236]], ROOF) + snowLine([[vx - 3, 236], [vx + 10, 214], [vx + 23, 236]], 2.4) + win(vx + 5, 246, 10, 12, 1))
  ground('back', [[470, 500], [520, 408], [640, 384], [800, 376]])
  rocks('back', { x: 396, base: 430, w: 84, h: 30, fill: '#2b4d66' })
  rocks('back', { x: 450, base: 470, w: 60, h: 20, fill: '#2b4d66' })
  // The causeway, water on both sides, its lamps running out to the island
  push('mid', `<path d='M0,398L450,326L450,336L0,436Z' fill='#0e2a3e'/>` + `<path d='M0,398L450,326L450,330L0,410Z' fill='${ROOF}'/>` + snowLine([[0, 398], [450, 326]], 3.4))
  for (let i = 0; i < 9; i++) {
    const t = Math.pow(i / 8, 0.8)
    const x = 26 + t * 410
    const s = 1.3 - t * 0.95
    lamp('mid', { x, base: 398 - (x / 450) * 72, h: 70 * s, s })
    streak(x, 440 - (x / 450) * 100, 60 - t * 40, 1.1 - t * 0.7, `g${(i % 2) + 1}`)
  }
})

// Saugus: the Iron Works by the Saugus River, its waterwheel and furnace stack, with the First
// Period Iron Works House on the hill above
scene('saugus', { seed: 1010, horizon: 340, moon: [180, 84, 17] }, () => {
  hill('far', { base: 318, amp: 16, color: FAR, seed: 91 })
  // The hill behind the works, wooded, with the Iron Works House at the top
  // Drawn behind the river, which covers its foot
  const hillPts = [[330, 380], [440, 310], [560, 268], [660, 254], [800, 248]]
  ground('far', hillPts, '#0b2639')
  for (let x = 420; x < 800; x += range(14, 26)) if (x < 590 || x > 740) pine('far', { x, base: yAt(hillPts, x) + 8, h: range(26, 46) })
  house('far', { x: 616, base: 262, w: 104, h: 46, peak: 40, wall: '#123652', lit: 0.85 })
  for (const gx of [636, 676]) push('far', poly([[gx - 13, 216], [gx, 196], [gx + 13, 216]], ROOF) + snowLine([[gx - 13, 216], [gx, 196], [gx + 13, 216]], 2.4))
  // The Saugus River, wide and still, running down to the foreground
  water(340)
  glade(180, 341)
  ground('mid', [[380, 500], [420, 392], [500, 372], [640, 364], [800, 362]])
  // Blast furnace: the stone stack with the timber casting house against it
  push('mid', poly([[468, 380], [476, 236], [512, 236], [520, 380]], '#2a4256') + rect(470, 230, 48, 7, ROOF) + snowLine([[470, 230], [518, 230]], 2.6))
  for (let y = 250; y < 370; y += 16) push('mid', line(472 + (380 - y) * 0.05, y, 516 - (380 - y) * 0.05, y, '#22384b', 1.2))
  house('mid', { x: 410, base: 392, w: 76, h: 50, kind: 'cape', peak: 44, wall: '#173a55', smoke: false, lit: 0.7 })
  house('mid', { x: 656, base: 366, w: 136, h: 40, kind: 'cape', peak: 30, wall: '#173a55', lit: 0.7 })
  // The wheel at the water's edge, its wooden flume coming in over the top. It turns when
  // animated, so no snow sits on it
  const [wx, wy, r] = [590, 356, 50]
  const wood = '#3a566e'
  let wheel = `<circle cx='${wx}' cy='${wy}' r='${r}' fill='none' stroke='${wood}' stroke-width='7'/><circle cx='${wx}' cy='${wy}' r='${f(r * 0.64)}' fill='none' stroke='${wood}' stroke-width='3.5'/>`
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.2
    wheel += line(wx, wy, wx + Math.cos(a) * r, wy + Math.sin(a) * r, wood, 3)
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9
    wheel += line(wx + Math.cos(a) * r, wy + Math.sin(a) * r, wx + Math.cos(a) * (r + 9), wy + Math.sin(a) * (r + 9), wood, 5)
  }
  wheel += dot(wx, wy, 7, wood)
  push('mid', `<g class='spin' style='transform-origin:${wx}px ${wy}px'>${wheel}</g>`)
  push('mid', poly([[660, 286], [594, 298], [594, 305], [660, 293]], wood) + snowLine([[594, 298], [660, 286]], 2.6))
  push('water', `<ellipse cx='${wx}' cy='${wy + r + 18}' rx='${r * 0.9}' ry='8' fill='#06192a' opacity='.5'/>`)
  // The near bank, under snow
  ground('front', [[0, 404], [110, 396], [220, 418], [290, 500]])
  bareTree('front', { x: 60, base: 440, h: 170 })
  for (const [x, h] of [[140, 84], [176, 60], [20, 70]]) pine('front', { x, base: 430, h })
  drifts('front', 440, 498, 2)
})

// Revere: the pavilions along Revere Beach Boulevard running off toward the towers, the beach
// under snow, and the surf coming in
scene('revere', { seed: 1111, horizon: 290, moon: [600, 86, 17] }, () => {
  water(290)
  glade(600, 291)
  // The boulevard runs from the near left out toward the point; the towers stand behind it
  const near = [0, 418]
  const far = [700, 298]
  const along = (t) => [near[0] + t * (far[0] - near[0]), near[1] + t * (far[1] - near[1])]
  push('back', poly([[0, 300], [far[0], far[1]], [near[0], near[1]]], '#0b2537'))
  for (const [x, w, h, c] of [[20, 58, 230, '#0c283b'], [100, 50, 190, '#0e2c45'], [170, 46, 150, '#0e2c45'], [236, 40, 176, '#11324d'], [300, 36, 120, '#11324d'], [356, 32, 96, '#133652'], [420, 28, 70, '#133652']]) {
    highrise('back', { x, base: yAt([near, far], x + w / 2) - 4, w, h, color: c, lit: 0.35 })
  }
  // The beach under snow, from the seawall down to the surf
  push('mid', `<path d='M${near[0]},${near[1]}L${far[0]},${far[1]}Q600,360 470,430T380,500L0,500Z' fill='url(#snowfield)'/>`)
  // Lines of surf, which roll in one after another when animated
  for (const [i, [k, op]] of [[0, 0.85], [9, 0.5], [20, 0.32], [34, 0.2]].entries()) {
    push('water', `<path d='M${far[0] + k * 0.6},${far[1] + 1}Q${600 + k},${360 + k * 0.2} ${470 + k * 1.3},${430 + k * 0.3}T${380 + k * 1.6},500' fill='none' stroke='${SNOW}' stroke-width='${f(2.2 - k / 25)}' stroke-opacity='${op}' class='w${4 - i}'/>`)
  }
  push('mid', `<path d='M${near[0]},${near[1]}L${far[0]},${far[1]}' stroke='${ROOF}' stroke-width='7'/>` + snowLine([[near[0], near[1] - 3], [far[0], far[1] - 3]], 2.6))
  // Pavilions, farthest first so the near ones overlap them
  for (const t of [0.82, 0.62, 0.4, 0.14]) {
    const [x, base] = along(t)
    const s = 1.5 - t * 1.25
    const w = 110 * s
    const ph = 46 * s
    let p = glow(x, base - ph + 8 * s, w * 0.5)
    for (const px of [-0.42, -0.14, 0.14, 0.42]) p += rect(x + px * w - 1.5 * s, base - ph, 3 * s, ph, '#1a3b55')
    p += line(x - w * 0.45, base - 10 * s, x + w * 0.45, base - 10 * s, '#1a3b55', 2 * s)
    const top = base - ph
    const roof = [[x - w * 0.56, top], [x - w * 0.22, top - w * 0.3], [x + w * 0.22, top - w * 0.3], [x + w * 0.56, top]]
    p += `<path d='M${f(x - w * 0.56)},${f(top)}Q${f(x - w * 0.36)},${f(top - 4 * s)} ${f(x - w * 0.22)},${f(top - w * 0.3)}L${f(x + w * 0.22)},${f(top - w * 0.3)}Q${f(x + w * 0.36)},${f(top - 4 * s)} ${f(x + w * 0.56)},${f(top)}Z' fill='${ROOF}'/>`
    p += snowLine(roof, 2.8 * s) + line(x, top - w * 0.3, x, top - w * 0.3 - 10 * s, ROOF, 1.4 * s) + dot(x, top - 6 * s, 2.4 * s, LIT)
    push('mid', p)
  }
  for (const t of [0.92, 0.72, 0.51, 0.28, 0.03]) {
    const [x, base] = along(t)
    const s = 1.5 - t * 1.25
    lamp('mid', { x, base, h: 56 * s, s })
  }
  drifts('mid', 440, 495, 4, 0, 300)
})
