import { useRef } from 'react'
import { SplitText } from 'gsap/SplitText'
import { gsap, useGSAP, reducedMotion } from '../lib/scroll.js'
import { asset } from '../lib/seo.js'
gsap.registerPlugin(SplitText)

export function About({ company: c }) {
  const ref = useRef(), a = c.about
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      SplitText.create('.about-say', { type: 'words,lines', mask: 'lines', autoSplit: true, linesClass: 'say-l', onSplit: (s) => gsap.from(s.words, { yPercent: 110, duration: 0.8, stagger: 0.018, ease: 'power4.out', scrollTrigger: { trigger: '.about-say', start: 'top 78%', once: true } }) })
      gsap.from('.about-body p', { autoAlpha: 0, y: 26, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.about-body', start: 'top 82%', once: true } })
      gsap.from('.why li', { autoAlpha: 0, y: 26, duration: 0.7, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: '.why ul', start: 'top 80%', once: true } })
      gsap.fromTo('.wide', { clipPath: 'inset(12% 22% 12% 22%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.wide', start: 'top 85%', end: 'top 8%', scrub: 1 } })
      gsap.fromTo('.wide img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.wide', start: 'top bottom', end: 'bottom top', scrub: 1 } })
      gsap.utils.toArray('.stat b span').forEach((el) => {
        const end = Number(el.dataset.v), o = { v: 0 }
        gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('en-IN')) })
      })
    })
    // Horizontal history on wide screens. Narrow screens swipe it natively.
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const track = ref.current.querySelector('.tl-track'), items = gsap.utils.toArray('.tl-i')
      const dist = () => track.scrollWidth - innerWidth
      const slide = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.tl', start: 'top top', end: () => '+=' + dist() * 1.15, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } })
      gsap.fromTo('.tl-line i', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.tl', start: 'top top', end: () => '+=' + dist() * 1.15, scrub: 1 } })
      items.slice(2).forEach((it) => gsap.from(it.querySelectorAll('.tl-m, h3, p'), { y: 40, autoAlpha: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: it, containerAnimation: slide, start: 'left 97%', toggleActions: 'play none none reverse' } }))
    })
  }, { scope: ref, dependencies: [c] })
  const extra = [['Founder', a.founder], ['Vision', a.vision], ['Mission', a.mission]].filter(([, t]) => t)
  return (
    <section id="about" className="about" data-tone="light" ref={ref} aria-labelledby="about-h">
      <div className="wrap">
        <h2 id="about-h" className="sr">About {c.name}</h2>
        <p className="about-say">{a.statement}</p>
        <div className="about-row">
          <div className="about-body">{a.body.map((t, i) => <p key={i}>{t}</p>)}{extra.map(([k, t]) => <p key={k}><strong>{k}.</strong> {t}</p>)}</div>
          {a.stats.length > 0 && (
            <dl className="stats">
              {a.stats.map((s) => { const v = s.since ? new Date().getFullYear() - s.since : s.value; return <div className="stat" key={s.label}><dt>{s.label}</dt><dd><b><span data-v={v}>{v.toLocaleString('en-IN')}</span>{s.suffix}</b></dd></div> })}
            </dl>
          )}
        </div>
      </div>
      <figure className="wide"><img src={asset(a.image)} alt={a.imageAlt} loading="lazy" width="2100" height="1000" /></figure>
      <div className="tl">
        <div className="tl-track" tabIndex="0" role="region" aria-label="Company timeline">
          <div className="tl-line" aria-hidden="true"><i /></div>
          {a.timeline.map((t, i) => <article className="tl-i" key={i}><span className="tl-m">{t.mark}</span><h3>{t.title}</h3><p>{t.text}</p></article>)}
        </div>
      </div>
      {a.why?.length > 0 && <div className="wrap why"><h3>{a.whyTitle}</h3><ul>{a.why.map((w) => <li key={w.name}><b>{w.name}</b><p>{w.text}</p></li>)}</ul></div>}
      {a.brands.length > 0 && (
        <div className="wrap brands"><h3>{a.brandsTitle}</h3><ul>{a.brands.map((b) => <li key={b}>{b}</li>)}</ul></div>
      )}
    </section>
  )
}
