import { useEffect, useRef } from 'react'
import { overlay } from '../three/overlay.js'
export function Labels() {
  const ref = useRef()
  useEffect(() => overlay.mount(ref.current), [])
  return <div className="labels" ref={ref} aria-hidden="true" />
}
