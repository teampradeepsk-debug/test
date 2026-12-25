import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// Every part is modelled around the X axis, the way it sits in the assembly.
export const quality = { seg: 80 }
const crease = (g, a = 0.55) => toCreasedNormals(g, a)
const v2 = (p) => p.map(([r, x]) => new THREE.Vector2(r, x))

/** Revolve a closed [radius, x] profile. from/len select a sector for cutaways. */
export function revolve(profile, from = 0, len = Math.PI * 2, seg = quality.seg) {
  const pts = v2([...profile, profile[0]])
  const g = new THREE.LatheGeometry(pts, Math.max(8, Math.round((seg * len) / (Math.PI * 2))), from, len)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4 * (len / (Math.PI * 2)))
  g.rotateZ(-Math.PI / 2)
  return crease(g)
}
/** The flat machined face where a sector was cut. */
export function cutFace(profile, phi) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(v2(profile)))
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const r = p.getX(i), y = p.getY(i); p.setXYZ(i, y, -r * Math.sin(phi), r * Math.cos(phi)) }
  g.computeVertexNormals()
  return g
}
/** Chamfered ring or solid disc, starting at x. */
export const ringP = (ro, ri, x, w, c = 0.03) => {
  c = Math.min(c, w * 0.3, (ro - ri) * 0.35)
  return ri > 0
    ? [[ri, x + c], [ri + c, x], [ro - c, x], [ro, x + c], [ro, x + w - c], [ro - c, x + w], [ri + c, x + w], [ri, x + w - c]]
    : [[0.0005, x], [ro - c, x], [ro, x + c], [ro, x + w - c], [ro - c, x + w], [0.0005, x + w]]
}
export const ring = (ro, ri, x, w, c, seg) => revolve(ringP(ro, ri, x, w, c), 0, Math.PI * 2, seg)

/** Extrude a [y,z] outline along X. twist turns it along the way (helical gears, cutters). */
export function extrudeX(points, width, { twist = 0, holes = [], bevel = 0.02, steps = 1, angle = 0.5 } = {}) {
  const s = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)))
  holes.forEach((h) => s.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b)))))
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, steps, curveSegments: 12 })
  g.translate(0, 0, bevel)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getX(i), z = p.getY(i), x = p.getZ(i), a = (twist * x) / width
    p.setXYZ(i, x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a))
  }
  return crease(g, angle)
}
export const circle = (r, n = 48, cy = 0, cz = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cy + r * Math.cos(a), cz + r * Math.sin(a)] })

export function gearOutline(z, ro, rr, phase = 0) {
  const pts = [], w = (Math.PI * 2) / z, d = ro - rr
  for (let i = 0; i < z; i++) {
    const a = i * w + phase
    for (const [k, r] of [[-0.3, rr], [-0.25, rr + d * 0.1], [-0.19, rr + d * 0.5], [-0.11, ro], [0.11, ro], [0.19, rr + d * 0.5], [0.25, rr + d * 0.1], [0.3, rr]])
      pts.push([r * Math.cos(a + k * w), r * Math.sin(a + k * w)])
  }
  return pts
}
export const gear = (z, ro, rr, width, hole, twist, phase) =>
  extrudeX(gearOutline(z, ro, rr, phase), width, { twist, holes: [circle(hole)], steps: Math.abs(twist) > 0 ? 10 : 1, bevel: 0.025, angle: 0.42 })

/** Rolling bearing built from its real parts. Returns meshes to add to a holder. */
export function bearing({ ro, ri, w, x, balls = 12, mats, cut }) {
  const mid = (ro + ri) / 2, t = (ro - ri), br = t * 0.29, c = w / 2, g = br * 0.75, lip = t * 0.24
  const outer = [[ro - lip, x + 0.01], [ro - 0.02, x], [ro, x + 0.02], [ro, x + w - 0.02], [ro - 0.02, x + w], [ro - lip, x + w - 0.01], [ro - lip, x + c + g], [ro - lip + br * 0.35, x + c + g * 0.5], [ro - lip + br * 0.45, x + c], [ro - lip + br * 0.35, x + c - g * 0.5], [ro - lip, x + c - g]]
  const inner = [[ri + 0.02, x], [ri + lip, x + 0.01], [ri + lip, x + c - g], [ri + lip - br * 0.35, x + c - g * 0.5], [ri + lip - br * 0.45, x + c], [ri + lip - br * 0.35, x + c + g * 0.5], [ri + lip, x + c + g], [ri + lip, x + w - 0.01], [ri + 0.02, x + w], [ri, x + w - 0.02], [ri, x + 0.02]]
  const ballGeo = new THREE.SphereGeometry(br, 20, 14)
  const inst = new THREE.InstancedMesh(ballGeo, mats.chrome, balls)
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < balls; i++) { const a = (i / balls) * Math.PI * 2; inst.setMatrixAt(i, m4.makeTranslation(x + c, mid * Math.cos(a), mid * Math.sin(a))) }
  inst.castShadow = true
  const cage = new THREE.Mesh(ring(mid + t * 0.045, mid - t * 0.045, x + c - br * 0.95, br * 1.9, 0.01), mats.brass)
  return { outer, inner, balls: inst, cage }
}

/** End mill cross-section with n flutes. */
export function fluteOutline(r, n = 4, res = 18) {
  const pts = []
  for (let i = 0; i < n * res; i++) {
    const a = (i / (n * res)) * Math.PI * 2, k = ((i % res) / res)
    const q = k < 0.82 ? r * (0.58 + 0.42 * Math.pow(1 - k / 0.82, 0.6)) : r * (0.58 + 0.42 * Math.pow((k - 0.82) / 0.18, 1.4))
    pts.push([q * Math.cos(a), q * Math.sin(a)])
  }
  return pts
}
export const tube = (pts, r, seg = 160, tension = 0.12) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension), seg, r, 12, false)
export const curve = (pts, tension = 0.12) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension)
