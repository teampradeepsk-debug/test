import * as THREE from 'three'
import { materials, accentMat, coverOf, flowMaterial } from './materials.js'
import * as G from './geometry.js'

/** A mechanical model: named parts with a seat, an exploded position and an optional spin. */
export class Kit {
  constructor(accent = '#ED1C24') {
    this.root = new THREE.Group()
    this.parts = {}
    this.order = []
    this.anchors = []
    this.flows = []   // { mesh, curve, kind: 'path' | 'fluid' }
    this.covers = []
    this.lines = []
    this.m = materials()
    this.accentHex = accent
    this.accent = accentMat(accent)
  }
  part(id, ex = [0, 0, 0], { spin = 0, delay = 0, seat = [0, 0, 0], axis = 'x' } = {}) {
    const g = new THREE.Group()
    g.name = id
    const p = { g, seat: new THREE.Vector3(...seat), ex: new THREE.Vector3(...ex), spin, delay, axis }
    g.position.copy(p.seat)
    this.parts[id] = p
    this.order.push(p)
    this.root.add(g)
    return p
  }
  add(part, geo, mat, { pos, rot, edges = 0 } = {}) {
    const o = new THREE.Mesh(geo, mat)
    if (pos) o.position.set(...pos)
    if (rot) o.rotation.set(...rot)
    o.castShadow = o.receiveShadow = true
    part.g.add(o)
    if (edges) o.userData.edges = edges
    return o
  }
  /** Revolved part with a removable sector, its cut faces painted like a workshop cutaway. */
  section(part, profile, mat, edges = 30) {
    const [a, l] = CUT
    this.add(part, G.revolve(profile, a + l, Math.PI * 2 - l), mat, { edges })
    const c = this.add(part, G.revolve(profile, a, l), coverOf(mat), { edges })
    this.covers.push(c)
    for (const phi of [a, a + l]) {
      const f = this.add(part, G.cutFace(profile, phi), this.cutPaint())
      f.castShadow = false
      this.covers.push({ face: f })
    }
  }
  coverMat(name) { return coverOf(this.m[name]) }
  cutPaint() {
    if (!this._cut) { this._cut = this.accent.clone(); this._cut.side = THREE.DoubleSide; this._cut.roughness = 0.62; this._cut.color.multiplyScalar(0.42); this._cut.clearcoat = 0.3 }
    return this._cut
  }
  bolts(part, n, R, x, r = 0.07, phase = 0) {
    const head = G.ring(r, r * 0.5, 0, r * 1.5, 0.012, 20)
    const core = new THREE.CylinderGeometry(r * 0.52, r * 0.52, 0.01, 6).rotateZ(Math.PI / 2)
    const a = new THREE.InstancedMesh(head, this.m.chrome, n), b = new THREE.InstancedMesh(core, this.m.black, n), m = new THREE.Matrix4()
    const s = part.boltDir ?? 1
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 + phase, y = R * Math.cos(t), z = R * Math.sin(t)
      a.setMatrixAt(i, m.makeTranslation(x - (s < 0 ? r * 1.5 : 0), y, z)); b.setMatrixAt(i, m.makeTranslation(x + s * r * 0.5, y, z))
    }
    a.castShadow = true
    part.g.add(a, b)
  }
  bearing(part, o, cut = true) {
    const b = G.bearing({ ...o, mats: this.m })
    cut ? this.section(part, b.outer, this.m.chrome, 0) : this.add(part, G.revolve(b.outer), this.m.chrome, { edges: 30 })
    const spin = new THREE.Group(), roll = new THREE.Group()
    const inner = new THREE.Mesh(G.revolve(b.inner), this.m.chrome)
    inner.castShadow = inner.receiveShadow = true; inner.userData.edges = 30
    spin.add(inner); roll.add(b.balls, b.cage)
    part.g.add(spin, roll)
    part.inner = spin; part.roll = roll
  }
  flow(kind, pts, r, { color, dash, tension, seg } = {}) {
    const mat = flowMaterial(color || (kind === 'fluid' ? '#ffa51f' : this.accentHex), { dash, glow: kind === 'fluid' ? 1.15 : 1.5 })
    const mesh = new THREE.Mesh(G.tube(pts, r, seg || 200, tension), mat)
    mesh.visible = false; mesh.renderOrder = 3
    this.root.add(mesh)
    this.flows.push({ mesh, mat, kind, curve: G.curve(pts, tension) })
  }
  anchor(group, text, partId, at, side = 1, mobile = true) { this.anchors.push({ group, text, part: this.parts[partId]?.g || this.root, still: !!this.parts[partId]?.spin, at: new THREE.Vector3(...at), side, mobile }) }
  finish() {
    // Drops that ride the lubricant paths
    const fl = this.flows.filter((f) => f.kind === 'fluid')
    if (fl.length) {
      this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 12, 10), this.m.oil, 42)
      this.drops.frustumCulled = false; this.drops.visible = false
      this.root.add(this.drops)
      this.dropCurves = fl.map((f) => f.curve)
    }
    return this
  }
  /** Blueprint edges, built only when a wireframe is first needed. */
  buildEdges() {
    if (this.lineMat) return
    this.lineMat = new THREE.LineBasicMaterial({ color: '#A7ADB4', transparent: true, opacity: 0.5, depthWrite: false })
    const add = []
    this.root.traverse((o) => { if (o.userData.edges) add.push(o) })
    add.forEach((o) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, o.userData.edges), this.lineMat); l.position.copy(o.position); l.rotation.copy(o.rotation); o.parent.add(l); this.lines.push(l) })
  }
  dispose() {
    this.root.traverse((o) => { o.geometry?.dispose?.(); if (o.isInstancedMesh) o.dispose() })
    this.flows.forEach((f) => f.mat.dispose()); this.lineMat?.dispose(); this._cut?.dispose()
    this.root.removeFromParent()
  }
}
// Sector removed by the cutaway: from just past the top round to just below the front.
export const CUT = [-1.78, 2.05]
export const CUT_DIR = new THREE.Vector3(0, -Math.sin(CUT[0] + CUT[1] / 2), Math.cos(CUT[0] + CUT[1] / 2))
