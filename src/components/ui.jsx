import { useRef } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight, ArrowRight } from 'lucide-react'
import { gsap, useGSAP, reducedMotion } from '../lib/scroll.js'
import { coarse } from '../lib/device.js'
import { asset } from '../lib/seo.js'

/** Pulls a control slightly towards the pointer. */
export function useMagnetic(ref, strength = 0.28) {
  useGSAP((_, safe) => {
    const el = ref.current
    if (!el || coarse() || reducedMotion()) return
    const x = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' }), y = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' })
    const move = safe((e) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * strength); y((e.clientY - r.top - r.height / 2) * strength) })
    const out = safe(() => { x(0); y(0) })
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', out) }
  }, { scope: ref })
}

export function Btn({ to, href, kind = 'solid', arrow = 'up', children, ...rest }) {
  const ref = useRef()
  useMagnetic(ref)
  const Tag = to ? Link : href ? 'a' : 'button'
  const I = arrow === 'up' ? ArrowUpRight : ArrowRight
  return (
    <Tag ref={ref} className={`btn ${kind}`} {...(to ? { to } : href ? { href } : { type: 'button' })} {...rest}>
      <span className="btn-t">{children}</span>
      {arrow && <span className="arr" aria-hidden="true"><I size={18} /><I size={18} /></span>}
    </Tag>
  )
}

/** The gear mark, redrawn from the company's logo, turned slowly by the scroll. */
export function Mark({ company, size = 34 }) {
  if (company.logoUrl) return <img className="logo-img" src={asset(company.logoUrl)} alt={company.name} />
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {company.assembly === 'spindle' ? (
        <><g className="mark-spin"><circle cx="20" cy="20" r="16.5" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="6.4 6.56" /><circle cx="20" cy="20" r="13.6" fill="none" stroke="currentColor" strokeWidth="2.6" /></g><circle cx="20" cy="20" r="8.6" className="mark-a" /><path d="M20 14.4a5.6 5.6 0 0 1 0 11.2zM20 14.4v11.2" className="mark-b" /></>
      ) : (
        <g className="mark-spin"><circle cx="20" cy="20" r="16.4" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M20 3.6v32.8M3.6 20h32.8" stroke="currentColor" strokeWidth="1.6" /><circle cx="20" cy="20" r="6" fill="currentColor" /></g>
      )}
    </svg>
  )
}
export const Wordmark = ({ company }) => (
  <span className="wordmark"><Mark company={company} />{!company.logoUrl && <span><b>{company.nameLines[0]}</b><small>{company.nameLines[1]}</small></span>}</span>
)

/** Headline whose lines rise from behind a mask. */
export const Lines = ({ as: T = 'h2', lines, className = '', ...p }) => (
  <T className={`display ${className}`} {...p}>{lines.map((l, i) => <span className="ln" key={i}><span className="ln-i">{l}{i < lines.length - 1 ? ' ' : ''}</span></span>)}</T>
)
export function useRise(ref, opts = {}) {
  useGSAP(() => {
    const el = ref.current
    const inner = el.querySelectorAll('.ln-i')
    if (!inner.length || reducedMotion()) return
    gsap.from(inner, { yPercent: 112, duration: 0.8, stagger: 0.06, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 82%', once: true, ...opts } })
  }, { scope: ref })
}
