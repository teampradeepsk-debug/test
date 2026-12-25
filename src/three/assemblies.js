import * as THREE from 'three'
import { Kit } from './kit.js'
import * as G from './geometry.js'
import { fluteOutline } from './geometry.js'

/** Machine tool spindle. Tool at -x, drawbar at +x. */
export function buildSpindle(accent) {
  const k = new Kit(accent), m = k.m
  // cutter
  const mill = k.part('tool', [-5.1, 0, 0], { spin: 1, delay: 0 })
  k.add(mill, G.extrudeX(fluteOutline(0.21), 0.95, { twist: 2.4, bevel: 0, steps: 26, angle: 0.7 }), m.titanium, { pos: [-3.95, 0, 0], edges: 40 })
  k.add(mill, G.ring(0.21, 0, -3.02, 0.5), m.chrome, { edges: 30 })
  // tool holder
  const holder = k.part('holder', [-3.95, 0, 0], { spin: 1, delay: 0.05 })
  k.add(holder, G.revolve([[0.21, -3.0], [0.38, -3.0], [0.42, -2.95], [0.42, -2.62], [0.36, -2.6], [0.36, -2.5], [0.5, -2.42], [0.5, -2.2], [0.62, -2.18], [0.64, -2.16], [0.64, -2.06], [0.56, -2.02], [0.56, -1.97], [0.64, -1.93], [0.64, -1.82], [0.62, -1.8], [0.46, -1.8], [0.26, -1.02], [0.12, -1.0], [0.12, -0.8], [0.0005, -0.8], [0.0005, -2.6], [0.21, -2.6]]), m.steel, { edges: 30 })
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.add(holder, new THREE.BoxGeometry(0.26, 0.05, 0.13), m.black, { pos: [-2.79, 0.41 * Math.cos(a), 0.41 * Math.sin(a)], rot: [a, 0, 0] }) }
  // nose cap and bolts
  const nose = k.part('nose', [-3.55, 0, 0], { delay: 0.1 })
  k.section(nose, [[0.66, -1.78], [1.02, -1.78], [1.12, -1.68], [1.12, -1.5], [0.98, -1.5], [0.98, -1.44], [0.7, -1.44], [0.7, -1.52], [0.66, -1.56]], m.gun)
  k.section(nose, G.ringP(1.125, 1.06, -1.62, 0.05, 0.01), k.accent, 0)
  const nb = k.part('nosebolts', [-4.05, 0, 0], { delay: 0.08 }); nb.boltDir = -1
  k.bolts(nb, 8, 0.89, -1.78, 0.055, 0.2)
  // front bearing pair
  const b1 = k.part('b1', [-3.2, 0, 0], { delay: 0.16 }), sp = k.part('spacer', [-2.95, 0, 0], { delay: 0.2 }), b2 = k.part('b2', [-2.7, 0, 0], { delay: 0.24 })
  k.bearing(b1, { ro: 0.98, ri: 0.54, w: 0.36, x: -1.42, balls: 16 })
  k.section(sp, G.ringP(0.98, 0.86, -1.04, 0.2, 0.02), m.alu, 0); k.add(sp, G.ring(0.64, 0.54, -1.04, 0.2, 0.02), m.alu)
  k.bearing(b2, { ro: 0.98, ri: 0.54, w: 0.36, x: -0.82, balls: 16 })
  // housing with cooling grooves
  const h = k.part('housing', [-1.7, 0, 0], { delay: 0 })
  const prof = [[0.985, -1.44], [1.5, -1.44], [1.54, -1.4], [1.54, -1.12], [1.5, -1.08], [1.28, -1.08], [1.26, -1.05]]
  for (let i = 0; i < 9; i++) { const x = -0.72 + i * 0.25; prof.push([1.26, x], [1.17, x + 0.03], [1.17, x + 0.12], [1.26, x + 0.15]) }
  prof.push([1.26, 1.95], [1.34, 2.0], [1.36, 2.04], [1.36, 2.38], [1.32, 2.42], [0.86, 2.42], [0.86, 1.62], [0.96, 1.6], [0.96, -0.42], [0.985, -0.44])
  k.section(h, prof, m.alu)
  k.bolts(h, 12, 1.4, -1.44 + 0.36, 0.06, 0.13)
  for (const x of [0.2, 2.2]) { k.add(h, new THREE.CylinderGeometry(0.1, 0.12, 0.2, 6), m.brass, { pos: [x, -1.33, -0.35], rot: [0.25, 0, 0] }) }
  // stator with copper end windings
  const st = k.part('stator', [1.35, 0, 0], { delay: 0.12 })
  k.section(st, G.ringP(0.955, 0.7, -0.12, 1.25, 0.02), m.gun)
  for (const x of [-0.3, 1.14]) k.section(st, [[0.72, x + 0.04], [0.77, x], [0.88, x], [0.93, x + 0.05], [0.93, x + 0.11], [0.88, x + 0.17], [0.77, x + 0.17], [0.72, x + 0.13]], m.copper, 0)
  // shaft and rotor
  const sh = k.part('shaft', [5.0, 0, 0], { spin: 1, delay: 0.16 })
  k.add(sh, G.revolve([[0.47, -1.79], [0.62, -1.79], [0.64, -1.77], [0.64, -1.5], [0.6, -1.46], [0.538, -1.44], [0.538, -0.36], [0.5, -0.33], [0.5, 1.4], [0.46, 1.44], [0.46, 2.3], [0.4, 2.34], [0.4, 2.72], [0.37, 2.75], [0.14, 2.75], [0.14, -0.7], [0.29, -1.0]]), m.chrome, { edges: 30 })
  k.add(sh, G.ring(0.67, 0.5, -0.08, 1.17, 0.02), m.titanium, { edges: 30 })
  for (const x of [-0.14, 1.09]) k.add(sh, G.ring(0.66, 0.5, x, 0.06, 0.01), m.copper)
  // rear bearing, cap, drawbar unit
  const b3 = k.part('b3', [5.9, 0, 0], { delay: 0.2 })
  k.bearing(b3, { ro: 0.855, ri: 0.46, w: 0.34, x: 1.72, balls: 14 })
  const cap = k.part('cap', [6.0, 0, 0], { delay: 0.12 })
  k.section(cap, [[0.45, 2.42], [1.2, 2.42], [1.26, 2.48], [1.26, 2.62], [1.18, 2.7], [0.7, 2.74], [0.45, 2.74]], m.gun)
  k.bolts(cap, 8, 1.04, 2.69, 0.055)
  const dr = k.part('drawbar', [6.35, 0, 0], { delay: 0.06 })
  k.add(dr, G.revolve([[0.0005, 2.76], [0.5, 2.76], [0.54, 2.8], [0.54, 3.3], [0.48, 3.36], [0.3, 3.36], [0.3, 3.55], [0.26, 3.58], [0.0005, 3.58]]), m.carbon, { edges: 30 })
  k.add(dr, G.ring(0.555, 0.5, 3.02, 0.07, 0.01), k.accent)
  // measured oil to each bearing, from one inlet
  const u = (r) => [r * 0.93, r * 0.36], line = (x) => [[2.2, ...u(1.95)], [2.2, ...u(1.2)], [2.1, ...u(1.1)], [x + 0.16, ...u(1.1)], [x + 0.02, ...u(1.08)], [x, ...u(0.98)], [x, ...u(0.78)]]
  const loop = (x, r) => Array.from({ length: 33 }, (_, i) => { const a = 0.37 + (i / 32) * 6.1; return [x, r * Math.cos(a), r * Math.sin(a)] })
  for (const x of [-1.24, -0.64]) { k.flow('fluid', line(x), 0.034, { tension: 0.05 }); k.flow('fluid', loop(x + 0.13, 0.77), 0.026, { tension: 0.5 }) }
  k.flow('fluid', [[2.2, ...u(1.95)], [2.2, ...u(1.2)], [2.05, ...u(1.06)], [1.9, ...u(1.0)], [1.89, ...u(0.68)]], 0.034, { tension: 0.05 }); k.flow('fluid', loop(2.03, 0.665), 0.026, { tension: 0.5 })
  // torque from rotor to cutter
  const helix = Array.from({ length: 120 }, (_, i) => { const t = i / 119, x = 1.05 - t * 4.75, a = t * 34; const r = x > -0.08 ? 0.685 : x > -0.4 ? 0.6 : x > -1.46 ? 0.565 : x > -2.2 ? 0.67 : x > -2.5 ? 0.53 : x > -3 ? 0.46 : 0.25; return [x, r * Math.cos(a), r * Math.sin(a)] })
  k.flow('path', helix, 0.021, { dash: 46, tension: 0.5, seg: 900 })

  k.anchor('hero', 'Tool holder', 'holder', [-2.2, 0.6, 0.2], 1, false)
  k.anchor('hero', 'Spindle housing', 'housing', [0.4, 1.2, 0.4], 1)
  k.anchor('hero', 'Rear bearing seat', 'housing', [2.2, -1.1, 0.8], -1, false)
  k.anchor('explode', 'Cutter', 'tool', [-3.4, 0.2, 0], 1)
  k.anchor('explode', 'Tool holder', 'holder', [-2.0, -0.62, 0], -1, false)
  k.anchor('explode', 'Nose seal cap', 'nose', [-1.6, 1.1, 0], 1, false)
  k.anchor('explode', 'Front bearings', 'spacer', [-0.94, -0.95, 0], -1)
  k.anchor('explode', 'Housing', 'housing', [0.4, 1.26, 0], 1)
  k.anchor('explode', 'Stator', 'stator', [0.5, -0.95, 0], -1, false)
  k.anchor('explode', 'Shaft and rotor', 'shaft', [0.6, 0.66, 0], 1)
  k.anchor('explode', 'Rear bearing', 'b3', [1.9, -0.84, 0], -1, false)
  k.anchor('explode', 'Drawbar unit', 'drawbar', [3.1, 0.54, 0], 1, false)
  k.anchor('inner', 'Rotor drives the shaft', 'shaft', [0.6, 0.6, 0.35], 1)
  k.anchor('inner', 'Bearings hold it true', 'b1', [-1.24, -0.3, 0.8], -1)
  k.anchor('fluid', 'Oil inlet', 'housing', [2.2, 1.7, 0.66], 1)
  k.anchor('fluid', 'Measured supply per bearing', 'b2', [-0.64, 0.9, 0.36], 1, false)
  k.anchor('fluid', 'Film at the rolling contact', 'b1', [-1.12, -0.2, 0.76], -1)
  return k.finish()
}

export const BUILDERS = { spindle: buildSpindle }
