import gsap from 'gsap'

// The single source of truth for the 3D world. GSAP timelines tween these plain numbers
// and the scene reads them every frame, so all motion belongs to GSAP and reverses exactly.
const model = (o) => ({ px: 0, py: 0, scale: 1, rx: 0, ry: 0, rz: 0, spin: 1, explode: 0, cut: 0, path: 0, fluid: 0, reveal: 1, wire: 0, glow: 1, vis: 1, ...o })

export const stage = {
  cam: { dist: 15, theta: 0, phi: 0, ox: 0, oy: 0 },
  par: { x: 0, y: 0, amt: 1 },
  m: [model({}), model({})],
  prod: { on: 0, scale: 1, ry: 0.5, rx: 0.12, zoom: 1, explode: 0, y: 0, swap: 0, idle: 1 },
  ann: { hero: 0, explode: 0, inner: 0, fluid: 0, prod: 0 },
  env: 1,
}

// Sections register while they are on screen. With none registered the renderer stops.
const visible = new Set()
export const showStage = (key, on) => { on ? visible.add(key) : visible.delete(key) }
export const stageVisible = () => visible.size > 0

const nums = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'number')) // leave GSAP's own bookkeeping behind
export const snapshot = () => ({ cam: nums(stage.cam), prod: nums(stage.prod), ann: nums(stage.ann), m: stage.m.map(nums) })

// Shots outlive the component that starts them, so they are created outside any GSAP context
// (which would undo them on unmount) and tracked here. Scroll timelines are never touched.
export const free = (fn) => { const c = gsap.core.context?.(); return c ? c.ignore(fn) : fn() }
let shot = null
const stop = () => { shot?.kill(); shot = null }

/** Tween several branches of the stage together. pose = { cam, m:{0:{},1:{}}, prod, ann } */
export const poseTo = (pose, { delay = 0, ...opts } = {}) => free(() => {
  stop()
  const t = gsap.timeline({ delay }), o = { duration: 1.2, ease: 'power4.out', overwrite: false, ...opts }
  for (const k of ['cam', 'prod', 'ann']) if (pose[k]) t.to(stage[k], { ...pose[k], ...o }, 0)
  if (pose.m) for (const i in pose.m) t.to(stage.m[i], { ...pose.m[i], ...o }, 0)
  return (shot = t)
})
export function poseSet(pose) {
  stop()
  for (const k of ['cam', 'prod', 'ann']) if (pose[k]) Object.assign(stage[k], pose[k])
  if (pose.m) for (const i in pose.m) Object.assign(stage.m[i], pose.m[i])
}

// ?capture exposes the camera, for taking the still images used where WebGL is unavailable
if (new URLSearchParams(location.search).has('capture')) window.__shot = { set: poseSet, get: snapshot }
