import { useEffect } from 'react'
const meta = (key, attr, content) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!content) return el?.remove()
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.append(el) }
  el.content = content
}
export function useSeo({ title, description, image, noindex, jsonLd }) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : ''
  useEffect(() => {
    if (title) document.title = title
    meta('description', 'name', description)
    meta('og:title', 'property', title)
    meta('og:description', 'property', description)
    meta('og:image', 'property', image && new URL(asset(image), location.href).href)
    meta('robots', 'name', noindex ? 'noindex' : null)
    let s = document.getElementById('ld')
    if (ld) { if (!s) { s = document.createElement('script'); s.id = 'ld'; s.type = 'application/ld+json'; document.head.append(s) } s.textContent = ld } else s?.remove()
  }, [title, description, image, noindex, ld])
}
export const asset = (p) => (!p || /^(https?:|data:|blob:)/.test(p) ? p : import.meta.env.BASE_URL + p.replace(/^\//, ''))
