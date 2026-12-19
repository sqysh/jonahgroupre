export type Pt = { x: number; y: number }

export const rad = (d: number) => (d * Math.PI) / 180
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const f1 = (v: number) => v.toFixed(1)

// Smooth open line through points, ends held in place (Catmull-Rom → cubic Bézier)
export const openSmooth = (P: Pt[]) => {
  const n = P.length
  let d = `M${f1(P[0].x)},${f1(P[0].y)}`
  for (let i = 0; i < n - 1; i++) {
    const p0 = P[Math.max(0, i - 1)],
      p1 = P[i],
      p2 = P[i + 1],
      p3 = P[Math.min(n - 1, i + 2)]
    d +=
      `C${f1(p1.x + (p2.x - p0.x) / 6)},${f1(p1.y + (p2.y - p0.y) / 6)} ` +
      `${f1(p2.x - (p3.x - p1.x) / 6)},${f1(p2.y - (p3.y - p1.y) / 6)} ${f1(p2.x)},${f1(p2.y)}`
  }
  return d
}

// Smooth closed outline through points (Catmull-Rom → cubic Bézier)
export const closedSmooth = (P: Pt[]) => {
  const n = P.length
  let d = `M${f1(P[0].x)},${f1(P[0].y)}`
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n],
      p1 = P[i],
      p2 = P[(i + 1) % n],
      p3 = P[(i + 2) % n]
    d +=
      `C${f1(p1.x + (p2.x - p0.x) / 6)},${f1(p1.y + (p2.y - p0.y) / 6)} ` +
      `${f1(p2.x - (p3.x - p1.x) / 6)},${f1(p2.y - (p3.y - p1.y) / 6)} ${f1(p2.x)},${f1(p2.y)}`
  }
  return d + 'Z'
}
