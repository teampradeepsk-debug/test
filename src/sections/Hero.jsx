import { useEffect, useRef } from 'react'
import { gsap, useGSAP, reducedMotion } from '../lib/scroll.js'
import { stage } from '../lib/stage.js'
import { useStageSection } from '../hooks/useStage.js'
import { Btn } from '../components/ui.jsx'
import { asset } from '../lib/seo.js'

/** Live attitude of the model, straight from the scene. */
function Readout({ index }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current.querySelectorAll('b')
    const deg = (r) => { const d = (((r * 180) / Math.PI) % 360 + 360) % 360; return d.toFixed(1).padStart(5, '0') + '°' }
    let n = 0
    const f = () => { if (n++ % 4) return; const s = stage.m[index]; el[0].textContent = deg(s.ry + stage.par.x * 0.07); el[1].textContent = deg(s.rx - stage.par.y * 0.05); el[2].textContent = deg(gsap.ticker.time * 0.55) }
    gsap.ticker.add(f); return () => gsap.ticker.remove(f)
  }, [index])
  return <p className="readout" ref={ref} aria-hidden="true"><span>Yaw <b /></span><span>Pitch <b /></span><span>Shaft <b /></span></p>
}

export function Hero({ company: c, index }) {
  const ref = useRef()
  useStageSection(ref, 'hero')
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.timeline({ delay: 0.1 })
      .from('.ln-i', { yPercent: 112, duration: 1.2, stagger: 0.09, ease: 'power4.out' })
      .from('.hero-text, .hero-cta > *, .readout, .hero-scroll', { autoAlpha: 0, y: 22, duration: 0.8, stagger: 0.07, ease: 'power4.out', clearProps: 'transform' }, 0.45)
    gsap.to('.hero-in', { yPercent: -30, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: '65% top', scrub: true } })
  }, { scope: ref })
  return (
    <section id="home" className="hero" ref={ref} aria-label="Introduction">
      <img className="fallback" src={asset(`images/fallback/${c.assembly}.webp`)} alt="" loading="lazy" />
      <div className="hero-in">
        <h1 className="display">{c.hero.lines.map((l, i) => <span className="ln" key={i}><span className="ln-i">{l} </span></span>)}</h1>
        <p className="hero-text">{c.hero.text}</p>
        <div className="hero-cta"><Btn to={`/products`}>{c.hero.primary}</Btn><Btn kind="line" arrow={null} to={`/contact`}>{c.hero.secondary}</Btn></div>
      </div>
      <Readout index={index} />
      <span className="hero-scroll" aria-hidden="true"><i />Scroll to take it apart</span>
    </section>
  )
}
