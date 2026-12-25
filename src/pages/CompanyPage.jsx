import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useStore } from '../lib/store.js'
import { gsap, useGSAP, ScrollTrigger, scrollToY } from '../lib/scroll.js'
import { poseSet } from '../lib/stage.js'
import { heroPose } from '../lib/poses.js'
import { useSeo } from '../lib/seo.js'
import { NAV } from '../data/companies/index.js'
import { Nav } from '../components/Nav.jsx'
import { Hero } from '../sections/Hero.jsx'
import { Story } from '../sections/Story.jsx'
import { About } from '../sections/About.jsx'
import { Showroom } from '../sections/Showroom.jsx'
import { Solutions, Knowledge } from '../sections/Extras.jsx'
import { Services } from '../sections/Services.jsx'
import { Industries } from '../sections/Industries.jsx'
import { Contact } from '../sections/Contact.jsx'
import NotFound from './NotFound.jsx'

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

export default function CompanyPage({ index }) {
  const c = useStore((s) => s.companies[index]), ready = useStore((s) => s.introDone)
  const { section, item } = useParams()
  const known = !section || section === "knowledge" || NAV.some(([id]) => id === section)
  const product = section === 'products' && item ? c.products.find((p) => p.slug === item) : null
  const label = NAV.find(([id]) => id === section)?.[1]
  const k = c.contact
  useSeo({
    title: known ? (product ? `${product.name} | ${c.name}` : section && section !== 'home' ? `${label} | ${c.seo.title}` : c.seo.title) : 'Page not found',
    description: product?.description || c.seo.description, image: c.seo.image, noindex: !known,
    jsonLd: { '@context': 'https://schema.org', '@type': 'LocalBusiness', name: c.legalName, email: k.email, telephone: k.phones[0], address: k.address.join(', '), description: c.seo.description },
  })
  if (!known || (item && !product)) return <NotFound />
  return ready ? <Sections c={c} index={index} section={section || 'home'} item={item} /> : null
}

function Sections({ c, index, section, item }) {
  const ref = useRef(), loc = useLocation(), nav = useNavigate(), first = useRef(true)
  const [current, setCurrent] = useState(section)
  useLayoutEffect(() => {
    useStore.setState({ active: index, product: 0 })
    window.scrollTo(0, 0)
    poseSet(heroPose(index))
  }, [index]) // eslint-disable-line react-hooks/exhaustive-deps

  // Runs after the sections have created their pins, in page order.
  useGSAP(() => {
    gsap.utils.toArray('section[id]', ref.current).forEach((s) => {
      ScrollTrigger.create({ trigger: s, start: 'top 50%', end: 'bottom 50%', onToggle: (t) => t.isActive && setCurrent(s.id) })
      if (s.dataset.tone === 'light') ScrollTrigger.create({ trigger: s, start: 'top 40px', end: 'bottom 40px', onToggle: (t) => ref.current?.classList.toggle('on-light', t.isActive) })
    })
    gsap.fromTo('.page-bar i', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } })
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.to('.nav .mark-spin', { rotation: 540, transformOrigin: '50% 50%', ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 1 } })
  }, { scope: ref, dependencies: [c] })

  // The address decides where the page stands: links, back, forward and shared URLs all land here.
  useEffect(() => {
    const now = first.current; first.current = false
    const go = () => {
      if (section === 'home') return now ? null : scrollToY(0)
      if (section === 'products' && item) return window.dispatchEvent(new CustomEvent('show-product', { detail: { slug: item, now } }))
      const el = document.getElementById(section)
      if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY + (section === 'products' ? 2 : 0), now)
    }
    if (!now) return go()
    const id = setTimeout(() => { ScrollTrigger.refresh(); go() }, 60)
    return () => clearTimeout(id)
  }, [loc.key, section, item])
  useEffect(() => {
    let w = innerWidth
    const size = () => { if (innerWidth !== w) { w = innerWidth; if (window.scrollY < 4) poseSet(heroPose(index)) } }
    window.addEventListener('resize', size)
    const load = (e) => { if (e.target.tagName === 'IMG') ScrollTrigger.refresh() }
    const el = ref.current.querySelector('.wide'); el?.addEventListener('load', load, true)
    return () => { window.removeEventListener('resize', size); el?.removeEventListener('load', load, true) }
  }, [index])
  // Plain anchors inside the page (brochure requests) keep client-side routing.
  const click = (e) => { const a = e.target.closest?.('a[data-brochure]'); if (a) { e.preventDefault(); nav(`/contact?interest=${encodeURIComponent(a.dataset.brochure + ' brochure')}`) } }

  return (
    <div className="site" ref={ref} style={{ '--accent': c.accent }} onClick={click}>
      <Nav company={c} current={current} />
      <main id="main" tabIndex="-1">
        <Hero company={c} index={index} />
        <Story company={c} index={index} />
        <About company={c} />
        <Showroom company={c} index={index} />
        <Solutions company={c} />
        <Services company={c} />
        <Industries company={c} />
        <Knowledge company={c} />
        <Contact company={c} index={index} />
      </main>
      <div className="page-bar" aria-hidden="true"><i /></div>
    </div>
  )
}
