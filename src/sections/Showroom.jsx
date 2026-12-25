import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Expand, FileDown, FileText, Minus, Play, Plus, RotateCcw, Shrink } from 'lucide-react'
import { gsap, useGSAP, ScrollTrigger, scrollToY, reducedMotion, settle } from '../lib/scroll.js'
import { useStore } from '../lib/store.js'
import { stage, poseSet, showStage } from '../lib/stage.js'
import { productPose, isTall } from '../lib/poses.js'
import { overlay } from '../three/overlay.js'
import { asset } from '../lib/seo.js'
import { Btn } from '../components/ui.jsx'

const DESK = '(min-width: 900px) and (prefers-reduced-motion: no-preference)'
// Each product rests for part of its scroll, so it can be read and handled.
const dwell = (p, n) => { const f = p * (n - 1), i = Math.floor(f), t = gsap.utils.clamp(0, 1, (f - i - 0.32) / 0.36); return i + t * t * (3 - 2 * t) }

export function Showroom({ company: c, index }) {
  const ref = useRef(), pin = useRef(), track = useRef(), view = useRef(), st = useRef(null)
  const product = useStore((s) => s.product)
  const [open, setOpen] = useState(false), [spots, setSpots] = useState([]), [spot, setSpot] = useState(-1), [can, setCan] = useState(true)
  const n = c.products.length, item = c.products[Math.min(product, n - 1)]
  const pick = useCallback((i) => { if (useStore.getState().product !== i) useStore.setState({ product: i }) }, [])

  useEffect(() => { overlay.onSpots = (list) => { setSpots([...list]); setSpot(-1); setOpen(false); setCan(true) }; return () => { overlay.onSpots = null; overlay.spotEls([]) } }, [])
  useEffect(() => { setOpen(false); setSpot(-1) }, [product])

  useGSAP(() => {
    const enter = () => { settle(); poseSet(productPose(index)) }
    ScrollTrigger.create({ trigger: ref.current, start: 'top bottom', end: 'bottom top', onToggle: (s) => showStage('products', s.isActive), onEnter: enter, onEnterBack: enter, onRefresh: (s) => s.isActive && enter() })
    // The 3D subject follows the viewer element, wherever the layout puts it.
    const follow = () => {
      if (stage.prod.on < 0.5) return
      const r = view.current.getBoundingClientRect()
      if (r.bottom < -200 || r.top > innerHeight + 200) return
      if (!matchMedia(DESK).matches) { stage.cam.oy = 1 - (2 * (r.top + r.height * 0.5)) / innerHeight; stage.cam.ox = (2 * (r.left + r.width / 2)) / innerWidth - 1; stage.prod.scale = Math.min(0.62, (r.height / innerHeight) * 1.12, (r.width / innerHeight) * 1.25) }
    }
    gsap.ticker.add(follow)
    const mm = gsap.matchMedia()
    mm.add(DESK, () => {
      const x = gsap.quickSetter(track.current, 'x', 'px')
      const o = { v: 0 }
      const put = () => { const d = dwell(o.v, n); x(-d * innerWidth); pick(Math.round(d)) }
      st.current = gsap.timeline({ scrollTrigger: { trigger: pin.current, start: 'top top', end: () => '+=' + innerHeight * (n - 1) * 1.1, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 } }).to(o, { v: 1, ease: 'none', onUpdate: put }).scrollTrigger
      return () => { st.current = null; gsap.set(track.current, { x: 0 }) }
    })
    return () => { gsap.ticker.remove(follow); showStage('products', false) }
  }, { scope: ref, dependencies: [c, index], revertOnUpdate: true })

  // Swipe gallery on phones and tablets
  const onSwipe = (e) => { if (st.current) return; const t = e.currentTarget; pick(Math.max(0, Math.min(n - 1, Math.round(t.scrollLeft / t.children[0].offsetWidth)))) }
  const go = useCallback((i, now) => {
    i = Math.max(0, Math.min(n - 1, i))
    const s = st.current
    if (s) scrollToY(s.start + (s.end - s.start) * (i / (n - 1 || 1)), now)
    else track.current.scrollTo({ left: i * track.current.children[0].offsetWidth, behavior: now || reducedMotion() ? 'auto' : 'smooth' })
  }, [n])
  useEffect(() => { const h = (e) => { const i = c.products.findIndex((p) => p.slug === e.detail.slug); if (i < 0) return; if (!st.current) scrollToY(ref.current.getBoundingClientRect().top + window.scrollY, e.detail.now); go(i, e.detail.now) }; window.addEventListener('show-product', h); return () => window.removeEventListener('show-product', h) }, [c, go])

  const tw = (v, o) => gsap.to(stage.prod, { duration: 0.8, ease: 'power3.out', overwrite: 'auto', ...v, ...o })
  const zoom = (d) => tw({ zoom: gsap.utils.clamp(0.75, 1.9, stage.prod.zoom + d) })
  const explode = () => { const v = !open; setOpen(v); setSpot(-1); tw({ explode: v ? 1 : 0, zoom: 1 }, { duration: 1.4, ease: 'power2.inOut' }) }
  const reset = () => { setOpen(false); setSpot(-1); tw({ zoom: 1, explode: 0, rx: 0.12, ry: Math.round(stage.prod.ry / 6.283) * 6.283 + 0.45, idle: 1 }, { duration: 1.1, ease: 'power3.inOut' }) }

  // Drag to rotate; two fingers or ctrl+wheel to zoom
  useEffect(() => {
    const el = view.current, pts = new Map(); let vx = 0, gap = 0
    const down = (e) => { if (e.target.closest('button')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (e.pointerType === 'mouse') el.setPointerCapture(e.pointerId); gsap.killTweensOf(stage.prod, 'ry,rx,idle'); stage.prod.idle = 0; vx = 0; el.classList.add('drag') }
    const move = (e) => {
      const p = pts.get(e.pointerId); if (!p) return
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY])
      if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) stage.prod.zoom = gsap.utils.clamp(0.75, 1.9, stage.prod.zoom * (g / gap)); gap = g; return }
      stage.prod.ry += dx * 0.0085; stage.prod.rx = gsap.utils.clamp(-0.35, 0.85, stage.prod.rx + dy * 0.005); vx = dx * 0.0085
    }
    const end = (e) => { if (!pts.delete(e.pointerId)) return; gap = 0; if (!pts.size) { el.classList.remove('drag'); gsap.to(stage.prod, { ry: stage.prod.ry + vx * 14, duration: 1.2, ease: 'power3.out' }); gsap.to(stage.prod, { idle: 1, duration: 2, delay: 2.5 }) } }
    const wheel = (e) => { if (!e.ctrlKey) return; e.preventDefault(); stage.prod.zoom = gsap.utils.clamp(0.75, 1.9, stage.prod.zoom - e.deltaY * 0.004) }
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); el.addEventListener('wheel', wheel, { passive: false })
    return () => { el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); el.removeEventListener('wheel', wheel) }
  }, [])
  const keys = (e) => {
    const k = { ArrowLeft: { ry: stage.prod.ry - 0.4 }, ArrowRight: { ry: stage.prod.ry + 0.4 }, ArrowUp: { rx: Math.max(-0.35, stage.prod.rx - 0.15) }, ArrowDown: { rx: Math.min(0.85, stage.prod.rx + 0.15) } }[e.key]
    if (e.target !== e.currentTarget) return
    if (k) { e.preventDefault(); tw({ ...k, idle: 0 }) } else if (e.key === '+' || e.key === '=') zoom(0.2); else if (e.key === '-') zoom(-0.2)
  }

  return (
    <section id="products" className="show" ref={ref} aria-labelledby="show-h">
      <div className="show-pin" ref={pin}>
        <h2 id="show-h" className="show-h">Showroom</h2>
        <div className="viewer" ref={view} tabIndex="0" role="group" aria-label={`3D model of ${item.name}. Use the arrow keys to rotate, plus and minus to zoom.`} data-cursor="Rotate" onKeyDown={keys}>
          <img className="fallback" src={asset(item.imageUrl || `images/fallback/${item.model}.webp`)} alt="" loading="lazy" />
        </div>
        <div className="spots">
          {spots.map((s, i) => (
            <div key={s.title} className={`spot ${spot === i ? 'on' : ''}`} ref={(e) => { overlay._els ||= []; overlay._els[i] = e; overlay.spotEls(overlay._els) }}>
              <button type="button" aria-expanded={spot === i} aria-label={s.title} onClick={() => setSpot(spot === i ? -1 : i)}><i /></button>
              {spot === i && <p role="status"><b>{s.title}</b>{s.text}</p>}
            </div>
          ))}
        </div>
        <div className="show-track" ref={track} onScroll={onSwipe}>
          {c.products.map((p, i) => (
            <article key={p.slug} className="prod" aria-label={p.name}>
              <div className="prod-in">
                <p className="prod-cat">{p.category}</p>
                <h3 className="display">{p.name}</h3>
                <p className="prod-d">{p.description}</p>
                <dl>{p.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}<div><dt>Applications</dt><dd>{p.applications.join(', ')}</dd></div></dl>
                <div className="prod-cta">
                  <Btn to={`/contact?interest=${encodeURIComponent(p.name)}`}>Request quotation</Btn>
                  {p.brochureUrl
                    ? <a className="link" href={p.brochureUrl} target="_blank" rel="noreferrer"><FileDown size={17} aria-hidden="true" />Download brochure</a>
                    : <a className="link" href={`/contact`} data-brochure={p.name}><FileText size={17} aria-hidden="true" />Ask for the brochure</a>}
                  {p.videoUrl && <a className="link" href={p.videoUrl} target="_blank" rel="noreferrer"><Play size={17} aria-hidden="true" />Watch the video</a>}
                </div>
              </div>
            </article>
          ))}
        </div>
        <div className="show-ui">
          <div className="ctl" role="group" aria-label="Model controls">
            {can && <button type="button" onClick={explode} aria-pressed={open}>{open ? <Shrink size={18} /> : <Expand size={18} />}<span>{open ? 'Assemble' : 'Take apart'}</span></button>}
            <button type="button" onClick={() => zoom(0.25)} aria-label="Zoom in"><Plus size={18} /></button>
            <button type="button" onClick={() => zoom(-0.25)} aria-label="Zoom out"><Minus size={18} /></button>
            <button type="button" onClick={reset} aria-label="Reset the view"><RotateCcw size={17} /></button>
          </div>
          <div className="pager">
            <button type="button" onClick={() => go(product - 1)} disabled={product <= 0} aria-label="Previous product"><ChevronLeft size={22} /></button>
            <span><b>{product + 1}</b> of {n}</span>
            <button type="button" onClick={() => go(product + 1)} disabled={product >= n - 1} aria-label="Next product"><ChevronRight size={22} /></button>
          </div>
        </div>
      </div>
    </section>
  )
}
