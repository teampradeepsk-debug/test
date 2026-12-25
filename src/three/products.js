import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Kit } from './kit.js'
import * as G from './geometry.js'
import { label } from './textures.js'
import { patch } from './materials.js'

// Showroom models. Upright products are revolved around Y; each lists its hotspots
// and, where the real product comes apart, an exploded position per part.
const up = (g) => g.rotateZ(Math.PI / 2)
const rev = (p) => up(G.revolve(p))
const ringY = (...a) => up(G.ring(...a))
const labelMat = (k, o) => patch(new THREE.MeshPhysicalMaterial({ map: label({ accent: k.accentHex, ...o }), roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.2 }))
const wrap = (r, h, y) => new THREE.CylinderGeometry(r, r, h, 96, 1, true, -Math.PI / 2).translate(0, y, 0)
const spot = (k, title, text, part, at) => (k.spots ||= []).push({ title, text, part: k.parts[part].g, at: new THREE.Vector3(...at) })

function drum(k) {
  const m = k.m, b = k.part('body'), H = 1.9
  const p = [[0.0005, -H], [1.18, -H], [1.25, -H - 0.06], [1.32, -H], [1.3, -H + 0.08], [1.3, -0.72], [1.35, -0.66], [1.35, -0.6], [1.3, -0.54], [1.3, 0.54], [1.35, 0.6], [1.35, 0.66], [1.3, 0.72], [1.3, H - 0.1], [1.25, H - 0.1], [1.25, -H + 0.08], [0.0005, -H + 0.08]]
  k.add(b, rev(p), m.paint)
  k.add(b, wrap(1.304, 0.98, 0), labelMat(k, { title: 'PROMECH', sub: 'INDUSTRIAL LUBRICANT' }))
  k.add(b, ringY(1.24, 0, 0, 0.02), m.oil, { pos: [0, 1.25, 0] })
  const lid = k.part('lid', [0, 0.95, 0], { delay: 0.1 })
  k.add(lid, rev([[0.0005, H - 0.16], [1.14, H - 0.16], [1.2, H - 0.05], [1.32, H - 0.05], [1.32, H - 0.01], [1.16, H - 0.01], [1.1, H - 0.12], [0.0005, H - 0.12]]), m.paint)
  const rg = k.part('ring', [0, 1.45, 0], { delay: 0.05 })
  k.add(rg, rev([[1.27, H - 0.12], [1.36, H - 0.12], [1.39, H - 0.06], [1.36, H + 0.04], [1.24, H + 0.04], [1.24, H], [1.33, H], [1.35, H - 0.06], [1.33, H - 0.09], [1.27, H - 0.09]]), m.chrome)
  const bg = k.part('bungs', [0, 2.0, 0], { delay: 0 })
  for (const [x, r] of [[0.72, 0.2], [-0.72, 0.13]]) { k.add(bg, ringY(r, 0, 0, 0.12, 0.02, 40), m.chrome, { pos: [x, H - 0.12, 0] }); k.add(bg, new THREE.BoxGeometry(r * 1.2, 0.05, 0.05), m.black, { pos: [x, H + 0.01, 0] }) }
  spot(k, 'Filling and vent bungs', 'Two threaded openings: one to draw product, one to let air in.', 'bungs', [0.72, H, 0])
  spot(k, 'Rolling hoops', 'Pressed ribs stiffen the shell and carry the drum when it is rolled.', 'body', [0.9, 0.63, 0.99])
  k.fit = 1.05; k.face = 0.06
}
function grease(k) {
  const m = k.m, t = k.part('tube')
  k.add(t, rev([[0.78, -1.6], [0.82, -1.6], [0.82, 1.5], [0.78, 1.5]]), m.paint)
  k.add(t, wrap(0.824, 2.2, 0), labelMat(k, { title: 'PROMECH', sub: 'INDUSTRIAL GREASE', w: 1536, h: 660 }))
  const c = k.part('core', [0, 1.7, 0], { delay: 0.2 })
  const gr = patch(new THREE.MeshPhysicalMaterial({ color: '#b87a1c', roughness: 0.3, clearcoat: 0.8, emissive: '#3a1d00', emissiveIntensity: 0.4 }))
  k.add(c, rev([[0.0005, -1.2], [0.76, -1.2], [0.76, 1.3], [0.7, 1.36], [0.4, 1.4], [0.0005, 1.44]]), gr)
  const pi = k.part('piston', [0, -1.0, 0], { delay: 0.12 })
  k.add(pi, rev([[0.0005, -1.44], [0.6, -1.44], [0.76, -1.52], [0.77, -1.5], [0.77, -1.26], [0.7, -1.22], [0.0005, -1.22]]), m.rubber)
  const e = k.part('end', [0, -1.6, 0], { delay: 0 })
  k.add(e, rev([[0.0005, -1.68], [0.84, -1.68], [0.88, -1.64], [0.88, -1.48], [0.83, -1.46], [0.83, -1.6], [0.0005, -1.6]]), k.accent)
  const n = k.part('cap', [0, 2.6, 0], { delay: 0.05 })
  k.add(n, rev([[0.3, 1.5], [0.84, 1.42], [0.88, 1.46], [0.88, 1.6], [0.8, 1.66], [0.42, 1.74], [0.36, 1.8], [0.36, 2.06], [0.3, 2.06]]), m.alu)
  k.add(n, ringY(0.4, 0, 1.92, 0.26, 0.04), k.accent)
  spot(k, 'Follower piston', 'Pushes the grease forward and keeps air out as the cartridge empties.', 'piston', [0.5, -1.34, 0.55])
  spot(k, 'Threaded outlet', 'Fits the head of a standard cartridge gun.', 'cap', [0, 2.1, 0.3])
  k.fit = 1.05; k.face = 0.06
}
function aerosol(k) {
  const m = k.m, b = k.part('can')
  k.add(b, rev([[0.0005, -1.85], [0.6, -1.9], [0.74, -1.98], [0.8, -1.94], [0.78, -1.86], [0.78, 1.0], [0.8, 1.06], [0.76, 1.1], [0.72, 1.0], [0.72, -1.8], [0.0005, -1.78]]), m.alu)
  k.add(b, wrap(0.785, 2.6, -0.42), labelMat(k, { title: 'PROMECH', sub: 'MAINTENANCE SPRAY', w: 1280, h: 676 }))
  k.add(b, rev([[0.38, 1.42], [0.44, 1.44], [0.46, 1.4], [0.6, 1.28], [0.72, 1.1], [0.76, 1.06], [0.74, 1.04], [0.56, 1.22], [0.4, 1.36]]), m.chrome)
  const v = k.part('valve', [0, 0.65, 0], { delay: 0.14 })
  k.add(v, rev([[0.08, 1.36], [0.38, 1.36], [0.46, 1.42], [0.46, 1.5], [0.38, 1.52], [0.32, 1.42], [0.12, 1.42], [0.12, 1.6], [0.08, 1.6]]), m.chrome)
  k.add(v, new THREE.CylinderGeometry(0.028, 0.028, 2.9, 12), m.white, { pos: [0, -0.1, 0] })
  const a = k.part('act', [0, 1.05, 0], { delay: 0.07 })
  k.add(a, rev([[0.0005, 1.56], [0.22, 1.56], [0.24, 1.6], [0.2, 1.86], [0.14, 1.9], [0.0005, 1.86]]), m.white); k.add(a, G.ring(0.045, 0.02, 0.17, 0.06, 0.005, 24), m.black, { pos: [0, 1.74, 0] })
  const c = k.part('cap', [0, 1.75, 0], { delay: 0 })
  k.add(c, rev([[0.74, 1.08], [0.79, 1.08], [0.79, 2.0], [0.74, 2.08], [0.0005, 2.1], [0.0005, 2.04], [0.72, 2.02]]), k.accent)
  spot(k, 'Valve and dip tube', 'Draws liquid from the base of the can so it empties fully.', 'valve', [0.3, 1.5, 0.3])
  spot(k, 'Dust cap', 'Protects the actuator from accidental discharge.', 'cap', [0.4, 1.8, 0.68])
  k.fit = 1.0; k.face = 0.06
}
function canister(k) {
  const m = k.m, b = k.part('body')
  k.add(b, new RoundedBoxGeometry(2.1, 2.5, 1.35, 6, 0.24), m.paint, { pos: [0, -0.35, 0] })
  k.add(b, new RoundedBoxGeometry(1.8, 0.5, 1.05, 5, 0.2), m.paint, { pos: [0, 0.98, 0] })
  for (const s of [-1, 1]) k.add(b, new THREE.PlaneGeometry(1.6, 1.5), labelMat(k, { title: 'PROMECH', sub: 'SPECIALTY CHEMICAL', w: 1024, h: 960, repeat: 1 }), { pos: [0, -0.4, s * 0.679], rot: [0, s < 0 ? Math.PI : 0, 0] })
  const hd = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.72, 1.1, 0], [-0.66, 1.62, 0], [-0.2, 1.72, 0], [0.2, 1.62, 0], [0.26, 1.1, 0]].map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35), 60, 0.13, 16)
  k.add(b, hd, m.paint)
  k.add(b, rev([[0.2, 1.1], [0.32, 1.1], [0.32, 1.32], [0.28, 1.34], [0.28, 1.6], [0.2, 1.6]]), m.black, { pos: [0.62, 0, 0] })
  const c = k.part('cap', [0, 1.1, 0])
  k.add(c, rev([[0.3, 1.36], [0.38, 1.36], [0.4, 1.4], [0.4, 1.7], [0.36, 1.75], [0.0005, 1.75], [0.0005, 1.7], [0.3, 1.68]]), k.accent, { pos: [0.62, 0, 0] })
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; k.add(c, new THREE.BoxGeometry(0.03, 0.3, 0.03), k.accent, { pos: [0.62 + 0.4 * Math.cos(a), 1.55, 0.4 * Math.sin(a)], rot: [0, -a, 0] }) }
  spot(k, 'Screw closure', 'Seals process chemistry for storage and transport.', 'cap', [0.62, 1.76, 0.2])
  spot(k, 'Carry handle', 'Moulded in line with the centre of gravity.', 'body', [-0.3, 1.8, 0.1])
  k.fit = 1.12
}
function bottle(k) {
  const m = k.m, b = k.part('body'), s = new THREE.Shape()
  s.moveTo(-0.95, -1.9); s.lineTo(0.95, -1.9); s.quadraticCurveTo(1.08, -1.9, 1.08, -1.76); s.lineTo(1.06, 0.7); s.quadraticCurveTo(1.04, 1.3, 0.5, 1.46); s.lineTo(-0.1, 1.5); s.quadraticCurveTo(-0.95, 1.5, -1.05, 0.9); s.lineTo(-1.08, -1.76); s.quadraticCurveTo(-1.08, -1.9, -0.95, -1.9)
  const h = new THREE.Path(); h.moveTo(0.52, -0.05); h.lineTo(0.76, -0.05); h.quadraticCurveTo(0.84, -0.05, 0.84, 0.05); h.lineTo(0.8, 0.86); h.quadraticCurveTo(0.76, 1.02, 0.6, 1.02); h.quadraticCurveTo(0.44, 1.02, 0.44, 0.86); h.lineTo(0.44, 0.05); h.quadraticCurveTo(0.44, -0.05, 0.52, -0.05); s.holes.push(h)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.17, bevelSize: 0.13, bevelOffset: -0.13, bevelSegments: 7, curveSegments: 20 }).translate(0, 0, -0.25)
  k.add(b, g, m.paint)
  const L = new THREE.PlaneGeometry(1.3, 1.55)
  for (const q of [-1, 1]) k.add(b, L, labelMat(k, { title: 'PROMECH', sub: 'AUTOMOTIVE LUBRICANT', w: 1024, h: 1220, repeat: 1 }), { pos: [-0.33 * (q > 0 ? 1 : 1), -0.75, q * 0.423], rot: [0, q < 0 ? Math.PI : 0, 0] })
  k.add(b, rev([[0.18, 1.4], [0.3, 1.4], [0.3, 1.52], [0.24, 1.54], [0.24, 1.82], [0.18, 1.82]]), m.black, { pos: [-0.45, 0, 0] })
  const c = k.part('cap', [0, 1.0, 0])
  k.add(c, rev([[0.26, 1.56], [0.33, 1.56], [0.35, 1.6], [0.35, 1.94], [0.31, 1.99], [0.0005, 1.99], [0.0005, 1.94], [0.26, 1.9]]), k.accent, { pos: [-0.45, 0, 0] })
  spot(k, 'Offset neck', 'Pours close to the filler without glugging.', 'cap', [-0.45, 2.0, 0.1])
  spot(k, 'Grip', 'Balanced for one-handed pouring.', 'body', [0.98, 0.5, 0.3])
  k.fit = 1.08
}
function probe(k) {
  const m = k.m
  const st = k.part('stylus', [0, -1.0, 0], { delay: 0 })
  k.add(st, new THREE.SphereGeometry(0.13, 40, 30), m.ruby, { pos: [0, -2.2, 0] })
  k.add(st, new THREE.CylinderGeometry(0.045, 0.045, 1.0, 20), m.white, { pos: [0, -1.66, 0] })
  k.add(st, rev([[0.0005, -1.2], [0.08, -1.18], [0.11, -1.1], [0.11, -0.92], [0.0005, -0.92]]), m.titanium)
  const hd = k.part('head', [0, -0.4, 0], { delay: 0.1 })
  k.add(hd, rev([[0.0005, -0.94], [0.2, -0.94], [0.3, -0.86], [0.62, -0.5], [0.66, -0.42], [0.66, -0.3], [0.0005, -0.3]]), m.gun)
  const el = k.part('body', [0, 0.25, 0], { delay: 0.05 })
  k.add(el, rev([[0.0005, -0.28], [0.68, -0.28], [0.72, -0.24], [0.72, 0.1], [0.68, 0.13], [0.68, 0.2], [0.72, 0.23], [0.72, 0.98], [0.66, 1.04], [0.0005, 1.04]]), m.black)
  k.add(el, ringY(0.705, 0.6, 0.13, 0.07, 0.01), k.accent)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.add(el, G.ring(0.09, 0, 0, 0.03, 0.01, 24), m.chrome, { pos: [0.7 * Math.cos(a), 0.6, -0.7 * Math.sin(a)], rot: [0, a, 0] }) }
  const sh = k.part('shank', [0, 0.9, 0], { delay: 0.12 })
  k.add(sh, rev([[0.0005, 1.06], [0.62, 1.06], [0.66, 1.1], [0.66, 1.2], [0.58, 1.25], [0.58, 1.31], [0.66, 1.36], [0.66, 1.46], [0.62, 1.5], [0.44, 1.5], [0.28, 2.24], [0.14, 2.26], [0.14, 2.42], [0.2, 2.46], [0.2, 2.56], [0.1, 2.62], [0.0005, 2.62]]), m.steel)
  spot(k, 'Ruby ball stylus', 'A hard, near-perfect sphere touches the part and triggers the reading.', 'stylus', [0.1, -2.2, 0.1])
  spot(k, 'Signal ring', 'Sends the touch to the machine control.', 'body', [0.5, 0.16, 0.5])
  spot(k, 'Taper shank', 'Loads into the spindle like any other tool.', 'shank', [0.3, 1.9, 0.25])
  k.fit = 0.98; k.lift = 0.35
}
function skimmer(k) {
  const m = k.m, b = k.part('drive')
  k.add(b, new RoundedBoxGeometry(1.15, 1.05, 0.95, 5, 0.1), m.gun, { pos: [-0.1, 1.35, -0.55] })
  for (let i = 0; i < 6; i++) k.add(b, new THREE.BoxGeometry(0.9, 0.035, 0.99), m.black, { pos: [-0.1, 1.05 + i * 0.12, -0.55] })
  k.add(b, G.ring(0.42, 0.0, 0, 0.7, 0.05), m.alu, { pos: [-1.35, 1.35, -0.55] })
  k.add(b, new THREE.BoxGeometry(1.5, 0.09, 1.9), m.steel, { pos: [0, 0.78, -0.1] })
  k.add(b, new THREE.BoxGeometry(0.12, 0.7, 0.6), m.steel, { pos: [-0.68, 0.42, -0.6] })
  const zAxis = (g) => g.rotateY(-Math.PI / 2)
  const pl = k.part('pulley', [0, 0, 1.0], { spin: 1, axis: 'z', delay: 0.05, seat: [0, 1.35, 0.4] })
  k.add(pl, zAxis(G.revolve([[0.08, -0.3], [0.4, -0.3], [0.44, -0.27], [0.4, -0.24], [0.4, 0.24], [0.44, 0.27], [0.4, 0.3], [0.08, 0.3]])), m.alu)
  k.add(pl, zAxis(G.ring(0.12, 0, -0.75, 1.15, 0.02, 32)), m.chrome)
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; k.add(pl, zAxis(G.ring(0.07, 0, 0.29, 0.02, 0.005, 20)), m.black, { pos: [0.25 * Math.cos(a), 0.25 * Math.sin(a), 0] }) }
  const lo = k.part('idler', [0, -0.6, 0.4], { spin: 1, axis: 'z', delay: 0.12, seat: [0, -2.0, 0.4] })
  k.add(lo, zAxis(G.revolve([[0.05, -0.28], [0.4, -0.28], [0.4, 0.28], [0.05, 0.28]])), m.steel)
  const be = k.part('belt', [0, 0, 1.7], { delay: 0.1 })
  const st = (r) => { const p = [], n = 24; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; p.push(new THREE.Vector2(r * Math.cos(a), 1.35 + r * Math.sin(a))) } for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; p.push(new THREE.Vector2(r * Math.cos(a), -2.0 + r * Math.sin(a))) } return p }
  const sp = new THREE.Shape(st(0.435)); sp.holes.push(new THREE.Path(st(0.41)))
  k.add(be, new THREE.ExtrudeGeometry(sp, { depth: 0.46, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, 0.17), k.accent)
  const tr = k.part('tray', [1.0, 0, 0.5], { delay: 0.02 })
  const sh = new THREE.Shape([[0.46, 0.52], [1.5, 0.2], [1.5, 0.75], [1.46, 0.75], [1.46, 0.26], [0.46, 0.57]].map((p) => new THREE.Vector2(...p)))
  k.add(tr, new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }).translate(0, 0, 0.1), m.steel)
  k.add(tr, new THREE.BoxGeometry(1.04, 0.42, 0.04), m.steel, { pos: [0.98, 0.5, 0.1] }); k.add(tr, new THREE.BoxGeometry(1.04, 0.42, 0.04), m.steel, { pos: [0.98, 0.5, 0.7] })
  k.add(tr, new THREE.BoxGeometry(0.9, 0.05, 0.54), m.oil, { pos: [0.98, 0.42, 0.4], rot: [0, 0, -0.3] })
  k.add(tr, new THREE.CylinderGeometry(0.09, 0.09, 0.5, 24), m.steel, { pos: [1.35, 0.02, 0.4] })
  spot(k, 'Oil-attracting belt', 'Tramp oil clings to the belt as it leaves the coolant.', 'belt', [0.2, -0.6, 0.63])
  spot(k, 'Wiper and tray', 'Oil is scraped off and drained away. Coolant stays in the tank.', 'tray', [0.9, 0.62, 0.7])
  spot(k, 'Drive unit', 'Turns the belt slowly and continuously.', 'drive', [-0.5, 1.7, -0.1])
  k.fit = 1.02; k.lift = 0.45; k.face = 0.5
}
function bearingP(k) {
  const m = k.m, o = { ro: 1.85, ri: 0.92, w: 0.86, x: -0.43, balls: 10, mats: m }, b = G.bearing(o)
  const out = k.part('outer', [-1.5, 0, 0]), inn = k.part('inner', [1.5, 0, 0], { spin: 1 }), bl = k.part('balls', [0, 0, 0], { spin: 0.4 }), cg = k.part('cage', [0.75, 0, 0], { spin: 0.4 })
  k.add(out, G.revolve(b.outer), m.chrome); k.add(inn, G.revolve(b.inner), m.chrome); bl.g.add(b.balls); cg.g.add(b.cage)
  spot(k, 'Balls', 'Ten hardened balls carry the load at small contact points.', 'balls', [0, 1.0, 1.0]); spot(k, 'Outer ring', 'Pressed into the housing. The groove guides the balls.', 'outer', [0, 1.2, 1.4])
  k.fit = 1.1; k.face = 0.95
}
export const PRODUCTS = { drum, grease, aerosol, canister, bottle, probe, skimmer, bearing: bearingP }
export function buildProduct(name, accent) {
  const k = new Kit(accent)
  ;(PRODUCTS[name] || bearingP)(k)
  // Seat the model on the pedestal
  const box = new THREE.Box3().setFromObject(k.root)
  k.floor = -box.min.y + (k.lift || 0)
  k.explodable = k.order.some((p) => p.ex.lengthSq() > 0)
  // Measure the exploded view too, so it always fits above the pedestal
  k.order.forEach((p) => p.g.position.add(p.ex)); k.root.updateMatrixWorld(true)
  const wide = new THREE.Box3().setFromObject(k.root), d = wide.getSize(new THREE.Vector3())
  k.order.forEach((p) => p.g.position.copy(p.seat))
  k.shrink = Math.min(1, 5.1 / (d.y * k.fit), 5.6 / (d.x * k.fit))
  k.floorOpen = -wide.min.y + 0.12
  return k.finish()
}
