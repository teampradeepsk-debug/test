import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { reducedMotion } from './device.js'

gsap.registerPlugin(ScrollTrigger, useGSAP)
gsap.ticker.lagSmoothing(0)
ScrollTrigger.config({ ignoreMobileResize: true })

let lenis = null
export function startLenis() {
  if (reducedMotion()) return () => {} // native scrolling
  lenis = new Lenis({ lerp: 0.11, autoRaf: false, anchors: false })
  const raf = (t) => lenis?.raf(t * 1000)
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(raf) // one loop for Lenis, GSAP and WebGL
  return () => { gsap.ticker.remove(raf); lenis.destroy(); lenis = null }
}
export const lockScroll = (on) => {
  document.documentElement.classList.toggle('locked', on)
  on ? lenis?.stop() : lenis?.start()
}
/** Finish any easing left over from a fast jump, so it cannot overwrite the next shot. */
export const settle = () => ScrollTrigger.getAll().forEach((t) => { const w = t.getTween?.(); if (typeof w?.progress === 'function') w.progress(1) })
export function scrollToY(target, immediate = false) {
  if (lenis) { lenis.resize(); lenis.scrollTo(target, { immediate, force: true, duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) }) }
  else if (typeof target === 'number') window.scrollTo(0, target)
  else target?.scrollIntoView()
}
export { gsap, ScrollTrigger, useGSAP, reducedMotion }
