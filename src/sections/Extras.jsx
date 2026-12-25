import { useRef } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { gsap, useGSAP, reducedMotion } from '../lib/scroll.js'

function Rows({ id, tone, cls, d, children }) {
  const ref = useRef()
  useGSAP(() => { if (!reducedMotion()) gsap.from('h2, .sol-h p, li', { autoAlpha: 0, y: 30, duration: 0.8, stagger: 0.06, ease: 'power4.out', scrollTrigger: { trigger: ref.current, start: 'top 65%', once: true } }) }, { scope: ref })
  return <section id={id} className={cls} data-tone={tone} ref={ref} aria-labelledby={id + '-h'}><div className="wrap"><div className="sol-h"><h2 id={id + '-h'}>{d.title}</h2><p>{d.text}</p></div><ul>{children}</ul></div></section>
}
const ask = (t) => `/contact?interest=${encodeURIComponent(t)}`
export const Solutions = ({ company: { solutions: d } }) => (
  <Rows id="solutions" cls="sol" d={d}>{d.items.map((x) => <li key={x.name}><Link to={ask(x.name)}><b>{x.name}</b><span>{x.text}</span><ArrowRight size={22} aria-hidden="true" /></Link></li>)}</Rows>
)
export const Knowledge = ({ company: { knowledge: d } }) => (
  <Rows id="knowledge" cls="know" tone="light" d={d}>{d.items.map((x) => <li key={x}><Link to={ask(x)}>{x}<ArrowRight size={22} aria-hidden="true" /></Link></li>)}</Rows>
)
