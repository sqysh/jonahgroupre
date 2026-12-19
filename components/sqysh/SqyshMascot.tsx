'use client'

import { useCallback, useEffect, useId, useImperativeHandle, useRef, type Ref } from 'react'
import { createRig, REST_FRAME, type SqyshRig } from '@/lib/sqysh/rig'
import type { RigEls } from '@/lib/sqysh/render'
import { TENT_IDS, type TentId } from '@/lib/sqysh/tentacle'
import { MOVES, type MoveName } from '@/lib/sqysh/moves'
import { useAppStore } from '@/stores/appStore'

// ─── SqyshMascot ──────────────────────────────────────────────────────────────
// The squishy Sqysh, the same rig as sqysh.com. Spring physics live in lib/sqysh/rig.ts and his moves in
// lib/sqysh/moves.ts; this wraps them in an SVG coloured from the site's accent tokens in globals.css, so he
// changes with the seasonal palette (glacier blue in light, frost in dark this winter).
// - Idle: breathing, tentacle sway, blinks; eyes follow the cursor (or look around, and glance at taps on touch)
// - Click/tap him: boop. With a mouse, drag him and let go
// - talking: his mouth flaps until it goes false
// - ref: { play(move) } for one-off moves a parent triggers
// - size changes: he inflates/deflates into the new size
// - catchSnow: falling snow (components/snow/Snowfall.tsx) piles up on his head, and when it's deep he wipes it off;
//   while it's snowing he now and then catches a flake in his mouth
// - winterGear: a knit hat and scarf, drawn by the rig so they ride the jelly
// Only runs physics while on screen, the tab is visible, and the site's "Stop motion" switch is off.

export type SqyshHandle = { play: (move: MoveName) => void }

// Snowfall sends 'sqysh-snow' events with how much snow just settled on his head, as a share of
// a full head (its HEAD_FILL sets the pace), and listens for 'sqysh-snow-shed' to drop what he
// wipes off down the page
export type SqyshShed = { x: number; y: number; width: number; amount: number }
const WIPE_MS = 1800
// While snow is falling he tries to catch a flake about every 25–50 seconds
const CATCH_EVERY_MS = 25000

export const SqyshMascot = ({
  size = 130,
  onBoop,
  label = 'Sqysh says hi',
  expanded,
  talking = false,
  catchSnow = false,
  winterGear = false,
  ref
}: {
  size?: number
  onBoop?: () => void
  label?: string
  /** Set when he opens something, so screen readers hear whether it's open */
  expanded?: boolean
  talking?: boolean
  catchSnow?: boolean
  winterGear?: boolean
  ref?: Ref<SqyshHandle>
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const skinId = `sq-skin-${uid}`
  const glowId = `sq-glow-${uid}`
  const liftId = `sq-lift-${uid}`
  const clipId = `sq-skirt-${uid}`
  const snowId = `sq-snow-${uid}`
  const hatClipId = `sq-hat-clip-${uid}`
  const skin = `url(#${skinId})`

  const motionOff = useAppStore((s) => s.motionOff)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const rigRef = useRef<SqyshRig | null>(null)
  const dragRef = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const motionOffRef = useRef(motionOff)
  const syncRef = useRef<(() => void) | null>(null)
  const expandedRef = useRef(expanded)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const part = <T extends Element>(name: string) => svg.querySelector(`[data-part="${name}"]`) as T
    const els: RigEls = {
      char: part('char'),
      face: part('face'),
      body: part('body'),
      snow: part('snow'),
      hat: part('hat'),
      hatClip: part('hatClip'),
      hatStripe: part('hatStripe'),
      cuff: part('cuff'),
      ribs: part('ribs'),
      pompom: part('pompom'),
      scarf: part('scarf'),
      folds: part('folds'),
      scarfStripe: part('scarfStripe'),
      knot: part('knot'),
      tails: part('tails'),
      tailStripes: part('tailStripes'),
      fringe: part('fringe'),
      tents: Object.fromEntries(TENT_IDS.map((id) => [id, part(`t-${id}`)])) as Record<TentId, SVGPathElement>,
      eyeL: part('eyeL'),
      eyeR: part('eyeR'),
      hlL: part('hlL'),
      hlR: part('hlR'),
      browL: part('browL'),
      browR: part('browR'),
      mouth: part('mouth'),
      glow: part('glow'),
      skirtOver: part('skirtOver'),
      skirtRect: part('skirtRect'),
      liftFilter: `url(#${liftId})`
    }
    const rig = createRig({ reduced: matchMedia('(prefers-reduced-motion: reduce)').matches })
    rig.attach(els, (p) => {
      const m = els.char.getScreenCTM()
      return m ? new DOMPoint(p.x, p.y).matrixTransform(m) : null
    })
    rigRef.current = rig
    // Wiped-off snow leaves from the right of his head, the way his tentacle sweeps it
    rig.onShed = (amount) => {
      const r = svg.getBoundingClientRect()
      const shed: SqyshShed = { x: r.left + r.width * 0.92, y: r.top + r.height * 0.3, width: r.width * 0.3, amount }
      window.dispatchEvent(new CustomEvent('sqysh-snow-shed', { detail: shed }))
    }

    let onScreen = false
    const sync = () => (onScreen && !document.hidden && !motionOffRef.current ? rig.start() : rig.stop())
    syncRef.current = sync
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      sync()
    })
    io.observe(svg)
    document.addEventListener('visibilitychange', sync)

    const fine = matchMedia('(pointer: fine)')
    const onMove = (e: PointerEvent) => rig.setPointer(e.clientX, e.clientY)
    const onDown = (e: PointerEvent) => {
      if (svg.contains(e.target as Node)) return // that's a boop
      rig.startle()
      if (!fine.matches) rig.glance(e.clientX, e.clientY)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerdown', onDown)

    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      rig.dispose()
      rigRef.current = null
      syncRef.current = null
    }
  }, [liftId])

  useEffect(() => {
    rigRef.current?.setPx(size / 240)
  }, [size])

  useEffect(() => {
    expandedRef.current = expanded
  }, [expanded])

  // Drawn once straight away, so the gear shows even while motion is stopped
  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    rig.gear = winterGear
    rig.render()
  }, [winterGear])

  // Snow landing on his head piles up; once it's deep he wipes it off (unless he's being dragged)
  useEffect(() => {
    if (!catchSnow) return
    let wipingUntil = 0
    let nextCatch = performance.now() + 12000 + Math.random() * 15000
    const onSnow = (e: Event) => {
      const rig = rigRef.current
      if (!rig) return
      const depth = rig.addSnow((e as CustomEvent<number>).detail)
      const now = performance.now()
      if (rig.dragging || now < wipingUntil) return
      if (depth >= 1) {
        wipingUntil = now + WIPE_MS
        MOVES.wipe(rig)
      } else if (now > nextCatch && !expandedRef.current) {
        // Not while his panel is open: he's busy talking
        nextCatch = now + CATCH_EVERY_MS * (1 + Math.random())
        wipingUntil = now + 1400
        MOVES.catch(rig)
      }
    }
    window.addEventListener('sqysh-snow', onSnow)
    return () => window.removeEventListener('sqysh-snow', onSnow)
  }, [catchSnow])

  // "Stop motion" freezes him where he stands; he picks up again when it's turned back off
  useEffect(() => {
    motionOffRef.current = motionOff
    syncRef.current?.()
  }, [motionOff])

  // Flaps his mouth open and shut at a slightly uneven pace, so it reads as speech rather than a metronome
  useEffect(() => {
    const rig = rigRef.current
    if (!rig || !talking) return
    let open = false
    let timer: ReturnType<typeof setTimeout>
    const flap = () => {
      open = !open
      if (open) rig.mouth(5 + Math.random() * 3, 3 + Math.random() * 5)
      else rig.mouth(3, 1)
      timer = setTimeout(flap, 80 + Math.random() * 70)
    }
    flap()
    return () => {
      clearTimeout(timer)
      rig.mouth(0, 0)
    }
  }, [talking])

  // A drag owns him until it's let go
  const play = useCallback((move: MoveName) => {
    const rig = rigRef.current
    if (rig && !rig.dragging) MOVES[move](rig)
  }, [])
  useImperativeHandle(ref, () => ({ play }), [play])

  const boop = () => {
    if (suppressClick.current) return // that was a drag
    play('boop')
    onBoop?.()
  }

  // Drag him (mouse only — on touch screens a drag should scroll the page)
  const endDrag = () => {
    const d = dragRef.current
    dragRef.current = null
    if (!d?.moved) return
    rigRef.current?.endDrag()
    suppressClick.current = true
    setTimeout(() => (suppressClick.current = false), 0)
  }

  return (
    <button
      type="button"
      onClick={boop}
      onPointerDown={(e) => {
        if (motionOff || e.pointerType !== 'mouse' || e.button !== 0) return
        dragRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }
      }}
      onPointerMove={(e) => {
        const d = dragRef.current
        if (!d || d.id !== e.pointerId) return
        const dx = e.clientX - d.x,
          dy = e.clientY - d.y
        if (!d.moved) {
          if (Math.hypot(dx, dy) < 5) return
          d.moved = true
          e.currentTarget.setPointerCapture(e.pointerId)
          rigRef.current?.beginDrag()
        }
        rigRef.current?.dragTo(dx, dy)
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      aria-label={label}
      aria-expanded={expanded}
      className="relative z-10 bg-transparent border-none p-0 cursor-pointer select-none"
    >
      <svg
        ref={svgRef}
        width={size}
        height={size * 1.08}
        viewBox="0 0 240 258"
        overflow="visible"
        aria-hidden="true"
        data-snow-catcher={catchSnow ? '' : undefined}
      >
        <defs>
          <linearGradient id={skinId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="170" y2="170" spreadMethod="repeat">
            <stop offset="0" className="[stop-color:var(--color-button-dark)] dark:[stop-color:var(--color-secondary-dark)]" />
            <stop offset="0.5" className="[stop-color:var(--color-primary-light)] dark:[stop-color:var(--color-button-dark)]" />
            <stop offset="1" className="[stop-color:var(--color-button-dark)] dark:[stop-color:var(--color-secondary-dark)]" />
            {/* SVG animation isn't reached by the CSS motion switch, so it's left out while motion is stopped */}
            {!motionOff && (
              <animateTransform
                attributeName="gradientTransform"
                type="translate"
                from="0 0"
                to="170 170"
                dur="5s"
                repeatCount="indefinite"
              />
            )}
          </linearGradient>
          <radialGradient id={glowId}>
            <stop offset="0" stopOpacity="0.55" className="[stop-color:var(--color-button-dark)] dark:[stop-color:var(--color-primary-dark)]" />
            <stop offset="1" stopOpacity="0" className="[stop-color:var(--color-button-dark)] dark:[stop-color:var(--color-primary-dark)]" />
          </radialGradient>
          {/* The hat's own outline, so its wavy stripe stays on the hat */}
          <clipPath id={hatClipId}>
            <path data-part="hatClip" d={REST_FRAME.hat} />
          </clipPath>
          {/* Snow shading from white to icy blue, so it still shows against a white page */}
          <linearGradient id={snowId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#cde5f2" />
          </linearGradient>
          {/* The skirt band, redrawn over a tentacle crossing in front */}
          <clipPath id={clipId}>
            <rect data-part="skirtRect" x="-400" y={REST_FRAME.skirtY} width="1200" height="600" />
          </clipPath>
          {/* Lifts that tentacle off the body: a touch brighter, with a soft shadow cast down onto his tummy only */}
          <filter id={liftId} x="-20%" y="-20%" width="140%" height="160%">
            <feComponentTransfer in="SourceGraphic" result="bright">
              <feFuncR type="linear" slope="1.12" />
              <feFuncG type="linear" slope="1.12" />
              <feFuncB type="linear" slope="1.12" />
            </feComponentTransfer>
            <feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="blur" />
            <feOffset in="blur" dy="6" result="drop" />
            <feComposite in="drop" in2="SourceAlpha" operator="out" result="below" />
            <feFlood floodColor="#000" floodOpacity="0.22" />
            <feComposite in2="below" operator="in" result="shadow" />
            <feMerge>
              <feMergeNode in="shadow" />
              <feMergeNode in="bright" />
            </feMerge>
          </filter>
        </defs>

        {/* First paint is the rig's rest pose; the rig takes over on mount */}
        <g data-part="char" transform={REST_FRAME.char}>
          <ellipse data-part="glow" fill={`url(#${glowId})`} {...REST_FRAME.glow} />
          {TENT_IDS.map((id) => (
            <path key={id} data-part={`t-${id}`} d={REST_FRAME.tents[id]} fill={skin} />
          ))}
          <path data-part="body" d={REST_FRAME.body} fill={skin} />
          {/* Winter gear and snow, drawn by the rig (empty until it fills them in); a tentacle wiping the snow passes in front */}
          {/* Deep navy knit hat (the logo box color) with an ice stripe and a frosty cuff, so it stands out on him in both themes */}
          <path data-part="hat" d={REST_FRAME.hat} className="fill-logo-box" />
          <path data-part="hatStripe" d={REST_FRAME.hatStripe} className="fill-primary-dark" clipPath={`url(#${hatClipId})`} />
          <path data-part="cuff" d={REST_FRAME.cuff} fill="#eaf5fb" stroke="#9cc4dc" strokeWidth={1.5} />
          <path data-part="ribs" d={REST_FRAME.ribs} fill="none" stroke="#9cc4dc" strokeOpacity={0.8} strokeWidth={2.4} strokeLinecap="round" />
          <path data-part="snow" d={REST_FRAME.snow} fill={`url(#${snowId})`} stroke="#8fb8d0" strokeWidth={2.5} strokeLinejoin="round" />
          <path data-part="pompom" d={REST_FRAME.pompom} fill={`url(#${snowId})`} stroke="#9cc4dc" strokeWidth={1.5} />
          <path data-part="skirtOver" d={REST_FRAME.body} fill={skin} clipPath={`url(#${clipId})`} display="none" />
          <g data-part="face" transform={REST_FRAME.face}>
            {/* Chunky knit scarf: the wrap, its folds and stripe, the floppy tails, then the knot over their tops */}
            <path data-part="scarf" d={REST_FRAME.scarf} className="fill-logo-box" />
            <path data-part="scarfStripe" d={REST_FRAME.scarfStripe} className="fill-primary-dark" />
            <path data-part="folds" d={REST_FRAME.folds} fill="none" stroke="#ffffff" strokeOpacity={0.2} strokeWidth={2} strokeLinecap="round" />
            <path data-part="tails" d={REST_FRAME.tails} className="fill-logo-box" />
            <path data-part="tailStripes" d={REST_FRAME.tailStripes} className="fill-primary-dark" />
            <path data-part="fringe" d={REST_FRAME.fringe} fill="none" className="stroke-logo-box" strokeWidth={2.4} strokeLinecap="round" />
            <path data-part="knot" d={REST_FRAME.knot} className="fill-logo-box" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={1.5} />
            <ellipse data-part="eyeL" fill="#0F1115" {...REST_FRAME.eyeL} />
            <ellipse data-part="eyeR" fill="#0F1115" {...REST_FRAME.eyeR} />
            <ellipse data-part="hlL" fill="#FFFFFF" {...REST_FRAME.hlL} />
            <ellipse data-part="hlR" fill="#FFFFFF" {...REST_FRAME.hlR} />
            <path data-part="browL" fill="none" stroke="#0F1115" strokeWidth={5} strokeLinecap="round" {...REST_FRAME.browL} />
            <path data-part="browR" fill="none" stroke="#0F1115" strokeWidth={5} strokeLinecap="round" {...REST_FRAME.browR} />
            <ellipse data-part="mouth" fill="#0F1115" {...REST_FRAME.mouth} />
          </g>
        </g>
      </svg>
    </button>
  )
}
