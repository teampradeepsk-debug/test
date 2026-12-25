import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router'
import { Menu, X } from 'lucide-react'
import { gsap, useGSAP, lockScroll, reducedMotion } from '../lib/scroll.js'
import { NAV } from '../data/companies/index.js'
import { Wordmark } from './ui.jsx'

export const linksFor = (c) => NAV.filter(([id]) => id !== 'industries' || c.industries.length)
export function Nav({ company: c, current }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(), menu = useRef(), burger = useRef()
  const links = linksFor(c)
  const href = (id) => (id === 'home' ? '/' : `/${id}`)
  useEffect(() => {
    if (!open) return
    lockScroll(true)
    const k = (e) => e.key === 'Escape' && (setOpen(false), burger.current.focus())
    window.addEventListener('keydown', k)
    return () => { lockScroll(false); window.removeEventListener('keydown', k) }
  }, [open])
  useGSAP(() => {
    if (open && !reducedMotion()) gsap.from(menu.current.querySelectorAll('.ln-i'), { yPercent: 112, duration: 0.7, stagger: 0.05, ease: 'power4.out', delay: 0.1 })
  }, { dependencies: [open] })
  useGSAP(() => { if (!reducedMotion()) gsap.from(ref.current, { yPercent: -110, duration: 0.9, ease: 'power4.out', delay: 0.35 }) }, { scope: ref })
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="nav" ref={ref}>
        <Link to="/" className="nav-logo" aria-label={`${c.name} home`}><Wordmark company={c} /></Link>
        <nav aria-label="Main">{links.map(([id, l]) => <NavLink key={id} to={href(id)} end className={current === id ? 'cur' : ''} aria-current={current === id ? 'true' : undefined}>{l}</NavLink>)}</nav>
        <div className="nav-r">
          <Link className="quote" to="/contact">Request a Quote</Link>
          <button type="button" className="burger" ref={burger} aria-expanded={open} aria-label="Menu" onClick={() => setOpen(true)}><Menu size={24} /></button>
        </div>
      </header>
      {open && (
        <div className="menu" ref={menu} role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="menu-x" autoFocus onClick={() => setOpen(false)} aria-label="Close menu"><X size={26} /></button>
          <ul>{links.map(([id, l]) => <li key={id}><Link to={href(id)} onClick={() => setOpen(false)}><span className="ln"><span className="ln-i">{l}</span></span></Link></li>)}</ul>
          <Link className="quote" to="/contact" onClick={() => setOpen(false)}>Request a Quote</Link>
        </div>
      )}
    </>
  )
}
