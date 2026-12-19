import type { Body, Box } from './body'
import { clamp, f1, lerp, rad } from './math'
import { spring } from './spring'

// ─── Face ─────────────────────────────────────────────────────────────────────
// Eyes, brows and mouth ride the body's live bounding box, so they squash with
// him. Feature positions are in the rest mascot's coordinates.

export type Attrs = Record<string, string | number>

export const createFace = () => ({
  eyeOpen: spring(1, 1100, 0.55),
  lookX: spring(0, 700, 0.6),
  lookY: spring(0, 700, 0.6),
  browO: spring(0, 600, 0.9, false),
  browY: spring(0, 700, 0.45),
  browA: spring(0, 700, 0.45),
  mouthRx: spring(0, 800, 0.45),
  mouthRy: spring(0, 800, 0.45),
  turn: spring(0, 220, 0.7) // 0 faces you, 1 profile facing right (-1 left)
})
export type Face = ReturnType<typeof createFace>

export type FaceAttrs = {
  eyeL: Attrs
  eyeR: Attrs
  hlL: Attrs
  hlR: Attrs
  browL: Attrs
  browR: Attrs
  mouth: Attrs
}

export const faceAttrs = (f: Face, box: Box, restBox: Body['restBox']): FaceAttrs => {
  const { minX, maxX, minY, maxY } = box
  const fxS = (maxX - minX) / restBox.w,
    fyS = (maxY - minY) / restBox.h
  const cx = (minX + maxX) / 2
  const fx = (x: number) => cx + (x - 120) * fxS
  const fy = (y: number) => minY + (y - restBox.minY) * fyS
  const sxR = Math.sqrt(fxS),
    syR = Math.sqrt(fyS)
  const open = Math.max(0.04, f.eyeOpen.x)

  // Side turn: the near eye slides to the leading edge of the face, the far
  // eye tucks in behind it as a sliver, the mouth moves to the front
  const ta = Math.abs(f.turn.x),
    tdir = Math.sign(f.turn.x) || 1
  const eye = (side: 'L' | 'R', ex0: number) => {
    const near = tdir > 0 === (side === 'R')
    const ex = lerp(ex0, 120 + tdir * (near ? 64 : 26), ta)
    const wMul = near ? 1 - 0.2 * ta : 1 - 0.75 * ta
    const ecx = fx(ex) + f.lookX.x,
      ecy = fy(105) + f.lookY.x
    const hl = clamp((open - 0.25) / 0.5, 0, 1)
    // A short, thin arc — a cartoon brow, rotated by the brow angle
    const ang = rad(side === 'L' ? -f.browA.x : f.browA.x)
    const bcx = fx(ex),
      bcy = fy(80) + f.browY.x
    const half = 11 * sxR * Math.sqrt(wMul),
      arch = 4 * syR
    const c = Math.cos(ang),
      sn = Math.sin(ang)
    return {
      eye: { cx: f1(ecx), cy: f1(ecy), rx: (13 * sxR * wMul).toFixed(2), ry: (17 * open * syR).toFixed(2) },
      hl: {
        cx: f1(ecx - 3 * sxR * wMul),
        cy: f1(ecy - 6 * open * syR),
        rx: (3 * sxR * hl * wMul).toFixed(2),
        ry: (4.5 * open * syR * hl).toFixed(2)
      },
      brow: {
        d: `M${f1(bcx - c * half)},${f1(bcy - sn * half)} Q${f1(bcx + sn * arch * 2)},${f1(bcy - c * arch * 2)} ${f1(bcx + c * half)},${f1(bcy + sn * half)}`,
        opacity: clamp(f.browO.x, 0, 1).toFixed(2)
      }
    }
  }
  const L = eye('L', 85),
    R = eye('R', 155)
  const mrx = Math.max(0, f.mouthRx.x * sxR * (1 - 0.3 * ta)),
    mry = Math.max(0, f.mouthRy.x * syR)

  return {
    eyeL: L.eye,
    eyeR: R.eye,
    hlL: L.hl,
    hlR: R.hl,
    browL: L.brow,
    browR: R.brow,
    mouth: {
      cx: f1(fx(120 + tdir * 50 * ta)),
      cy: f1(fy(146)),
      rx: mrx.toFixed(2),
      ry: mry.toFixed(2),
      opacity: mrx > 0.6 && mry > 0.6 ? 1 : 0
    }
  }
}
