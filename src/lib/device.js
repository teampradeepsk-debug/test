const q = new URLSearchParams(location.search)
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const coarse = () => window.matchMedia('(hover: none), (pointer: coarse)').matches

export function webglInfo() {
  if (q.get('webgl') === 'off') return { ok: false }
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2')
    if (!gl) return { ok: false }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return { ok: true, software: /swiftshader|llvmpipe|software|basic render/i.test(name) }
  } catch { return { ok: false } }
}

/** high: ambient occlusion, bloom, contact shadows. mid: bloom. low: neither, simpler geometry. */
export function initialTier(info) {
  const forced = q.get('quality')
  if (['high', 'mid', 'low'].includes(forced)) return forced
  if (info.software) return 'low'
  const cores = navigator.hardwareConcurrency || 4
  const mem = navigator.deviceMemory || 4
  if (coarse() || innerWidth < 820) return cores >= 6 && mem >= 4 ? 'mid' : 'low'
  return cores >= 8 && mem >= 8 ? 'high' : 'mid'
}
