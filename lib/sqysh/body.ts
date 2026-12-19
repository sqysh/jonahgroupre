import { clamp, lerp, type Pt } from './math'
import { K_MUL } from './spring'

// ─── Body ─────────────────────────────────────────────────────────────────────
// A ring of spring points sampled from the dome. Squash pivots from the floor;
// points near the crown are softer, so the top lags and jiggles while the base
// stays planted. Geometry is in the original mascot's 240×258 space.

// The dome from SqyshMark, as its five cubic segments
const DOME: [Pt, Pt, Pt, Pt][] = [
  [
    { x: 30, y: 100 },
    { x: 30, y: 50 },
    { x: 70, y: 30 },
    { x: 120, y: 30 }
  ],
  [
    { x: 120, y: 30 },
    { x: 170, y: 30 },
    { x: 210, y: 50 },
    { x: 210, y: 100 }
  ],
  [
    { x: 210, y: 100 },
    { x: 210, y: 128 },
    { x: 206, y: 152 },
    { x: 197, y: 170 }
  ],
  [
    { x: 197, y: 170 },
    { x: 150, y: 184 },
    { x: 90, y: 184 },
    { x: 43, y: 170 }
  ],
  [
    { x: 43, y: 170 },
    { x: 34, y: 152 },
    { x: 30, y: 128 },
    { x: 30, y: 100 }
  ]
]

const cubicAt = ([a, b, c, d]: [Pt, Pt, Pt, Pt], t: number): Pt => {
  const u = 1 - t
  return {
    x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
    y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y
  }
}

// N points evenly spaced along the outline's arc length
const sampleDome = (n: number): Pt[] => {
  const fine: Pt[] = []
  DOME.forEach((seg) => {
    for (let i = 0; i < 80; i++) fine.push(cubicAt(seg, i / 80))
  })
  const cum = [0]
  for (let i = 1; i <= fine.length; i++) {
    const a = fine[i - 1],
      b = fine[i % fine.length]
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y))
  }
  const total = cum[cum.length - 1]
  const out: Pt[] = []
  let j = 0
  for (let i = 0; i < n; i++) {
    const s = (total * i) / n
    while (cum[j + 1] < s) j++
    const a = fine[j],
      b = fine[(j + 1) % fine.length]
    const w = (s - cum[j]) / (cum[j + 1] - cum[j] || 1)
    out.push({ x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w) })
  }
  return out
}

export const PIVOT: Pt = { x: 120, y: 182 }
const N = 32

export type BodyPoint = Pt & { vx: number; vy: number; h: number }
export type Box = { minX: number; maxX: number; minY: number; maxY: number }
export type Body = {
  rest: Pt[] // relative to PIVOT
  pts: BodyPoint[]
  restBox: { minX: number; minY: number; w: number; h: number }
}

export const createBody = (): Body => {
  const rest = sampleDome(N).map((p) => ({ x: p.x - PIVOT.x, y: p.y - PIVOT.y }))
  const topY = Math.min(...rest.map((r) => r.y))
  const pts = rest.map((r) => ({
    x: PIVOT.x + r.x,
    y: PIVOT.y + r.y,
    vx: 0,
    vy: 0,
    h: clamp(r.y / topY, 0, 1) // 0 at the base … 1 at the crown
  }))
  const { minX, maxX, minY, maxY } = bodyBox(pts)
  return { rest, pts, restBox: { minX, minY, w: maxX - minX, h: maxY - minY } }
}

// One step: each point springs toward the rest shape squashed by (sx, sy),
// turned by (cos, sin) and placed at (ox, oy)
export const stepBody = (
  body: Body,
  h: number,
  o: { sx: number; sy: number; cos: number; sin: number; ox: number; oy: number; zMul: number }
) => {
  const zb = 0.32 * o.zMul
  for (let j = 0; j < body.pts.length; j++) {
    const p = body.pts[j],
      r = body.rest[j]
    const rx = r.x * o.sx,
      ry = r.y * o.sy
    const tx = o.ox + rx * o.cos - ry * o.sin,
      ty = o.oy + rx * o.sin + ry * o.cos
    const k = lerp(420, 230, p.h) * K_MUL
    const c = 2 * zb * Math.sqrt(k)
    p.vx += (k * (tx - p.x) - c * p.vx) * h
    p.vy += (k * (ty - p.y) - c * p.vy) * h
    p.x += p.vx * h
    p.y += p.vy * h
  }
}

export const bodyBox = (pts: Pt[]): Box => {
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity
  for (const p of pts) {
    if (p.x < minX) minX = p.x
    if (p.x > maxX) maxX = p.x
    if (p.y < minY) minY = p.y
    if (p.y > maxY) maxY = p.y
  }
  return { minX, maxX, minY, maxY }
}

// Pin a rest-space point to the two nearest body points, so it rides the
// jelly: a blend of those points plus its rest offset, squashed with the body
export type Pin = { ia: number; ib: number; w: number; off: Pt }

export const pinTo = (pts: Pt[], q: Pt): Pin => {
  const [A, B] = pts
    .map((p, i) => ({ p, i }))
    .sort((a, b) => Math.hypot(a.p.x - q.x, a.p.y - q.y) - Math.hypot(b.p.x - q.x, b.p.y - q.y))
    .slice(0, 2)
  const da = Math.hypot(A.p.x - q.x, A.p.y - q.y),
    db = Math.hypot(B.p.x - q.x, B.p.y - q.y)
  const w = da / (da + db || 1)
  return { ia: A.i, ib: B.i, w, off: { x: q.x - lerp(A.p.x, B.p.x, w), y: q.y - lerp(A.p.y, B.p.y, w) } }
}

export const pinPos = (pts: Pt[], pin: Pin, sx: number, sy: number, cos: number, sin: number): Pt => {
  const A = pts[pin.ia],
    B = pts[pin.ib]
  const ux = pin.off.x * sx,
    uy = pin.off.y * sy
  return { x: lerp(A.x, B.x, pin.w) + ux * cos - uy * sin, y: lerp(A.y, B.y, pin.w) + ux * sin + uy * cos }
}
