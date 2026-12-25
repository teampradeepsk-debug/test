import * as THREE from 'three'
import { isTall } from '../lib/poses.js'

// Projects points on the 3D models to screen space and moves plain DOM nodes there,
// so labels stay sharp, selectable by assistive tech where needed, and cost no draw calls.
const NS = 'http://www.w3.org/2000/svg'
let host, svg, sets = [[], []], spots = [], spotEls = []
const smooth = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t) }

function make(a) {
  const el = document.createElement('div'); el.className = 'tag'; el.textContent = a.text
  const line = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', 3)
  host.append(el); svg.append(line, dot)
  return { ...a, el, line, dot, w: 0 }
}
export const overlay = {
  mount(node) { host = node; svg = document.createElementNS(NS, 'svg'); host.append(svg); sets = sets.map((s) => s.map((a) => (a.el ? a : make(a)))) },
  setAnchors(i, anchors) { sets[i].forEach((a) => { a.el?.remove(); a.line?.remove(); a.dot?.remove() }); sets[i] = host ? anchors.map(make) : anchors },
  setSpots(list) { spots = list; this.onSpots?.(list) },
  spotEls(els) { spotEls = els },
  update(cam, size, stage, v) {
    if (!host) return
    const tall = isTall(), W = size.width, H = size.height
    for (let i = 0; i < 2; i++) {
      const on = stage.m[i].vis > 0.5
      const lane = { inner: 0, fluid: 0 }
      for (const a of sets[i]) {
        if (!a.el) continue
        let o = on && (a.mobile || !tall) ? stage.ann[a.group] : 0
        if (o < 0.01) { if (a.shown !== 0) { a.el.style.opacity = a.line.style.opacity = a.dot.style.opacity = 0; a.shown = 0 } continue }
        v.copy(a.at)
        if (a.still) a.part.parent.localToWorld(v.add(a.part.position)); else a.part.localToWorld(v) // labels ignore a part's spin
        v.project(cam)
        const x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H
        a.w ||= a.el.offsetWidth
        const inside = x > 8 && x < W - 8 && y > 60 && y < H - 20
        o *= inside ? 1 : 0
        let tx, ty, d
        if (tall && a.group === 'explode') { // vertical assembly: labels step out sideways
          tx = a.side > 0 ? Math.min(W - a.w - 14, x + 54) : Math.max(14, x - 54 - a.w); ty = y
          d = `M${x} ${y}H${a.side > 0 ? tx - 8 : tx + a.w + 8}`
        } else if (a.group in lane) { // cutaway: labels line up above the model
          ty = H * (tall ? 0.115 : 0.15) + lane[a.group]++ * 30; tx = Math.min(W - a.w - 14, x + 16); d = `M${x} ${y}V${ty}H${tx - 6}`
        } else {
          const len = a.group === 'explode' ? H * 0.105 : H * 0.12
          ty = y - a.side * len; tx = Math.min(W - a.w - 14, Math.max(14, x + 22))
          if (a.group === 'explode') tx = Math.min(W - a.w - 14, Math.max(14, x - a.w / 2))
          d = a.group === 'explode' ? `M${x} ${y}V${ty + a.side * 14}` : `M${x} ${y}L${x + 14} ${ty}H${tx - 6}`
          if (a.group === 'hero' && x + 22 + a.w > W - 14) { tx = x - 22 - a.w; d = `M${x} ${y}L${x - 14} ${ty}H${tx + a.w + 6}` }
        }
        const draw = smooth(0, 1, o)
        a.el.style.opacity = draw; a.el.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) translateY(-50%)`
        a.line.setAttribute('d', d); a.line.style.opacity = draw * 0.75; a.dot.style.opacity = draw
        a.dot.setAttribute('cx', x); a.dot.setAttribute('cy', y); a.shown = draw
      }
    }
    const po = stage.prod.on > 0.5 && Math.abs(stage.prod.swap) < 0.05
    spots.forEach((s, i) => {
      const el = spotEls[i]; if (!el) return
      v.copy(s.at); s.part.localToWorld(v); v.project(cam)
      el.style.transform = `translate3d(${(((v.x + 1) / 2) * W).toFixed(1)}px,${(((1 - v.y) / 2) * H).toFixed(1)}px,0)`
      el.style.opacity = po ? 1 : 0; el.style.pointerEvents = po ? '' : 'none'
    })
  },
}
