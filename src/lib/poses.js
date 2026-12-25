// Camera and model poses per screen shape. The assembly's axis runs horizontally on wide
// screens and vertically on tall ones, so the exploded view always has room.
export const isTall = () => window.innerWidth / window.innerHeight < 0.9
const FOV = 30
const D = 15
const halfH = Math.tan((FOV / 2) * Math.PI / 180) * D
const aspect = () => window.innerWidth / window.innerHeight

const REST = { explode: 0, cut: 0, path: 0, fluid: 0, reveal: 1, wire: 0, vis: 1, px: 0, py: 0 }
const fit = (span, frac) => (2 * halfH * aspect() * frac) / span // scale so `span` units fill frac of the width
export const LEN = 7.6
export const EXPLODED = 20.4

const away = (i, n) => ({ ...REST, px: (n === 0 ? -1 : 1) * halfH * aspect() * 2.2, py: 0, scale: 0.7, vis: 0, glow: 0 })
export const hide = (i) => ({ m: { [1 - i]: away(i, 1 - i) } })

export function heroPose(i) {
  const tall = isTall()
  const s = i ? -1 : 1
  const main = tall
    ? { ...REST, scale: fit(LEN, 1.02), rx: 0.2, ry: 0.62 * s, rz: -0.85, glow: 1.6 }
    : { ...REST, scale: Math.min(fit(LEN, 0.6), 1.22), rx: 0.26, ry: 0.6, rz: -0.3, glow: 1.6 }
  return { cam: { dist: D, theta: 0, phi: 0, ox: tall ? 0.08 : 0.4, oy: tall ? 0.36 : 0.02 }, m: { [i]: main, [1 - i]: away(i, 1 - i) }, prod: { on: 0 }, ann: { hero: 1, explode: 0, inner: 0, fluid: 0, prod: 0 } }
}

export function storyPoses(i) {
  const tall = isTall()
  const base = tall ? Math.min(fit(LEN, 0.95), (halfH * 2 * 0.5) / LEN) : Math.min(fit(LEN, 0.56), 1.1)
  const ex = tall ? (halfH * 2 * 0.62) / EXPLODED : fit(EXPLODED, 0.9)
  const rz = tall ? -Math.PI / 2 : 0
  const near = i ? 0.8 : 1 // the gear unit is taller than the spindle, so it needs more room
  return [
    { cam: { ox: 0, oy: tall ? 0.18 : 0.1, theta: 0.35, phi: 0.12 }, m: { scale: base, rx: 0.18, ry: -0.5, rz: tall ? -0.9 : -0.16 } },
    { cam: { ox: tall ? 0 : -0.03, oy: tall ? -0.08 : i ? -0.16 : -0.1, theta: 0, phi: 0.05 }, m: { scale: ex, rx: 0.14, ry: tall ? 0 : -0.2, rz, explode: 1 } },
    { cam: { ox: tall ? 0 : 0.22, oy: tall ? 0.2 : i ? -0.02 : 0.06, theta: -0.1, phi: 0.1 }, m: { scale: (tall ? base * 1.5 : base * 1.24) * near, rx: 0.1, ry: tall ? 0.15 : -0.2, rz: tall ? -0.7 : 0, explode: 0, cut: 1 } },
    { cam: { ox: tall ? 0 : -0.24, oy: tall ? 0.2 : i ? -0.02 : 0.06, theta: 0.14, phi: 0.16 }, m: { scale: (tall ? base * 1.5 : base * 1.24) * near, rx: 0.14, ry: tall ? 0.1 : 0.16, rz: tall ? -0.7 : 0 } },
    { cam: { ox: tall ? 0 : 0.36, oy: tall ? 0.26 : 0.02, theta: 0, phi: 0.02 }, m: { scale: base * 1.05, rx: 0.3, ry: 0.75, rz: tall ? -0.9 : -0.42, cut: 0, explode: 0 } },
  ]
}

export function contactPose(i) {
  const tall = isTall()
  return { cam: { dist: D, theta: 0, phi: 0, ox: tall ? 0 : -0.3, oy: tall ? 0.1 : -0.42 }, m: { [i]: { ...REST, scale: tall ? 0.6 : 0.98, rx: 0.4, ry: 0.55, rz: -0.22, glow: 1.4 }, [1 - i]: away(i, 1 - i) }, prod: { on: 0 }, ann: { hero: 0, explode: 0, inner: 0, fluid: 0, prod: 0 } }
}

export function productPose(i) {
  const tall = isTall()
  const mid = !tall && window.innerWidth < 1100
  return { cam: { dist: D, theta: 0, phi: 0.06, ox: tall ? 0 : mid ? 0.42 : 0.3, oy: tall ? 0.46 : 0.03 }, m: { 0: away(i, 0), 1: away(i, 1) }, prod: { on: 1, scale: tall ? 0.52 : mid ? 0.72 : 1 }, ann: { hero: 0, explode: 0, inner: 0, fluid: 0 } }
}
