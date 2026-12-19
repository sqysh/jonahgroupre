import type { SqyshRig } from './rig'

// ─── Sqysh moves ──────────────────────────────────────────────────────────────
// Each move sets pose targets on a timeline; the rig's springs fill in the
// motion. Moves don't talk or make noise — speech-bubble lines and the
// unprompted sounds stay with whoever triggers them (see useDesktopStretch,
// useBulkUp), timed to the same beats. `cue` is for per-beat sounds a caller
// wants synced (follow's beckons).

export type MoveName = 'boop' | 'scan' | 'stretch' | 'grow' | 'shrink' | 'follow' | 'present' | 'wipe' | 'catch'
export type Cue = (name: 'beckon', pan: number) => void
type Move = (r: SqyshRig, cue?: Cue) => void

const start = (r: SqyshRig) => {
  r.clearMoves()
  r.restPose()
  r.eyeLock = true
}

// Squash, tentacles flail, eyes squeeze — 0.3s
const boop: Move = (r) => {
  start(r)
  Object.assign(r.pose, { sx: 1.16, sy: 0.84 })
  r.flail(10)
  r.eyeOpen.t = 0.12
  r.mouth(6, 7)
  r.at(90, () => Object.assign(r.pose, { sx: 1, sy: 1 }))
  r.at(170, () => (r.eyeOpen.t = 1.12))
  r.at(320, () => {
    r.eyeOpen.t = 1
    r.mouth(0, 0)
    r.eyeLock = false
  })
}

// "wait… is this a desktop?" — eyes dart left, right, back — 1.4s
const scan: Move = (r) => {
  start(r)
  r.at(250, () => r.look(-8, 1))
  r.at(800, () => r.look(8, 1))
  r.at(1150, () => r.look(0, 0))
  r.at(1400, () => (r.eyeLock = false))
}

// Octopus stretch — 1.6s. Beats: gather in, the big spread (.19), tremble
// (.55), release with tips curling out (.85), relax in a wave (1.05)
const ALL = ['armL', 'armR', 'legL', 'legR'] as const
const stretch: Move = (r) => {
  start(r)
  r.look(0, 0)
  Object.assign(r.pose, { sx: 1.12, sy: 0.82, y: 8 })
  r.limb('armL', { base: -8, curl: 8, len: 0.8, tone: 1.4 })
  r.limb('armR', { base: 8, curl: -8, len: 0.8, tone: 1.4 })
  r.limb('legL', { base: 2, curl: 6, len: 0.8, tone: 1.4 })
  r.limb('legR', { base: -2, curl: -6, len: 0.8, tone: 1.4 })
  r.eyeOpen.t = 0.5
  r.at(190, () => {
    Object.assign(r.pose, { sx: 0.88, sy: 1.2, y: -18 })
    r.limb('armL', { base: -68, curl: -6, len: 1.8, tone: 1.8 })
    r.limb('armR', { base: 68, curl: 6, len: 1.8, tone: 1.8 })
    r.limb('legL', { base: -22, curl: -4, len: 1.6, tone: 1.6 })
    r.limb('legR', { base: 22, curl: 4, len: 1.6, tone: 1.6 })
    ALL.forEach((id) => r.ripple(id, 12))
    r.eyeOpen.t = 0.07
    r.mouth(14, 18)
  })
  r.at(550, () => {
    r.trem.t = 1
    ALL.forEach((id) => r.ripple(id, 6))
  })
  r.at(850, () => {
    r.trem.t = 0
    Object.assign(r.pose, { sx: 1.18, sy: 0.9, y: -2 })
    r.limb('armL', { base: -80, curl: -16, len: 1.5, tone: 1.4 })
    r.limb('armR', { base: 80, curl: 16, len: 1.5, tone: 1.4 })
    r.limb('legL', { base: -30, curl: -10, len: 1.25, tone: 1.3 })
    r.limb('legR', { base: 30, curl: 10, len: 1.25, tone: 1.3 })
    r.eyeOpen.t = 0.35
    r.mouth(4, 3)
  })
  r.at(1050, () => {
    r.restPose()
    r.eyeOpen.t = 0.35
    r.tilt.v -= 1.6
    r.ripple('armL', 14)
    r.ripple('armR', 14)
  })
  r.at(1120, () => {
    r.ripple('legL', 12)
    r.ripple('legR', 12)
  })
  r.at(1150, () => (r.eyeOpen.t = 1.15))
  r.at(1300, () => {
    r.eyeOpen.t = 1
    r.eyeLock = false
  })
}

// Grow — 1.9s. One outer tentacle unfurls long on its own (0), he stares at
// it; the other does too (.65); something's coming (1.0); his body inflates
// into them (1.2) — the caller grows his px size on that beat and the arms
// hold their on-screen size; settle into the new proportions (1.65)
const unfurl = (r: SqyshRig, id: 'armL' | 'armR', side: 1 | -1) => {
  r.limb(id, { base: 32 * side, curl: 8 * side, len: 1.9, thick: 1.35, tone: 1.2 })
  r.kick(id, { len: 6, thick: 4 })
  r.ripple(id, 16)
  r.tilt.v -= 1.1 * side // flinch away from it
  Object.assign(r.pose, { sx: 1.04, sy: 0.96 })
  r.at(120, () => Object.assign(r.pose, { sx: 1, sy: 1 }))
}
const grow: Move = (r) => {
  start(r)
  unfurl(r, 'armR', 1)
  r.at(80, () => {
    r.eyeOpen.t = 1.25
    r.brows(1, -9, 10)
    r.mouth(6, 8)
    r.look(7, 4)
  })
  r.at(650, () => unfurl(r, 'armL', -1))
  r.at(720, () => {
    r.eyeOpen.t = 1.35
    r.mouth(9, 13)
    r.look(-7, 4)
  })
  r.at(1000, () => {
    r.look(0, 0)
    r.trem.t = 0.6
    r.surge.t = 0.4
  })
  r.at(1200, () => {
    r.trem.t = 0
    r.surge.t = 1
    r.lockArms()
    Object.assign(r.pose, { sx: 1.06, sy: 1.06 })
    r.eyeOpen.t = 1.4
    r.mouth(8, 12)
  })
  r.at(1450, () => Object.assign(r.pose, { sx: 1, sy: 1 }))
  r.at(1650, () => {
    r.restPose()
    r.eyeOpen.t = 1.1
  })
  r.at(1800, () => (r.eyeOpen.t = 1))
  r.at(1900, () => (r.eyeLock = false))
}

// Shrink — 0.8s. A sheepish squish, eyes drop. The caller shrinks his px size
const shrink: Move = (r) => {
  start(r)
  Object.assign(r.pose, { sx: 1.08, sy: 0.88 })
  r.look(-4, 4)
  r.eyeOpen.t = 0.8
  r.at(220, () => Object.assign(r.pose, { sx: 1, sy: 1 }))
  r.at(800, () => {
    r.look(0, 0)
    r.eyeOpen.t = 1
    r.eyeLock = false
  })
}

// Follow me — 2s. Turns to the side facing the way he's going and waves you
// on in two quick sets: his trailing tentacle sweeps up and across the front
// of his body to point the way, then back out toward you. Angles run left
// (-82°) → up (-180°) → across to the right (-245°), so it goes over him.
const follow: Move = (r, cue) => {
  start(r)
  r.look(0, 0)
  r.eyeOpen.t = 1.1
  r.at(250, () => {
    r.turn.t = 0.85
    r.pose.sx = 0.95
    r.limb('armL', { base: -82, curl: 4, len: 1.75, tone: 1.6 })
    r.ripple('armL', 8)
    r.look(-6, 0) // glancing back at you
  })
  const GAP = 250
  const sweepSet = (ms: number) => {
    r.at(ms, () => r.setFront('armL', true))
    ;[0, GAP].forEach((d) => {
      r.at(ms + d, () => {
        r.limb('armL', { base: -245, curl: 6, tone: 2.6 }) // across, tip trailing
        cue?.('beckon', 0)
        r.look(5, 1)
      })
      r.at(ms + d + 110, () => r.limb('armL', { curl: -16 })) // flick: this way
      r.at(ms + d + 150, () => {
        r.limb('armL', { base: -82, curl: 4 }) // back out to you
        r.look(-6, 0)
      })
    })
    r.at(ms + 2 * GAP + 120, () => {
      r.setFront('armL', false)
      r.limb('armL', { tone: 1.6 })
    })
  }
  sweepSet(420)
  sweepSet(1250)
  r.at(2050, () => {
    r.restPose()
    r.eyeLock = false
  })
}

// Present — 0.6s. New content springs out from behind him (the home stage's
// view change): a squash, a little hop, both outer tentacles flick out to
// the sides, then settle
const present: Move = (r) => {
  start(r)
  Object.assign(r.pose, { sx: 1.08, sy: 0.92 })
  r.at(80, () => {
    Object.assign(r.pose, { sx: 0.96, sy: 1.06, y: -6 })
    r.limb('armL', { base: -75, curl: -10, len: 1.45, tone: 1.6 })
    r.limb('armR', { base: 75, curl: 10, len: 1.45, tone: 1.6 })
    r.ripple('armL', 10)
    r.ripple('armR', 10)
    r.eyeOpen.t = 1.12
  })
  r.at(380, () => r.restPose())
  r.at(600, () => (r.eyeLock = false))
}

// Wipe — 1.8s. Snow has piled up on his head: he rolls his eyes up at it, shoots
// his left tentacle up long and thin beside his head, then curls it down over his
// crown to the right, twice, each pass pushing snow off that side (onShed drops it
// down the page), then shivers off the last of it. The arm anchors low on his
// skirt, so it needs ~4.6× its length to reach over: pointing up (-178°) with a
// slight bend it stands above his head; turned to -160° and bent the most a joint
// allows (-22° each), the chain arcs over the crown and its tip lands right of centre
const UP = { base: -178, curl: -6 }
const OVER = { base: -160, curl: -22 }
const shed = (r: SqyshRig, keep: number) => {
  const before = r.snow.t
  r.snow.t = before * keep
  r.onShed?.(before - r.snow.t)
}
const wipe: Move = (r) => {
  start(r)
  r.look(-2, -4)
  r.brows(1, -7, 8)
  r.eyeOpen.t = 1.15
  r.mouth(3, 2)
  r.at(200, () => {
    r.setFront('armL', true)
    r.limb('armL', { ...UP, len: 4.6, thick: 0.6, tone: 2.4 })
    r.ripple('armL', 6)
  })
  ;[480, 880].forEach((ms, pass) => {
    r.at(ms, () => {
      r.limb('armL', OVER)
      r.look(6, -2)
    })
    r.at(ms + 160, () => shed(r, pass === 0 ? 0.4 : 0))
    r.at(ms + 260, () => {
      r.limb('armL', UP)
      r.look(-2, -4)
    })
  })
  r.at(1220, () => {
    r.restPose()
    r.trem.t = 0.9
    r.eyeOpen.t = 0.3
    r.mouth(5, 4)
  })
  r.at(1500, () => {
    r.trem.t = 0
    r.eyeOpen.t = 1.12
    r.mouth(0, 0)
  })
  r.at(1750, () => {
    r.eyeOpen.t = 1
    r.eyeLock = false
  })
}

// Catch — 1.3s. A flake's coming down: he tips back and looks up, stretches up with
// his mouth wide open, gulps it, then squints happily
const catchFlake: Move = (r) => {
  start(r)
  r.look(2, -6)
  r.eyeOpen.t = 1.12
  r.at(160, () => {
    Object.assign(r.pose, { sx: 0.95, sy: 1.07, y: -7 })
    r.tilt.t = -0.07
    r.mouth(6, 8)
  })
  r.at(560, () => {
    Object.assign(r.pose, { sx: 1.06, sy: 0.94, y: 0 })
    r.tilt.t = 0
    r.mouth(2.5, 1.5)
  })
  r.at(720, () => {
    Object.assign(r.pose, { sx: 1, sy: 1 })
    r.look(0, 0)
    r.eyeOpen.t = 0.3
    r.mouth(4, 2)
  })
  r.at(1150, () => r.restPose())
  r.at(1300, () => (r.eyeLock = false))
}

export const MOVES: Record<MoveName, Move> = { boop, scan, stretch, grow, shrink, follow, present, wipe, catch: catchFlake }
