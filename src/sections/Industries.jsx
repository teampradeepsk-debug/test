import { useRef } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { gsap, useGSAP } from '../lib/scroll.js'
import { asset } from '../lib/seo.js'

export function Industries({ company: c }) {
  const ref = useRef(), list = c.industries
  useGSAP(() => {
    if (!list.length) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const p = gsap.utils.toArray('.ind'), n = p.length
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.ind-pin', start: 'top top', end: () => '+=' + innerHeight * (n - 1) * 0.95, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } })
      // Alternate the direction of each reveal so neighbours never open the same way.
      const from = ['inset(0% 0% 0% 100%)', 'inset(100% 0% 0% 0%)', 'inset(0% 100% 0% 0%)', 'inset(0% 0% 100% 0%)']
      p.forEach((el, i) => {
        if (!i) return
        const at = i - 1 + 0.3
        tl.fromTo(el, { clipPath: from[i % 4] }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power2.inOut' }, at)
          .fromTo(el.querySelector('img'), { scale: 1.35 }, { scale: 1.04, duration: 0.7, ease: 'power2.out' }, at)
          .to(p[i - 1].querySelector('img'), { scale: 1.16, duration: 0.6, ease: 'power1.in' }, at)
          .to(p[i - 1].querySelector('.ind-t'), { yPercent: -18, autoAlpha: 0, duration: 0.3, ease: 'power1.in' }, at)
          .fromTo(el.querySelectorAll('.ln-i'), { yPercent: 112 }, { yPercent: 0, duration: 0.35, ease: 'power3.out' }, at + 0.32)
          .fromTo(el.querySelectorAll('.ind-t > p, .ind-t > div'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, stagger: 0.04, duration: 0.25 }, at + 0.42)
      })
      tl.fromTo('.ind-nav i', { scaleY: 0 }, { scaleY: 1, duration: n - 1, ease: 'none' }, 0).set({}, {}, n - 1 + 0.12)
      return () => gsap.set(p, { clearProps: 'all' })
    })
  }, { ...(list.length && { scope: ref }), dependencies: [c] })
  if (!list.length) return null
  return (
    <section id="industries" className="inds" ref={ref} aria-labelledby="ind-h">
      <h2 id="ind-h" className="sr">Industries we support</h2>
      <div className="ind-pin">
        {list.map((d, i) => (
          <article className={`ind k${i % 4}`} key={d.name} style={{ zIndex: i + 1 }}>
            <img src={asset(d.image)} alt="" loading="lazy" />
            <div className="ind-t">
              <h3 className="display"><span className="ln"><span className="ln-i">{d.name}</span></span></h3>
              <p>{d.text}</p>
              <div><ul>{d.needs.map((x) => <li key={x}>{x}</li>)}</ul><Link to={`/contact?interest=${encodeURIComponent(d.name)}`}>Discuss your plant <ArrowRight size={18} aria-hidden="true" /></Link></div>
            </div>
          </article>
        ))}
        <div className="ind-nav" aria-hidden="true"><i /></div>
      </div>
    </section>
  )
}
