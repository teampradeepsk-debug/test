import * as THREE from 'three'

const cache = new Map()
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key) }
const finish = (c, rx = 1, ry = 1, srgb = false) => {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Fine parallel machining marks. dir 'h' runs around a turned part, 'v' along it. */
export const brushed = (dir = 'h') => once('brushed' + dir, () => {
  const n = 512, c = canvas(n, n), x = c.getContext('2d')
  x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, n, n)
  let s = 7
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 2600; i++) {
    const v = 90 + rnd() * 90
    x.strokeStyle = `rgba(${v},${v},${v},${0.12 + rnd() * 0.3})`
    x.lineWidth = 0.4 + rnd() * 1.1
    const p = rnd() * n, a = rnd() * n, l = 60 + rnd() * 460
    x.beginPath()
    dir === 'h' ? (x.moveTo(a, p), x.lineTo(a + l, p)) : (x.moveTo(p, a), x.lineTo(p, a + l))
    x.stroke()
  }
  return finish(c)
})

export const carbon = () => once('carbon', () => {
  const n = 64, c = canvas(n, n), x = c.getContext('2d')
  const cell = (px, py, h) => {
    const g = h ? x.createLinearGradient(px, 0, px + 32, 0) : x.createLinearGradient(0, py, 0, py + 32)
    g.addColorStop(0, '#101214'); g.addColorStop(0.5, h ? '#34383d' : '#24272b'); g.addColorStop(1, '#0d0f11')
    x.fillStyle = g; x.fillRect(px, py, 32, 32)
  }
  cell(0, 0, 1); cell(32, 0, 0); cell(0, 32, 0); cell(32, 32, 1)
  return finish(c, 10, 5, true)
})

/** Printed product label, wrapped once around a cylinder. */
export function label({ title, sub, accent, base = '#0c0d0f', ink = '#f3f3f0', w = 2048, h = 640, repeat = 2 }) {
  return once(['label', title, sub, accent, base, w, h, repeat].join('|'), () => {
    const c = canvas(w, h), x = c.getContext('2d')
    x.fillStyle = base; x.fillRect(0, 0, w, h)
    x.fillStyle = accent; x.fillRect(0, h * 0.8, w, h * 0.2)
    const step = w / repeat
    for (let i = 0; i < repeat; i++) {
      const cx = step * (i + 0.5)
      x.textAlign = 'center'; x.fillStyle = ink
      let size = h * 0.3
      x.font = `bold ${size}px Heros, "Helvetica Neue", Helvetica, Arial, sans-serif`
      const m = x.measureText(title).width
      if (m > step * 0.72) { size *= (step * 0.72) / m; x.font = `bold ${size}px Heros, "Helvetica Neue", Helvetica, Arial, sans-serif` }
      x.fillText(title, cx, h * 0.45)
      const mono = (z) => (x.font = `${z}px Heros, "Helvetica Neue", Helvetica, Arial, sans-serif`)
      mono(h * 0.085); mono(h * 0.085 * Math.min(1, (step * 0.6) / x.measureText(sub).width)); x.globalAlpha = 0.75
      x.fillText(sub, cx, h * 0.62); x.globalAlpha = 1
    }
    return finish(c, 1, 1, true)
  })
}
