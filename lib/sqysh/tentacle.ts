import { pinTo, type Pin } from './body'
import { clamp, closedSmooth, lerp, rad, type Pt } from './math'
import { K_MUL, spring, type Spring } from './spring'

// ─── Tentacles ────────────────────────────────────────────────────────────────
// Each tentacle is a chain of joints. Joint i aims at (joint i-1's actual angle
// + its pose offset), so when the root swings every joint chases a moving
// target: the tip trails, bends and overshoots. Angle 0 hangs straight down;
// positive swings right.

export type TentId = 'legL' | 'legR' | 'armL' | 'armR'

type TentDef = {
  id: TentId
  anchor: Pt
  rest: number
  restCurl: number
  length: number
  wb: number // width at the root
  wt: number // width at the tip
  phase: number
}

// Short, chubby and overlapping — a scalloped skirt, tips curling out.
// Draw order is this order, all behind the body.
const TENT_DEFS: TentDef[] = [
  { id: 'legL', anchor: { x: 102, y: 154 }, rest: -6, restCurl: -7, length: 44, wb: 50, wt: 44, phase: 0.9 },
  { id: 'legR', anchor: { x: 138, y: 154 }, rest: 6, restCurl: 7, length: 44, wb: 50, wt: 44, phase: 1.8 },
  { id: 'armL', anchor: { x: 64, y: 150 }, rest: -18, restCurl: -11, length: 42, wb: 46, wt: 40, phase: 0 },
  { id: 'armR', anchor: { x: 176, y: 150 }, rest: 18, restCurl: 11, length: 42, wb: 46, wt: 40, phase: 2.7 }
]
export const TENT_IDS = TENT_DEFS.map((d) => d.id)

const SEGS = 6
const JOINT_K = 520
const JOINT_Z = 0.4
const INERTIA = 0.35 // how hard tentacles get flung when the body moves
const MAX_BEND = rad(22) // per joint — past this a thick outline folds over itself

export type Tent = TentDef & {
  pin: Pin
  ang: number[]
  av: number[]
  base: number
  curl: number
  tone: number // muscle tension: >1 for deliberate poses, 1 = relaxed jelly
  front: boolean // drawn over the body (see setFront in rig.ts)
  len: Spring
  thick: Spring
  bulge: Spring
  wave: Spring // ripple amplitude; kicked on an unfurl, fades out
  pos: Pt | null
  vel: Pt
  acc: Pt
  anchorW: Pt
}

export const createTents = (bodyPts: Pt[]): Tent[] =>
  TENT_DEFS.map((d) => {
    const t: Tent = {
      ...d,
      pin: pinTo(bodyPts, d.anchor),
      ang: Array(SEGS).fill(rad(d.rest)),
      av: Array(SEGS).fill(0),
      base: rad(d.rest),
      curl: rad(d.restCurl),
      tone: 1,
      front: false,
      len: spring(1, 300, 0.4),
      thick: spring(1, 300, 0.35),
      bulge: spring(0, 380, 0.3),
      wave: spring(0, 18, 1, false),
      pos: null,
      vel: { x: 0, y: 0 },
      acc: { x: 0, y: 0 },
      anchorW: { ...d.anchor }
    }
    // Settle the chain into its curled rest shape before the first frame
    for (let i = 1; i < SEGS; i++) t.ang[i] = t.ang[i - 1] + t.curl
    return t
  })

export const tentSprings = (t: Tent) => [t.len, t.thick, t.bulge, t.wave]

// One step: track how the anchor is accelerating (that flings the chain),
// then let each joint chase its parent
export const stepTentacle = (t: Tent, h: number, pos: Pt, o: { parent: number; time: number; calm: boolean; zMul: number }) => {
  if (t.pos) {
    const vx = (pos.x - t.pos.x) / h,
      vy = (pos.y - t.pos.y) / h
    const ax = clamp((vx - t.vel.x) / h, -6000, 6000),
      ay = clamp((vy - t.vel.y) / h, -6000, 6000)
    t.acc.x += (ax - t.acc.x) * 0.06
    t.acc.y += (ay - t.acc.y) * 0.06
    t.vel = { x: vx, y: vy }
  }
  t.pos = pos
  t.anchorW = pos

  const segLen = (t.length * t.len.x) / SEGS
  const swayA = o.calm ? 0 : rad(4) * Math.sin(o.time * 2.2 + t.phase)
  const swayC = o.calm ? 0 : rad(2.5) * Math.sin(o.time * 2.2 + t.phase - 0.8)
  for (let i = 0; i < SEGS; i++) {
    const parent = i === 0 ? o.parent : t.ang[i - 1]
    // A ripple travelling root → tip when a tentacle unfurls
    const ripple = o.calm ? 0 : t.wave.x * Math.sin(o.time * 9 - i * 1.1)
    const local = i === 0 ? t.base + swayA : t.curl + swayC + ripple
    // Tips only a touch softer: enough to trail, not to hook. Tension
    // stiffens and damps the chain so intentional poses land cleanly
    const k = JOINT_K * (1 - 0.04 * i) * K_MUL * t.tone
    const z = JOINT_Z * o.zMul * (1 + 0.5 * (t.tone - 1))
    const th = t.ang[i]
    // Pseudo-force from the anchor accelerating: the chain lags behind it
    const inertia = (INERTIA * (-t.acc.x * Math.cos(th) + t.acc.y * Math.sin(th))) / (segLen * 2.5)
    const acc = k * (parent + local - th) - 2 * z * Math.sqrt(k) * t.av[i] + inertia
    t.av[i] = clamp(t.av[i] + acc * h, -80, 80)
    t.ang[i] += t.av[i] * h
    if (i > 0) {
      const bend = t.ang[i] - t.ang[i - 1]
      if (Math.abs(bend) > MAX_BEND) {
        t.ang[i] = t.ang[i - 1] + Math.sign(bend) * MAX_BEND
        t.av[i] = t.av[i - 1]
      }
    }
  }
}

// Outline: offset the spine both ways by its width, round cap at the tip
export const tentacleD = (t: Tent) => {
  const segLen = (t.length * t.len.x) / SEGS
  const spine: Pt[] = [{ ...t.anchorW }]
  for (let i = 0; i < SEGS; i++) {
    const p = spine[i]
    spine.push({ x: p.x + segLen * Math.sin(t.ang[i]), y: p.y + segLen * Math.cos(t.ang[i]) })
  }
  // Keep the volume: a stretched tentacle slims, a squashed one fattens
  const vol = (1 / Math.sqrt(Math.max(0.5, t.len.x))) * t.thick.x
  const width = (s: number) => lerp(t.wb, t.wt, s) * (1 + t.bulge.x * Math.exp(-(((s - 0.35) / 0.2) ** 2))) * vol
  const left: Pt[] = [],
    right: Pt[] = []
  for (let i = 0; i <= SEGS; i++) {
    const w = width(i / SEGS)
    const a = i === SEGS ? t.ang[SEGS - 1] : i === 0 ? t.ang[0] : (t.ang[i - 1] + t.ang[i]) / 2
    const nx = Math.cos(a),
      ny = -Math.sin(a)
    left.push({ x: spine[i].x + (nx * w) / 2, y: spine[i].y + (ny * w) / 2 })
    right.push({ x: spine[i].x - (nx * w) / 2, y: spine[i].y - (ny * w) / 2 })
  }
  const tip = spine[SEGS],
    ta = t.ang[SEGS - 1],
    r = width(1) / 2
  const nx = Math.cos(ta),
    ny = -Math.sin(ta),
    dx = Math.sin(ta),
    dy = Math.cos(ta)
  const cap = [0.25, 0.5, 0.75].map((f) => {
    const phi = Math.PI * f
    return { x: tip.x + (nx * Math.cos(phi) + dx * Math.sin(phi)) * r, y: tip.y + (ny * Math.cos(phi) + dy * Math.sin(phi)) * r }
  })
  return closedSmooth([...left, ...cap, ...right.reverse()])
}
