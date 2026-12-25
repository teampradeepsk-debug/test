import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Plus } from 'lucide-react'
import { gsap, useGSAP, reducedMotion } from '../lib/scroll.js'
import { asset } from '../lib/seo.js'

export function Services({ company: c }) {
  const ref = useRef(), [on, setOn] = useState(0), prev = useRef(0)
  const { contextSafe } = useGSAP(() => {
    if (reducedMotion()) return
    gsap.from('.svc-line', { scaleX: 0, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.svc-list', start: 'top 80%', once: true } })
    gsap.from('.svc-n .ln-i', { yPercent: 112, duration: 0.8, stagger: 0.06, ease: 'power4.out', scrollTrigger: { trigger: '.svc-list', start: 'top 80%', once: true } })
  }, { scope: ref })
  const show = contextSafe((i) => {
    if (i === prev.current) return
    const im = ref.current.querySelectorAll('.svc-bg img'), up = i > prev.current
    gsap.set(im, { zIndex: 0 }); gsap.set(im[prev.current], { zIndex: 1 })
    const d = reducedMotion() ? 0 : 0.85
    gsap.fromTo(im[i], { zIndex: 2, autoAlpha: 1, clipPath: up ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)', scale: 1.15 }, { clipPath: 'inset(0% 0 0% 0)', scale: 1, duration: d, ease: 'expo.out', overwrite: true })
    prev.current = i; setOn(i)
  })
  return (
    <section id="services" className="svc" ref={ref} aria-labelledby="svc-h">
      <div className="svc-bg" aria-hidden="true">{c.services.map((s, i) => <img key={s.name} src={asset(s.image)} alt="" loading="lazy" style={{ visibility: i ? 'hidden' : 'visible' }} />)}</div>
      <h2 id="svc-h" className="svc-h">Services</h2>
      <ol className="svc-list">
        {c.services.map((s, i) => (
          <li key={s.name} className={on === i ? 'on' : ''} onPointerEnter={(e) => e.pointerType === 'mouse' && show(i)}>
            <span className="svc-line" aria-hidden="true"><i /></span>
            <button type="button" aria-expanded={on === i} aria-controls={`svc-${i}`} onFocus={(e) => e.target.matches(':focus-visible') && show(i)} onClick={() => show(i)}>
              <span className="svc-i">{String(i + 1).padStart(2, '0')}</span>
              <span className="svc-n"><span className="ln"><span className="ln-i">{s.name}</span></span></span>
              <span className="svc-x" aria-hidden="true"><Plus size={22} /></span>
            </button>
            <div className="svc-d" id={`svc-${i}`}><div><img src={asset(s.image)} alt="" loading="lazy" /><p>{s.text}</p><Link to={`/contact?interest=${encodeURIComponent(s.name)}`} tabIndex={on === i ? 0 : -1}>Ask about this <ArrowRight size={18} aria-hidden="true" /></Link></div></div>
          </li>
        ))}
      </ol>
    </section>
  )
}
