// Global feel — the playground's "squish" and "wobble" sliders at their defaults
export const K_MUL = 0.94
export const Z_MUL = 0.85

// A damped spring: x chases t. wobbly springs take the rig's damping scale
// (reduced motion turns it up so nothing overshoots)
export type Spring = { x: number; v: number; t: number; k: number; z: number; wobbly: boolean }

export const spring = (x: number, k: number, z: number, wobbly = true): Spring => ({
  x,
  v: 0,
  t: x,
  k,
  z,
  wobbly
})

export const stepSpring = (s: Spring, h: number, zMul: number) => {
  const k = s.k * K_MUL
  const z = s.wobbly ? s.z * zMul : s.z
  s.v += (k * (s.t - s.x) - 2 * z * Math.sqrt(k) * s.v) * h
  s.x += s.v * h
}
