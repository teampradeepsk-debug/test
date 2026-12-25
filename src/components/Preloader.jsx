import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP, reducedMotion, lockScroll } from '../lib/scroll.js'
import { useStore } from '../lib/store.js'
import { stage, poseTo, poseSet, showStage, free } from '../lib/stage.js'
import { heroPose, hide, isTall } from '../lib/poses.js'

const seen = () => { try { return localStorage.getItem('intro-seen') === '1' } catch { return false } }
const remember = () => { try { localStorage.setItem('intro-seen', '1') } catch { /* private mode */ } }

// Set the opening frame before the first render, so nothing flashes.
const full = !seen() && !reducedMotion() && useStore.getState().webgl
const start = 0
if (full) {
  Object.assign(stage.m[start], { px: 0, py: 0, scale: isTall() ? 0.42 : 0.72, rx: 0.3, ry: -0.9, rz: -0.35, reveal: 0, wire: 0, glow: 0.4 })
  Object.assign(stage.m[1 - start], hide(start).m[1 - start])
}

export function Preloader() {
  const ref = useRef(), num = useRef()
  const [gone, setGone] = useState(false)

  useEffect(() => { showStage('intro', true); lockScroll(true); return () => showStage('intro', false) }, [])
  useGSAP((ctx, safe) => {
    const shown = { v: 0 }
    const write = () => { if (num.current) num.current.textContent = String(Math.round(shown.v)).padStart(3, '0') }
    if (full) {
      gsap.from('.pre-grid path', { attr: { 'stroke-dashoffset': 100 }, duration: 0.9, stagger: 0.02, ease: 'power2.out' })
      free(() => gsap.to(stage.m[start], { ry: '+=0.35', duration: 1.6, ease: 'power1.out' }))
    }
    let ended = false
    const sync = safe((s) => {
      if (ended) return
      gsap.to(shown, { v: s.progress * 100, duration: 0.3, overwrite: true, onUpdate: write })
      gsap.to('.pre-bar i', { scaleX: s.progress, duration: 0.3, overwrite: true })
      if (full && s.progress > 0.45) free(() => gsap.to(stage.m[start], { wire: 1, duration: 0.35 }))
      if (s.assetsReady && !ended) { ended = true; finish() }
    })
    const finish = safe(() => {
      remember()
      const home = heroPose(0)
      const done = () => { useStore.setState({ introDone: true }); lockScroll(false); setGone(true); showStage('intro', false) }
      if (!full) { poseSet(home); return gsap.to(ref.current, { autoAlpha: 0, duration: 0.35, onComplete: done, onStart: () => useStore.setState({ introDone: true }) }) }
      const tl = gsap.timeline({ onComplete: done })
      free(() => gsap.timeline().to(stage.m[start], { reveal: 1, duration: 1.05, ease: 'power2.inOut' }, 0.05).to(stage.m[start], { wire: 0, duration: 0.5 }, 0.7))
      tl.to('.pre-ui, .pre-grid', { autoAlpha: 0, duration: 0.4 }, 0.85)
        .to(ref.current, { autoAlpha: 0, duration: 0.3 }, 1.0)
        .add(() => useStore.setState({ introDone: true }), 1.25)
      // straight from the calibration view into the opening shot
      const { reveal, wire, ...rest } = home.m[start]
      poseTo({ cam: home.cam, ann: home.ann, m: { [start]: rest, [1 - start]: { ...home.m[1 - start] } } }, { delay: 0.85, duration: 1.4, ease: 'expo.inOut' })
    })
    sync(useStore.getState())
    return useStore.subscribe(sync)
  }, { scope: ref })

  if (gone) return null
  return (
    <div className={`pre ${full ? 'full' : ''}`} ref={ref} role="status" aria-label="Loading">
      <svg className="pre-grid" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {Array.from({ length: 17 }, (_, i) => <path key={'v' + i} pathLength="100" strokeDasharray="100" d={`M${i * 100} 0V900`} />)}
        {Array.from({ length: 10 }, (_, i) => <path key={'h' + i} pathLength="100" strokeDasharray="100" d={`M0 ${i * 100}H1600`} />)}
        <path className="hot" pathLength="100" strokeDasharray="100" d="M800 170V240M800 660V730M480 450H560M1040 450H1120" />
      </svg>
      <div className="pre-ui"><span>Initialising systems</span><span className="pre-bar"><i /></span><span><b ref={num}>000</b>%</span></div>
    </div>
  )
}
