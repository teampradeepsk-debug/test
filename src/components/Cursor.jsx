import { useEffect, useRef } from 'react'
import { gsap, reducedMotion } from '../lib/scroll.js'
import { coarse } from '../lib/device.js'

/** A calibration ring that follows the pointer. Elements with data-cursor give it a label. */
export function Cursor() {
  const ref = useRef(), label = useRef()
  useEffect(() => {
    if (coarse() || reducedMotion()) return
    const el = ref.current
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' }), y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' })
    const move = (e) => {
      if (e.pointerType === 'touch') return
      el.classList.add('on'); x(e.clientX); y(e.clientY)
      const t = e.target.closest?.('[data-cursor]')
      const text = t?.dataset.cursor || ''
      if (label.current.textContent !== text && text) label.current.textContent = text
      el.classList.toggle('big', !!text)
      el.classList.toggle('hot', !text && !!e.target.closest?.('a,button,input,select,textarea,label'))
    }
    const out = () => el.classList.remove('on')
    const click = () => el.classList.remove('big', 'hot')
    window.addEventListener('click', click); window.addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerleave', out)
    return () => { window.removeEventListener('click', click); window.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', out) }
  }, [])
  return <div className="cursor" ref={ref} aria-hidden="true"><i /><span ref={label} /></div>
}
