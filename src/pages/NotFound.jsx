import { useEffect } from 'react'
import { Btn } from '../components/ui.jsx'
import { useSeo } from '../lib/seo.js'
import { useStore } from '../lib/store.js'
export default function NotFound() {
  useSeo({ title: 'Page not found', noindex: true })
  useEffect(() => useStore.setState({ active: null }), [])
  return <main className="lost"><h1 className="display">This page<br />does not exist.</h1><p>The address may have changed. Start again from the company selection.</p><Btn to="/" arrow="right">Choose a company</Btn></main>
}
