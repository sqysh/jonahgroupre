import { bodyBox, createBody, PIVOT, pinPos, stepBody } from './body'
import { createFace, faceAttrs } from './face'
import { clamp, closedSmooth, f1, openSmooth, rad, type Pt } from './math'
import { applyFrame, placeTentacle, type Frame, type RigEls } from './render'
import { spring, stepSpring, Z_MUL } from './spring'
import { createTents, stepTentacle, tentacleD, tentSprings, type Tent, type TentId } from './tentacle'

// ─── Sqysh rig ────────────────────────────────────────────────────────────────
// Spring physics for the mascot, framework-free: a jelly body (body.ts),
// tentacles that trail and overshoot (tentacle.ts), and a face that squashes
// with him (face.ts). Moves (moves.ts) only set targets here — the springs do
// the in-betweening, which is why eyes react first, the body follows and the
// tentacles settle last. render.ts writes frames into the SVG. Creating a rig
// touches no DOM, so REST_FRAME renders identically on the server.

type Limb = { base?: number; curl?: number; len?: number; thick?: number; bulge?: number; tone?: number }

export const createRig = ({ reduced = false }: { reduced?: boolean } = {}) => {
  // Reduced motion: same poses, no overshoot or jiggle
  const zMul = reduced ? 2.5 : Z_MUL
  const body = createBody()
  const tents = createTents(body.pts)
  const T = Object.fromEntries(tents.map((t) => [t.id, t])) as Record<TentId, Tent>
  const face = createFace()
  // The top of his dome, left to right over the crown: where snow settles
  const crown = body.pts.flatMap((p, i) => (p.h >= 0.55 ? [i] : []))

  let time = 0
  let jitter = { x: 0, y: 0, a: 0 }
  let jitterAt = 0
  let nextBlink = 0
  let nextIdleLook = 0
  let glanceUntil = 0
  let pointer: (Pt & { at: number }) | null = null
  let px = 1 // CSS px per rig unit
  let pxSet = false
  let dragHist: (Pt & { t: number })[] = []
  let timers: ReturnType<typeof setTimeout>[] = []
  const fxTimers: ReturnType<typeof setTimeout>[] = []
  let raf = 0
  let last = 0
  let els: RigEls | null = null
  let toScreen: ((p: Pt) => Pt | null) | null = null

  // ── simulation ─────────────────────────────────────────────────────────────
  const step = (h: number) => {
    time += h
    springs.forEach((s) => stepSpring(s, h, zMul))
    if (rig.dragging) {
      rig.offX.v = 0
      rig.offY.v = 0
    }
    if (rig.armLock) {
      const vis = rig.size.x * px
      for (const t of [T.armL, T.armR]) {
        t.len.x = t.len.t = (rig.armLock.len * rig.armLock.vis) / vis
        t.thick.x = t.thick.t = (rig.armLock.thick * rig.armLock.vis) / vis
        t.len.v = t.thick.v = 0
      }
    }

    const breath = reduced ? 0 : Math.sin(time * 2.3)
    const a = rig.tilt.x + jitter.a
    const cos = Math.cos(a),
      sin = Math.sin(a)
    stepBody(body, h, {
      sx: rig.pose.sx * (1 - 0.012 * breath),
      sy: rig.pose.sy * (1 + 0.018 * breath),
      cos,
      sin,
      ox: PIVOT.x + rig.offX.x + jitter.x,
      oy: PIVOT.y + rig.pose.y + rig.offY.x + jitter.y,
      zMul
    })
    for (const t of tents) {
      const pos = pinPos(body.pts, t.pin, rig.pose.sx, rig.pose.sy, cos, sin)
      stepTentacle(t, h, pos, { parent: a, time, calm: reduced, zMul })
    }
  }

  // Outward normal of an open run of body points at k, from its neighbours
  const outward = (P: Pt[], k: number) => {
    const a = P[Math.max(0, k - 1)],
      b = P[Math.min(P.length - 1, k + 1)]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    return { nx: (b.y - a.y) / len, ny: -(b.x - a.x) / len }
  }

  // Snow piled on his crown (on his hat, when he's wearing it). Built from the live
  // body points, pushed outward, so it squashes and jiggles with him: deepest in the
  // middle, tapering off both sides, a little lumpy, and tucked in along the bottom
  const SNOW_DEPTH = 34
  const HAT_PAD = 4
  const snowDepthAt = (s: number) =>
    SNOW_DEPTH * rig.snow.x * Math.pow(Math.sin(Math.PI * s), 0.7) * (1 + 0.16 * Math.sin(s * 17 + 1.3) + 0.08 * Math.sin(s * 37))
  const snowPath = () => {
    if (SNOW_DEPTH * rig.snow.x < 0.6) return ''
    // On the hat when he's wearing it (snow on the bare sides of his head below the cuff looks wrong)
    const P = (rig.gear ? hatIdx : crown).map((i) => body.pts[i])
    const n = P.length
    const lift = rig.gear ? HAT_PAD : 0
    // Tucked just under whatever it sits on: into his head, or just into the hat's knit
    const tuck = rig.gear ? HAT_PAD - 2 : -4
    const top: Pt[] = []
    const under: Pt[] = []
    for (let k = 0; k < n; k++) {
      const { nx, ny } = outward(P, k)
      const d = lift + snowDepthAt(k / (n - 1))
      top.push({ x: P[k].x + nx * d, y: P[k].y + ny * d })
      under.unshift({ x: P[k].x + nx * tuck, y: P[k].y + ny * tuck })
    }
    return openSmooth(top) + under.map((p) => `L${f1(p.x)},${f1(p.y)}`).join('') + 'Z'
  }

  // ── winter gear ───────────────────────────────────────────────────────────
  // Drawn soft and hand-knit rather than geometric: nothing is a perfect offset or a
  // straight line. Empty unless rig.gear is on
  const pt = (p: Pt) => `${f1(p.x)},${f1(p.y)}`
  // A smooth open line through points, continuing the current path (no move-to)
  const onward = (P: Pt[]) => openSmooth(P).replace(/^M[^C]*/, '')
  // A soft puff: a ruffled ring of points round a centre, smoothed shut
  const puff = (c: Pt, rx: number, ry: number, ruffle: number, phase: number) =>
    closedSmooth(
      Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2
        const r = 1 + ruffle * Math.sin(a * 7 + phase) + ruffle * 0.5 * Math.sin(a * 13 + phase * 2)
        return { x: c.x + Math.cos(a) * rx * r, y: c.y + Math.sin(a) * ry * r }
      })
    )

  // A knit beanie over the top of his dome, above his brows: a slightly uneven edge,
  // a wavy stripe, a chunky folded cuff that curves with his head and pokes out past
  // it, and a fluffy pompom that rides on top of any snow. Built from the live crown
  // points, so it jiggles with him
  const hatIdx = body.pts.flatMap((p, i) => (p.h >= 0.72 ? [i] : []))
  const NO_HAT = { hat: '', hatStripe: '', cuff: '', ribs: '', pompom: '' }
  const hatParts = () => {
    if (!rig.gear) return NO_HAT
    const P = hatIdx.map((i) => body.pts[i])
    const n = P.length
    const top = P.map((p, k) => {
      const { nx, ny } = outward(P, k)
      const pad = HAT_PAD + 0.9 * Math.sin(k * 1.9 + 0.6)
      return { x: p.x + nx * pad, y: p.y + ny * pad }
    })
    const L = top[0],
      R = top[n - 1]
    // A smile-shaped line across the hat, `up` above the line between its ends
    const across = (t: number, up: number, sag: number, wob: number) => ({
      x: L.x + (R.x - L.x) * t,
      y: L.y + (R.y - L.y) * t - up + sag * 4 * t * (1 - t) + wob * Math.sin(t * 9 + up)
    })
    const line = (up: number, sag: number, wob: number, from = 0, to = 1, steps = 14) =>
      Array.from({ length: steps + 1 }, (_, i) => across(from + ((to - from) * i) / steps, up, sag, wob))

    // Over the top, then back along the cuff line, which starts where the top ends
    const hat = `${openSmooth(top)}${onward(line(0, 8, 0).reverse())}Z`
    // High enough up the hat to clear the cuff, which covers its lower part
    const stripe = `${openSmooth(line(23, 6, 1))} L${pt(across(1, 17, 6, 1))}${onward(line(17, 6, 1).reverse())}Z`
    // The cuff runs a little past the hat's ends and rounds over them
    const cuffTop = line(6, 8, 0.7, -0.04, 1.04)
    const cuffBottom = line(-8, 9, 0.7, -0.03, 1.03).reverse()
    const cuff =
      `${openSmooth(cuffTop)} Q${f1(R.x + 10)},${f1(R.y)} ${pt(cuffBottom[0])}${onward(cuffBottom)}` +
      ` Q${f1(L.x - 10)},${f1(L.y)} ${pt(cuffTop[0])}Z`
    // Soft knit ribs down the cuff, each bowed a little
    let ribs = ''
    for (let i = 1; i < 16; i++) {
      const t = i / 16
      const a = across(t, 3.5, 8, 0),
        b = across(t, -5.5, 9, 0)
      ribs += `M${pt(a)} Q${f1((a.x + b.x) / 2 + 0.9)},${f1((a.y + b.y) / 2)} ${pt(b)}`
    }
    const mid = Math.floor(n / 2)
    const { nx, ny } = outward(P, mid)
    const lift = HAT_PAD + snowDepthAt(mid / (n - 1)) + 12
    const pompom = puff({ x: P[mid].x + nx * lift, y: P[mid].y + ny * lift }, 13, 12, 0.11, 0.5)
    return { hat, hatStripe: stripe, cuff, ribs, pompom }
  }

  // A chunky scarf wrapped round his skirt below his mouth: wavy edges with soft
  // fold highlights and a wavy stripe, tied in a puffy knot on his right with two
  // floppy tails that sway out of step, each with a stripe and fringe. Mapped through
  // his live bounding box like the face, so it squashes with him; it sits in the face
  // group, so it tilts with it too
  const NO_SCARF = { scarf: '', folds: '', scarfStripe: '', knot: '', tails: '', tailStripes: '', fringe: '' }
  const scarfParts = (box: ReturnType<typeof bodyBox>) => {
    if (!rig.gear) return NO_SCARF
    const { restBox } = body
    const fxS = (box.maxX - box.minX) / restBox.w,
      fyS = (box.maxY - box.minY) / restBox.h
    const cx = (box.minX + box.maxX) / 2
    const M = (x: number, y: number): Pt => ({ x: cx + (x - 120) * fxS, y: box.minY + (y - restBox.minY) * fyS })
    // 0 at the ends of the wrap, 1 in the middle, where it sags lowest
    const sag = (x: number) => 1 - ((x - 120) / 94) ** 2
    const topY = (x: number) => 148 + 10 * sag(x) + 1.4 * Math.sin(((x - 26) / 188) * Math.PI * 4 + 0.7)
    const botY = (x: number) => topY(x) + 20 + 2 * sag(x) + 1.2 * Math.sin(((x - 26) / 188) * Math.PI * 5 + 2)
    const xs = Array.from({ length: 15 }, (_, i) => 26 + (188 * i) / 14)
    const run = (f: (x: number) => number, from = 26, to = 214) =>
      xs.filter((x) => x >= from && x <= to).map((x) => M(x, f(x)))

    const upper = run(topY)
    const lower = run(botY).reverse()
    const scarf =
      `${openSmooth(upper)} Q${pt(M(223, (topY(214) + botY(214)) / 2))} ${pt(lower[0])}${onward(lower)}` +
      ` Q${pt(M(17, (topY(26) + botY(26)) / 2))} ${pt(upper[0])}Z`
    const folds = [6.5, 15].map((d, j) => openSmooth(run((x) => topY(x) + d + 1.1 * Math.sin(x / 17 + j * 2), 40, 200))).join(' ')
    const stripeTop = run((x) => topY(x) + 9 + 0.9 * Math.sin(x / 13), 30, 210)
    const stripeBot = run((x) => topY(x) + 13 + 0.9 * Math.sin(x / 13 + 0.8), 30, 210).reverse()
    const scarfStripe = `${openSmooth(stripeTop)} L${pt(stripeBot[0])}${onward(stripeBot)}Z`

    const sway1 = reduced ? 0 : Math.sin(time * 1.6) * 3
    const sway2 = reduced ? 0 : Math.sin(time * 1.3 + 1) * 2.5
    // Each tail: tapered at the knot, flaring a little, sides bowed
    const tail = (lt: Pt, rt: Pt, lb: Pt, rb: Pt) =>
      `M${pt(M(lt.x, lt.y))} Q${pt(M((lt.x + lb.x) / 2 - 2, (lt.y + lb.y) / 2))} ${pt(M(lb.x, lb.y))}` +
      ` L${pt(M(rb.x, rb.y))} Q${pt(M((rt.x + rb.x) / 2 + 2, (rt.y + rb.y) / 2))} ${pt(M(rt.x, rt.y))}Z`
    const t1 = [{ x: 172, y: 171 }, { x: 188, y: 171 }, { x: 166 + sway1, y: 214 }, { x: 189 + sway1, y: 216 }] as const
    const t2 = [{ x: 183, y: 170 }, { x: 196, y: 169 }, { x: 195 + sway2, y: 203 }, { x: 211 + sway2, y: 200 }] as const
    const tails = tail(...t1) + ' ' + tail(...t2)
    const lerpPt = (a: Pt, b: Pt, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
    const band = ([lt, rt, lb, rb]: readonly [Pt, Pt, Pt, Pt], t0: number, t1: number) =>
      `M${pt(M(lerpPt(lt, lb, t0).x, lerpPt(lt, lb, t0).y))} L${pt(M(lerpPt(rt, rb, t0).x, lerpPt(rt, rb, t0).y))}` +
      ` L${pt(M(lerpPt(rt, rb, t1).x, lerpPt(rt, rb, t1).y))} L${pt(M(lerpPt(lt, lb, t1).x, lerpPt(lt, lb, t1).y))}Z`
    const tailStripes = band(t1, 0.66, 0.76) + ' ' + band(t2, 0.62, 0.74)
    const fringeOf = ([, , lb, rb]: readonly [Pt, Pt, Pt, Pt]) =>
      [0.15, 0.38, 0.62, 0.85]
        .map((t) => {
          const b = lerpPt(lb, rb, t)
          return `M${pt(M(b.x, b.y))} l0,${f1(6 * fyS)}`
        })
        .join('')
    const fringe = fringeOf(t1) + fringeOf(t2)
    const k = M(181, topY(181) + 11)
    const knot = puff(k, 12 * fxS, 10 * fyS, 0.07, 1.3)
    return { scarf, folds, scarfStripe, knot, tails, tailStripes, fringe }
  }

  // Everything the SVG needs, as attribute values
  const compute = (): Frame => {
    const box = bodyBox(body.pts)
    const { minX, maxX, minY, maxY } = box
    const cx = (minX + maxX) / 2,
      cy = (minY + maxY) / 2
    return {
      char: `translate(${PIVOT.x} ${PIVOT.y}) scale(${rig.size.x.toFixed(4)}) translate(${-PIVOT.x} ${-PIVOT.y})`,
      face: `rotate(${(((rig.tilt.x + jitter.a) * 180) / Math.PI).toFixed(2)} ${f1(cx)} ${f1(cy)})`,
      body: closedSmooth(body.pts),
      snow: snowPath(),
      ...hatParts(),
      ...scarfParts(box),
      tents: Object.fromEntries(tents.map((t) => [t.id, tentacleD(t)])) as Record<TentId, string>,
      ...faceAttrs(face, box, body.restBox),
      // A soft glow behind him for the grow — cheaper than a CSS filter
      glow: {
        cx: f1(cx),
        cy: f1(cy),
        rx: f1((maxX - minX) * 0.75),
        ry: f1((maxY - minY) * 0.75),
        opacity: (0.9 * rig.surge.x).toFixed(3)
      },
      skirtY: maxY - 26
    }
  }

  // ── loop ───────────────────────────────────────────────────────────────────
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (now > jitterAt) {
      const amp = reduced ? 0 : rig.trem.x
      jitter = {
        x: (Math.random() - 0.5) * 3 * amp,
        y: (Math.random() - 0.5) * 2 * amp,
        a: (Math.random() - 0.5) * rad(1.6) * amp
      }
      jitterAt = now + 33
    }
    if (!rig.eyeLock) idleEyes(now)
    const n = Math.ceil(dt / (1 / 240))
    for (let i = 0; i < n; i++) step(dt / n)
    if (els)
      applyFrame(
        els,
        compute(),
        tents.some((t) => t.front)
      )
    raf = requestAnimationFrame(frame)
  }

  // Effects a new move shouldn't cancel (blinks, glances)
  const fx = (ms: number, fn: () => void) => {
    fxTimers.push(setTimeout(fn, ms))
    if (fxTimers.length > 32) fxTimers.splice(0, 16)
  }
  const ifFree = (fn: () => void) => () => {
    if (!rig.eyeLock) fn()
  }

  const idleEyes = (now: number) => {
    if (now > nextBlink) {
      face.eyeOpen.t = 0.06
      fx(
        110,
        ifFree(() => (face.eyeOpen.t = 1))
      )
      nextBlink = now + 2500 + Math.random() * 2500
    }
    if (now < glanceUntil) return
    // Eyes follow the cursor; with no recent cursor, look around now and then
    if (pointer && now - pointer.at < 4000 && toScreen) {
      const e = toScreen({ x: 120, y: 105 })
      if (e) {
        face.lookX.t = clamp((pointer.x - e.x) / 260, -1, 1) * 7
        face.lookY.t = clamp((pointer.y - e.y) / 260, -1, 1) * 4
      }
    } else if (now > nextIdleLook) {
      face.lookX.t = -7
      fx(
        900,
        ifFree(() => (face.lookX.t = 7))
      )
      fx(
        1800,
        ifFree(() => (face.lookX.t = 0))
      )
      nextIdleLook = now + 5000 + Math.random() * 2000
    }
  }

  // ── pose vocabulary for moves ────────────────────────────────────────────────
  // Bring a tentacle in front of the body (or back) — see placeTentacle
  const setFront = (id: TentId, front: boolean) => {
    T[id].front = front
    if (els)
      placeTentacle(
        els,
        id,
        front,
        tents.some((t) => t.front)
      )
  }
  const look = (x: number, y: number) => {
    face.lookX.t = x
    face.lookY.t = y
  }
  const mouth = (rx: number, ry: number) => {
    face.mouthRx.t = rx
    face.mouthRy.t = ry
  }
  const brows = (o: number, y: number, a: number) => {
    face.browO.t = o
    face.browY.t = y
    face.browA.t = a
  }
  const clearMoves = () => {
    timers.forEach(clearTimeout)
    timers = []
  }
  const restPose = () => {
    Object.assign(rig.pose, { sx: 1, sy: 1, y: 0 })
    rig.tilt.t = 0
    face.turn.t = 0
    rig.armLock = null
    tents.forEach((t) => {
      t.base = rad(t.rest)
      t.curl = rad(t.restCurl)
      t.len.t = 1
      t.thick.t = 1
      t.bulge.t = 0
      t.tone = 1
      if (t.front) setFront(t.id, false)
    })
    face.eyeOpen.t = 1
    brows(0, 0, 0)
    mouth(0, 0)
    rig.surge.t = 0
    rig.trem.t = 0
    if (!rig.dragging) {
      rig.offX.t = 0
      rig.offY.t = 0
    }
  }

  const rig = {
    reduced,
    pose: { sx: 1, sy: 1, y: 0 },
    tilt: spring(0, 160, 0.28),
    offX: spring(0, 140, 0.35), // drag/scoot offset, springs home
    offY: spring(0, 140, 0.35),
    size: spring(1, 120, 0.45), // internal scale — absorbs px size changes
    trem: spring(0, 200, 1, false),
    surge: spring(0, 90, 1, false),
    // Knit hat and scarf (see winter gear above)
    gear: false,
    // Snow on his head: 0 bare … 1 time to wipe it off
    snow: spring(0, 70, 0.9, false),
    /** Called with how much snow a wipe just knocked off, so the page can drop it */
    onShed: null as ((amount: number) => void) | null,
    ...face,
    tents,
    T,
    // While the body inflates, arms hold their on-screen size so it visibly
    // grows into them
    armLock: null as { len: number; thick: number; vis: number } | null,
    eyeLock: false, // a move owns the eyes (no cursor, no blinks)
    dragging: false,

    step,
    compute,

    attach(e: RigEls, screen: (p: Pt) => Pt | null) {
      els = e
      toScreen = screen
    },
    start() {
      if (raf) return
      last = performance.now()
      nextBlink = last + 2500
      nextIdleLook = last + 3000
      raf = requestAnimationFrame(frame)
    },
    // One frame without the loop: shows the gear (and any snow) while he's stopped
    render() {
      if (els) applyFrame(els, compute(), tents.some((t) => t.front))
    },
    stop() {
      cancelAnimationFrame(raf)
      raf = 0
    },
    dispose() {
      rig.stop()
      clearMoves()
      fxTimers.forEach(clearTimeout)
      els = null
    },

    // ── input ────────────────────────────────────────────────────────────────
    // A flake landed on his head. Returns how snowed-on he now is
    addSnow(amount: number) {
      rig.snow.t = Math.min(1.1, rig.snow.t + amount)
      return rig.snow.t
    },
    setPointer(x: number, y: number) {
      pointer = { x, y, at: performance.now() }
    },
    // Someone clicked elsewhere: blink-pop
    startle() {
      if (rig.eyeLock) return
      face.eyeOpen.t = 0.06
      fx(
        70,
        ifFree(() => (face.eyeOpen.t = 1.12))
      )
      fx(
        240,
        ifFree(() => (face.eyeOpen.t = 1))
      )
    },
    // Touch screens have no cursor to follow — glance at the tap instead
    glance(x: number, y: number) {
      if (rig.eyeLock || !toScreen) return
      const e = toScreen({ x: 120, y: 105 })
      if (!e) return
      look(clamp((x - e.x) / (innerWidth / 2), -1, 1) * 7, clamp((y - e.y) / (innerHeight / 2), -1, 1) * 4)
      glanceUntil = performance.now() + 900
      fx(
        900,
        ifFree(() => look(0, 0))
      )
    },
    // The SVG's CSS size changed. Counter-scale so he looks the same this
    // instant, then spring to the new size — he inflates/deflates into it
    setPx(next: number) {
      if (pxSet && next !== px) {
        const grow = next > px
        rig.size.k = grow ? 120 : 200
        rig.size.z = grow ? 0.45 : 0.5
        rig.size.x *= px / next
        rig.size.t = 1
      }
      px = next
      pxSet = true
    },
    lockArms() {
      rig.armLock = { len: T.armR.len.x, thick: T.armR.thick.x, vis: rig.size.x * px }
    },
    // Drag: offsets in CSS px from where the drag began
    beginDrag() {
      clearMoves()
      restPose()
      rig.dragging = true
      rig.eyeLock = true
      face.eyeOpen.t = 1.2
      mouth(5, 6)
      dragHist = []
    },
    dragTo(dxPx: number, dyPx: number) {
      const unit = px * rig.size.x
      rig.offX.t = rig.offX.x = dxPx / unit
      rig.offY.t = rig.offY.x = dyPx / unit
      dragHist.push({ x: rig.offX.x, y: rig.offY.x, t: performance.now() })
      if (dragHist.length > 5) dragHist.shift()
    },
    endDrag() {
      // Fling: carry the release velocity into the spring home
      const a = dragHist[0],
        b = dragHist[dragHist.length - 1]
      if (a && b) {
        const dt = Math.max(16, b.t - a.t) / 1000
        rig.offX.v = clamp((b.x - a.x) / dt, -2500, 2500)
        rig.offY.v = clamp((b.y - a.y) / dt, -2500, 2500)
      }
      rig.offX.t = 0
      rig.offY.t = 0
      rig.dragging = false
      face.eyeOpen.t = 1
      mouth(0, 0)
      fx(400, () => (rig.eyeLock = false))
    },

    // ── pose vocabulary ──────────────────────────────────────────────────────
    at(ms: number, fn: () => void) {
      timers.push(setTimeout(fn, ms))
    },
    clearMoves,
    restPose,
    setFront,
    look,
    mouth,
    brows,
    limb(id: TentId, o: Limb) {
      const t = T[id]
      if (o.tone !== undefined) t.tone = o.tone
      if (o.base !== undefined) t.base = rad(o.base)
      if (o.curl !== undefined) t.curl = rad(o.curl)
      if (o.len !== undefined) t.len.t = o.len
      if (o.thick !== undefined) t.thick.t = o.thick
      if (o.bulge !== undefined) t.bulge.t = o.bulge
    },
    kick(id: TentId, { len = 0, thick = 0 }: { len?: number; thick?: number }) {
      T[id].len.v += len
      T[id].thick.v += thick
    },
    ripple(id: TentId, deg: number) {
      T[id].wave.x = rad(deg)
    },
    flail(strength: number) {
      tents.forEach((t, n) => t.av.forEach((_, i) => (t.av[i] += (Math.random() - 0.5) * strength + (n % 2 ? 4 : -4))))
    }
  }

  const springs = [
    rig.tilt,
    rig.offX,
    rig.offY,
    rig.size,
    rig.trem,
    rig.surge,
    rig.snow,
    ...Object.values(face),
    ...tents.flatMap(tentSprings)
  ]

  return rig
}

export type SqyshRig = ReturnType<typeof createRig>

// First paint, identical on server and client
export const REST_FRAME = createRig().compute()
