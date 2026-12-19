import type { Attrs, FaceAttrs } from './face'
import { f1 } from './math'
import { TENT_IDS, type TentId } from './tentacle'

// ─── Render ───────────────────────────────────────────────────────────────────
// The rig computes a Frame of attribute values; this writes it into the SVG
// SqyshMascot rendered (its first paint is REST_FRAME, so they line up).

export type Frame = FaceAttrs & {
  char: string // transform
  face: string // transform
  body: string
  /** Snow piled on his crown; empty when there's none */
  snow: string
  /** Winter gear; all empty when he isn't wearing it */
  hat: string
  brim: string
  ribs: string
  pompom: Attrs
  scarf: string
  stripe: string
  tail: string
  tents: Record<TentId, string>
  glow: Attrs
  skirtY: number
}

export type RigEls = {
  char: SVGGElement
  face: SVGGElement
  body: SVGPathElement
  snow: SVGPathElement
  hat: SVGPathElement
  brim: SVGPathElement
  ribs: SVGPathElement
  pompom: SVGCircleElement
  scarf: SVGPathElement
  stripe: SVGPathElement
  tail: SVGPathElement
  tents: Record<TentId, SVGPathElement>
  eyeL: SVGEllipseElement
  eyeR: SVGEllipseElement
  hlL: SVGEllipseElement
  hlR: SVGEllipseElement
  browL: SVGPathElement
  browR: SVGPathElement
  mouth: SVGEllipseElement
  glow: SVGEllipseElement
  skirtOver: SVGPathElement
  skirtRect: SVGRectElement
  liftFilter: string // url(#…) for a tentacle crossing in front
}

const set = (node: Element, attrs: Attrs) => {
  for (const k in attrs) node.setAttribute(k, String(attrs[k]))
}

// anyFront: a tentacle is crossing in front, so keep the skirt band in step
export const applyFrame = (els: RigEls, fr: Frame, anyFront: boolean) => {
  els.char.setAttribute('transform', fr.char)
  els.face.setAttribute('transform', fr.face)
  els.body.setAttribute('d', fr.body)
  els.snow.setAttribute('d', fr.snow)
  els.hat.setAttribute('d', fr.hat)
  els.brim.setAttribute('d', fr.brim)
  els.ribs.setAttribute('d', fr.ribs)
  set(els.pompom, fr.pompom)
  els.scarf.setAttribute('d', fr.scarf)
  els.stripe.setAttribute('d', fr.stripe)
  els.tail.setAttribute('d', fr.tail)
  for (const id of TENT_IDS) els.tents[id].setAttribute('d', fr.tents[id])
  set(els.eyeL, fr.eyeL)
  set(els.eyeR, fr.eyeR)
  set(els.hlL, fr.hlL)
  set(els.hlR, fr.hlR)
  set(els.browL, fr.browL)
  set(els.browR, fr.browR)
  set(els.mouth, fr.mouth)
  set(els.glow, fr.glow)
  if (anyFront) {
    els.skirtOver.setAttribute('d', fr.body)
    els.skirtRect.setAttribute('y', f1(fr.skirtY))
  }
}

// A tentacle sweeping across him is drawn over the body (under the face),
// emerging from under a redrawn skirt band, with a little lift
export const placeTentacle = (els: RigEls, id: TentId, front: boolean, anyFront: boolean) => {
  const node = els.tents[id]
  els.char.insertBefore(node, front ? els.skirtOver : els.body)
  if (front) node.setAttribute('filter', els.liftFilter)
  else node.removeAttribute('filter')
  els.skirtOver.setAttribute('display', anyFront ? 'inline' : 'none')
}
