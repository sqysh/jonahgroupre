'use client'

import { useEffect, useRef } from 'react'
import { SnowLevel } from '@/stores/appStore'
import type { SqyshShed } from '@/components/sqysh/SqyshMascot'

// vx/vy: a toss on top of the fall (snow brushed off a drift), fading out. free: seconds before it can land again
type Flake = { x: number; y: number; r: number; alpha: number; phase: number; sway: number; vx: number; vy: number; free: number }

// density is flakes per 1280×800 of screen, so phones get fewer. fall scales the
// drop speed; wind and gust are sideways px per second.
const LEVELS: Record<SnowLevel, { density: number; fall: number; wind: number; gust: number }> = {
  flurries: { density: 45, fall: 0.6, wind: 8, gust: 12 },
  snow: { density: 150, fall: 1, wind: 20, gust: 35 },
  storm: { density: 480, fall: 2.4, wind: 170, gust: 140 }
}

const MIN_RADIUS = 0.8
const MAX_RADIUS = 4.5

// How fast snow builds on Sqysh's head, as a share of a full head (when he wipes it
// off): steadily per second while it falls, more in heavier snow, plus a little for
// each flake that lands on him. Fills in about 10s of storm, 30s of snow, 2 minutes of flurries
const HEAD_FILL: Record<SnowLevel, number> = { flurries: 0.008, snow: 0.03, storm: 0.06 }
const HEAD_FILL_PER_RADIUS = 0.012

// Brushing a drift with the pointer knocks snow off within this many px of it
const BRUSH_RADIUS = 16
// Flakes this close to the mouse cursor are pushed out of its way and caught in its wake
const CURSOR_REACH = 110

// One soft flake drawn once and stamped for every flake. White snow vanishes on
// white sections, so light mode uses icy blue flakes and dark mode white ones.
function makeSprite(core: string, edge: string) {
  const size = 32
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = size
  const ctx = sprite.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, `rgba(${core}, 1)`)
  g.addColorStop(0.45, `rgba(${core}, 0.9)`)
  g.addColorStop(1, `rgba(${edge}, 0)`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return sprite
}

function spawn(width: number, top: number, bottom: number): Flake {
  // Mostly small, distant flakes with a few big near ones
  const r = MIN_RADIUS + Math.random() ** 2 * (MAX_RADIUS - MIN_RADIUS)
  return {
    x: Math.random() * width,
    y: top + Math.random() * (bottom - top),
    r,
    alpha: 0.45 + (r / MAX_RADIUS) * 0.55,
    phase: Math.random() * Math.PI * 2,
    sway: 8 + Math.random() * 18,
    vx: 0,
    vy: 0,
    free: 0
  }
}

// ─── Drifts ──────────────────────────────────────────────────────────────────
// Flakes that hit the top of a surface stay there. Surfaces are the elements wearing
// <Icicles />, so drifts build up on their snow caps. Each keeps a snow height per
// 4px column. New snow lands in uneven clumps, slides off columns steeper than that
// spot can hold (it varies along the drift, so it settles lumpy rather than into
// smooth mounds), and the ends round over the element's edges in a little lip.
// A drift is drawn into its own canvas inside its element (.snow-drift, rendered by
// <Icicles />), so the browser scrolls it with the element instead of this fixed
// layer chasing it a frame behind, and it's only redrawn when the snow changes.

type Drift = {
  /** The element the snow sits on */
  el: HTMLElement
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  /** Nearest ancestor that clips overflow (a carousel): flakes can't land on a hidden part */
  clip: HTMLElement | null
  /** CSS width of the element (the canvas is OVER wider on each side) and screen density it was sized for */
  w: number
  dpr: number
  cols: Float32Array
  /** How deep each column can get: an uneven profile, so a full drift has peaks and dips rather than a flat top */
  caps: Float32Array
  /** How steep each column can stand, relative to SLOPE */
  grain: Float32Array
  /** Small bumps added to the drawn surface, so it isn't perfectly smooth */
  texture: Float32Array
  /** A few glints on the surface: column, how far down from the top, size */
  glints: { col: number; down: number; r: number }[]
  max: number
  /** The drift's own unevenness, kept when it's resized or its depth limit changes */
  waves: number[]
  /** Frames left to keep settling after the last landing */
  settling: number
  dirty: boolean
}

const COL = 4
// Share of flakes crossing a surface that settle on it rather than falling past
const LAND_CHANCE = 0.7
// Snow added under a landing flake, per pixel of its radius
const DEPOSIT = 1.25
// Typical steepest a drift can stand: height difference between neighbouring columns
const SLOPE = 0.9
// Drifts sit on the icicles' snow cap, just above the element's edge
const BASE = 2
// The cap's top edge is wavy and dips below BASE, so under built-up snow the drift
// reaches this far down into the cap, leaving no sliver of background between them
const TUCK = 4
const MAX_DEPTH = 16
// How far the canvas reaches past each side of the element, for the drift's lip
const OVER = 4
// The drift canvas starts this far above the element's top edge and is this tall;
// matches .snow-drift in globals.css
const DRIFT_ABOVE = 20
const DRIFT_HEIGHT = 24

// Kept between snowfalls, so stopping motion leaves the drifts where they are and
// starting it again carries on from them. Entries go when their element leaves the page
const drifts = new Map<HTMLCanvasElement, Drift>()

function clippingAncestor(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).overflowX !== 'visible') return p
  }
  return null
}

const maxDepth = (el: HTMLElement) => Math.min(MAX_DEPTH, Math.max(4, el.offsetWidth * 0.04))

// Three layers of unevenness per drift: broad swells, mid lumps, small ripples
const randomWaves = () => [
  (Math.PI * 2) / (30 + Math.random() * 40),
  Math.random() * Math.PI * 2,
  (Math.PI * 2) / (9 + Math.random() * 10),
  Math.random() * Math.PI * 2,
  (Math.PI * 2) / (3 + Math.random() * 3),
  Math.random() * Math.PI * 2
]

// Each column's depth limit from the drift's layered waves, between about a third
// and all of its max. Toward the ends it rounds down to a lip a third as deep, so the
// snow curls over the element's edges instead of ending in a cliff or a thin taper
function shapeCaps(d: Drift) {
  const [f1, p1, f2, p2, f3, p3] = d.waves
  const n = d.cols.length
  d.caps = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const swell = Math.sin(i * f1 + p1) * 0.5 + Math.sin(i * f2 + p2) * 0.32 + Math.sin(i * f3 + p3) * 0.18
    const profile = 0.35 + 0.65 * (0.5 + 0.5 * swell)
    const fromEnd = Math.min(i, n - 1 - i)
    const lip = 0.33 + 0.67 * Math.sqrt(Math.min(1, fromEnd / 7))
    d.caps[i] = d.max * profile * lip
  }
}

// Per-column steepness and surface bumps, made once per drift (and again if it's resized)
function shapeGrain(d: Drift) {
  const n = d.cols.length
  d.grain = new Float32Array(n)
  d.texture = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    d.grain[i] = 0.6 + Math.random() * 1.1
    d.texture[i] = (Math.random() - 0.5) * 1.3
  }
  d.glints = Array.from({ length: Math.max(1, Math.round(n / 14)) }, () => ({
    col: Math.floor(Math.random() * n),
    down: 0.15 + Math.random() * 0.5,
    r: 0.5 + Math.random() * 0.5
  }))
}

// A flake lands as an uneven clump: random spread and weight
function deposit(d: Drift, column: number, radius: number) {
  const spread = 2 + Math.floor(Math.random() * 3)
  const amount = radius * DEPOSIT * (0.6 + Math.random() * 0.8)
  for (let k = -spread; k <= spread; k++) {
    const i = column + k
    if (i < 0 || i >= d.cols.length) continue
    const falloff = 1 - Math.abs(k) / (spread + 1)
    d.cols[i] = Math.min(d.caps[i], d.cols[i] + amount * falloff * (0.7 + Math.random() * 0.6))
  }
  d.settling = 90
}

function settle(d: Drift) {
  const h = d.cols
  for (let i = 0; i < h.length - 1; i++) {
    const diff = h[i] - h[i + 1]
    const hold = SLOPE * (diff > 0 ? d.grain[i] : d.grain[i + 1])
    if (Math.abs(diff) <= hold) continue
    const move = ((Math.abs(diff) - hold) / 2) * Math.sign(diff)
    h[i] -= move
    h[i + 1] += move
  }
  for (let i = 0; i < h.length; i++) h[i] = Math.min(h[i], d.caps[i])
  d.settling--
}

function drawDrift(d: Drift, dark: boolean) {
  const { ctx, w, cols: h } = d
  ctx.setTransform(d.dpr, 0, 0, d.dpr, 0, 0)
  ctx.clearRect(0, 0, w + OVER * 2, DRIFT_HEIGHT)
  let deepest = 0
  for (let i = 0; i < h.length; i++) if (h[i] > deepest) deepest = h[i]
  if (deepest < 0.4 || w < 10) return

  // The snow's floor, just above the element's top edge; x is from the element's left edge
  const base = DRIFT_ABOVE - BASE
  const step = w / h.length
  const n = h.length
  // Surface height of a column, with its bumps showing only once there's snow to bump
  const top = (i: number) => base - h[i] - d.texture[i] * Math.min(1, h[i] / 3)

  // One line over the column tops, starting and ending in a lip that curls over the
  // element's edges as the ends fill in: stroked it's the outline...
  const lipL = Math.min(OVER, h[0] * 0.8)
  const lipR = Math.min(OVER, h[n - 1] * 0.8)
  const surface = new Path2D()
  surface.moveTo(OVER - lipL, base + Math.min(2, lipL * 0.5))
  let px = OVER - lipL * 0.4
  let py = base - h[0] * 0.7
  surface.lineTo(px, py)
  for (let i = 0; i < n; i++) {
    const x = OVER + (i + 0.5) * step
    const y = top(i)
    surface.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2)
    px = x
    py = y
  }
  surface.quadraticCurveTo(px, py, OVER + w + lipR * 0.4, base - h[n - 1] * 0.7)
  surface.lineTo(OVER + w + lipR, base + Math.min(2, lipR * 0.5))

  // ...and closed along a bottom edge tucked into the cap under the snow, it's the drift
  const body = new Path2D(surface)
  for (let i = n - 1; i >= 0; i--) {
    body.lineTo(OVER + (i + 0.5) * step, base + TUCK * Math.min(1, h[i] / 1.5))
  }
  body.closePath()

  // Bright on top, a cool shadow low down where it meets the cap (so it reads as snow
  // on a white page), then white again where it blends into the cap
  const shade = ctx.createLinearGradient(0, base - deepest, 0, base + TUCK)
  const low = deepest / (deepest + TUCK)
  shade.addColorStop(0, '#ffffff')
  shade.addColorStop(low * 0.55, dark ? '#f4fafd' : '#eef6fb')
  shade.addColorStop(low, dark ? '#d9ebf5' : '#c2dbe9')
  shade.addColorStop(1, '#ffffff')
  ctx.fillStyle = shade
  ctx.fill(body)
  ctx.strokeStyle = dark ? 'rgba(120, 170, 200, 0.4)' : 'rgba(90, 140, 175, 0.55)'
  ctx.lineWidth = 0.6
  ctx.stroke(surface)

  // A few glints where the snow is deep enough to catch the light
  ctx.fillStyle = dark ? 'rgba(255, 255, 255, 0.95)' : 'rgba(120, 175, 210, 0.7)'
  for (const g of d.glints) {
    if (h[g.col] < 3) continue
    ctx.beginPath()
    ctx.arc(OVER + (g.col + 0.5) * step, top(g.col) + h[g.col] * g.down, g.r, 0, Math.PI * 2)
    ctx.fill()
  }
}

export default function Snowfall({ level }: { level: SnowLevel }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const levelRef = useRef(level)

  useEffect(() => {
    levelRef.current = level
  }, [level])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const lightSprite = makeSprite('150, 200, 230', '150, 200, 230')
    const darkSprite = makeSprite('255, 255, 255', '200, 230, 245')
    const root = document.documentElement
    const flakes: Flake[] = []
    let width = 0
    let height = 0
    let raf = 0
    let last = performance.now()
    let lastScan = -Infinity
    // Theme the drifts were last drawn for; null redraws them all on the first frame
    let drawnDark: boolean | null = null
    // Sqysh, when he's on the page: snow landing on his head is his to pile up and wipe off
    let catcher: SVGSVGElement | null = null
    // Steady build-up on his head, sent in small batches rather than every frame
    let headPending = 0
    let headSentAt = 0
    // Where the pointer is and how fast it's moving, for brushing snow off drifts and,
    // with a mouse, blowing flakes around (a finger dragging on a phone is a scroll)
    const pointer = { x: -1e4, y: -1e4, vx: 0, vy: 0, at: 0, mouse: false }
    const onPointer = (e: PointerEvent) => {
      const now = performance.now()
      const gap = (now - pointer.at) / 1000
      if (pointer.at && gap < 0.1) {
        pointer.vx = (e.clientX - pointer.x) / Math.max(gap, 0.008)
        pointer.vy = (e.clientY - pointer.y) / Math.max(gap, 0.008)
      } else {
        pointer.vx = pointer.vy = 0
      }
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.at = now
      pointer.mouse = e.pointerType === 'mouse'
    }

    // Picks up surfaces as pages change; a resized one keeps the snow that still fits
    const scan = () => {
      catcher = document.querySelector<SVGSVGElement>('[data-snow-catcher]')
      const seen = new Set<HTMLCanvasElement>()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      for (const canvas of document.querySelectorAll<HTMLCanvasElement>('canvas.snow-drift')) {
        const el = canvas.parentElement
        const ctx = canvas.getContext('2d')
        if (!el || !ctx) continue
        seen.add(canvas)
        const w = canvas.clientWidth - OVER * 2
        const n = Math.max(3, Math.round(w / COL))
        let d = drifts.get(canvas)
        if (!d) {
          d = {
            el,
            canvas,
            ctx,
            clip: clippingAncestor(el),
            w: 0,
            dpr: 0,
            cols: new Float32Array(n),
            // Shaped below, once the room above it is known
            caps: new Float32Array(0),
            grain: new Float32Array(0),
            texture: new Float32Array(0),
            glints: [],
            max: maxDepth(el),
            waves: randomWaves(),
            settling: 0,
            dirty: true
          }
          drifts.set(canvas, d)
        } else if (d.cols.length !== n) {
          const cols = new Float32Array(n)
          cols.set(d.cols.subarray(0, n))
          d.cols = cols
        }
        // The canvas's pixels follow its CSS width and the screen's density
        if (d.w !== w || d.dpr !== dpr) {
          canvas.width = Math.round((w + OVER * 2) * dpr)
          canvas.height = Math.round(DRIFT_HEIGHT * dpr)
          d.w = w
          d.dpr = dpr
          d.dirty = true
        }
      }
      for (const canvas of drifts.keys()) if (!seen.has(canvas)) drifts.delete(canvas)

      // A drift never grows into whatever sits just above it, like the row of cards above in a grid
      const rects = new Map([...drifts.values()].map((d) => [d.el, d.el.getBoundingClientRect()]))
      for (const d of drifts.values()) {
        const r = rects.get(d.el)!
        let room = Infinity
        for (const [el, other] of rects) {
          if (el === d.el || other.bottom > r.top + 1 || other.right <= r.left || other.left >= r.right) continue
          room = Math.min(room, r.top - other.bottom)
        }
        const max = Math.max(2, Math.min(maxDepth(d.el), room - 3))
        if (d.grain.length !== d.cols.length) shapeGrain(d)
        if (max !== d.max || d.caps.length !== d.cols.length) {
          d.max = max
          shapeCaps(d)
          d.settling = 90
        }
      }
    }
    // Eased toward the chosen level so a storm builds and dies down instead of snapping
    const current = { ...LEVELS[levelRef.current] }

    const targetCount = () => {
      const area = Math.min(Math.max((width * height) / (1280 * 800), 0.3), 1.6)
      return Math.round(LEVELS[levelRef.current].density * area)
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = document.documentElement.clientWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    // Start part-filled, with the rest already on its way down from above
    for (let i = targetCount(); i > 0; i--) flakes.push(spawn(width, -height * 0.5, height))

    const frame = (now: number) => {
      // Clamped so a background tab doesn't teleport every flake when it returns
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const t = now / 1000

      const target = LEVELS[levelRef.current]
      const ease = Math.min(dt * 1.5, 1)
      current.fall += (target.fall - current.fall) * ease
      current.wind += (target.wind - current.wind) * ease
      current.gust += (target.gust - current.gust) * ease
      const wind = current.wind + current.gust * (Math.sin(t * 0.4) * 0.6 + Math.sin(t * 1.1 + 1.3) * 0.4)

      // Heavier snow rolls in from above the top edge
      const want = targetCount()
      while (flakes.length < want) flakes.push(spawn(width, -height * 0.6, -10))

      if (t - lastScan > 1) {
        scan()
        lastScan = t
      }

      const dark = root.classList.contains('dark')
      const sprite = dark ? darkSprite : lightSprite
      ctx.clearRect(0, 0, width, height)

      // Drifts settle and redraw only when their snow changed (or the theme did);
      // those on screen are where flakes can land this frame
      const restyle = dark !== drawnDark
      drawnDark = dark
      const surfaces: { d: Drift; rect: DOMRect; left: number; right: number }[] = []
      for (const d of drifts.values()) {
        if (d.settling > 0) {
          settle(d)
          d.dirty = true
        }
        if (d.dirty || restyle) {
          drawDrift(d, dark)
          d.dirty = false
        }
        const rect = d.el.getBoundingClientRect()
        // The drift sits above the element's top edge, so that edge decides whether it's in view
        if (rect.width < 10 || rect.top < 0 || rect.top - d.max > height) continue
        const clip = d.clip?.getBoundingClientRect()
        const left = Math.max(rect.left, clip ? clip.left : 0)
        const right = Math.min(rect.right, clip ? clip.right : width)
        if (right - left < 4) continue
        surfaces.push({ d, rect, left, right })
      }

      // A pointer sweeping through a drift scoops the snow out where it passes and tosses
      // it up in a little puff the way it was moving
      if (now - pointer.at < 80 && Math.hypot(pointer.vx, pointer.vy) > 40) {
        for (const { d, rect } of surfaces) {
          if (pointer.x < rect.left - OVER || pointer.x > rect.right + OVER) continue
          if (pointer.y < rect.top - BASE - d.max - 8 || pointer.y > rect.top + 10) continue
          const n = d.cols.length
          const step = rect.width / n
          let removed = 0
          for (let i = 0; i < n; i++) {
            const dist = Math.abs(rect.left + (i + 0.5) * step - pointer.x)
            if (dist >= BRUSH_RADIUS || d.cols[i] <= 0) continue
            const take = d.cols[i] * (1 - dist / BRUSH_RADIUS) * 0.85
            d.cols[i] -= take
            removed += take
          }
          if (removed < 0.5) continue
          d.dirty = true
          for (let k = Math.min(14, Math.round(removed / 2)); k > 0; k--) {
            const f = spawn(width, rect.top - BASE - 6, rect.top - BASE)
            f.x = pointer.x + (Math.random() - 0.5) * BRUSH_RADIUS * 2
            f.vx = pointer.vx * 0.25 + (Math.random() - 0.5) * 80
            f.vy = -40 - Math.random() * 90
            f.free = 0.7
            flakes.push(f)
          }
        }
      }

      // Sqysh's screen position and px per unit of his 240×258 drawing
      const sqysh = catcher?.isConnected ? catcher.getBoundingClientRect() : null
      const head = sqysh && sqysh.width > 0 ? { left: sqysh.left, top: sqysh.top, sx: sqysh.width / 240, sy: sqysh.height / 258 } : null
      if (head) {
        headPending += HEAD_FILL[levelRef.current] * dt
        if (t - headSentAt > 0.3) {
          window.dispatchEvent(new CustomEvent('sqysh-snow', { detail: headPending }))
          headPending = 0
          headSentAt = t
        }
      }

      // The cursor's pull lasts a couple of seconds after it stops; its wake only while it moves
      const cursor = pointer.mouse && now - pointer.at < 2000 ? pointer : null
      const sweeping = now - pointer.at < 60

      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i]
        const prevY = f.y
        // Near (bigger) flakes fall and drift faster than distant ones
        const depth = f.r / MAX_RADIUS
        f.y += (25 + depth * 55) * current.fall * dt
        f.x += (wind * (0.4 + depth * 0.6) + Math.sin(t * 1.2 + f.phase) * f.sway) * dt
        if (f.vx || f.vy) {
          f.x += f.vx * dt
          f.y += f.vy * dt
          const fade = Math.max(0, 1 - 3 * dt)
          f.vx = Math.abs(f.vx) < 1 ? 0 : f.vx * fade
          f.vy = Math.abs(f.vy) < 1 ? 0 : f.vy * fade
        }
        if (f.free > 0) f.free -= dt
        if (cursor) {
          const dx = f.x - cursor.x
          const dy = f.y - cursor.y
          const d2 = dx * dx + dy * dy
          if (d2 < CURSOR_REACH * CURSOR_REACH) {
            const d = Math.sqrt(d2) || 1
            const near = 1 - d / CURSOR_REACH
            const push = near * near * 520 * dt
            f.x += (dx / d) * push
            f.y += (dy / d) * push * 0.6
            if (sweeping) {
              f.vx = Math.max(-400, Math.min(400, f.vx + cursor.vx * near * 0.08))
              f.vy = Math.max(-400, Math.min(400, f.vy + cursor.vy * near * 0.05))
            }
          }
        }

        // Crossing a drift's surface this frame: most flakes settle, the rest fall past
        let landed = false
        for (const s of f.free > 0 ? [] : surfaces) {
          if (f.x < s.left || f.x >= s.right) continue
          const n = s.d.cols.length
          const column = Math.min(n - 1, Math.max(0, Math.floor(((f.x - s.rect.left) / s.rect.width) * n)))
          const top = s.rect.top - BASE - s.d.cols[column]
          if (prevY < top && f.y >= top) {
            if (Math.random() < LAND_CHANCE) {
              deposit(s.d, column, f.r)
              landed = true
            }
            break
          }
        }

        // His crown is close to the top of an ellipse in his drawing: centre (120, 100), 90 across, 70 up
        if (!landed && head && f.free <= 0) {
          const u = ((f.x - head.left) / head.sx - 120) / 90
          if (Math.abs(u) < 0.93) {
            const crown = head.top + (100 - 70 * Math.sqrt(1 - u * u)) * head.sy
            if (prevY < crown && f.y >= crown && Math.random() < 0.85) {
              window.dispatchEvent(new CustomEvent('sqysh-snow', { detail: f.r * HEAD_FILL_PER_RADIUS }))
              landed = true
            }
          }
        }

        if (landed || f.y > height + 10) {
          // Lighter snow thins out as flakes land rather than vanishing mid-air
          if (flakes.length > want) {
            flakes[i] = flakes[flakes.length - 1]
            flakes.pop()
            continue
          }
          f.y = -10
          f.x = Math.random() * width
        }
        if (f.x > width + 10) f.x -= width + 20
        else if (f.x < -10) f.x += width + 20

        const size = f.r * 2.6
        ctx.globalAlpha = f.alpha
        ctx.drawImage(sprite, f.x - size / 2, f.y - size / 2, size, size)
      }

      raf = requestAnimationFrame(frame)
    }

    // What Sqysh wipes off his head tumbles down beside him
    const onShed = (e: Event) => {
      const { x, y, width: w, amount } = (e as CustomEvent<SqyshShed>).detail
      for (let i = Math.round(6 + amount * 24); i > 0; i--) {
        const f = spawn(width, y - 6, y + 6)
        f.x = x + Math.random() * w
        flakes.push(f)
      }
    }

    raf = requestAnimationFrame(frame)
    window.addEventListener('resize', resize)
    window.addEventListener('sqysh-snow-shed', onShed)
    window.addEventListener('pointermove', onPointer, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onPointer)
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('sqysh-snow-shed', onShed)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 w-full h-full print:hidden"
    />
  )
}
