import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { startLenis, ScrollTrigger } from './lib/scroll.js'
import { loadCompanies } from './lib/content.js'
import { useStore } from './lib/store.js'
import { Preloader } from './components/Preloader.jsx'
import { Cursor } from './components/Cursor.jsx'
import { Labels } from './components/Labels.jsx'
import CompanyPage from './pages/CompanyPage.jsx'

const StageCanvas = lazy(() => import('./three/StageCanvas.jsx'))
const Admin = lazy(() => import('./pages/admin/Admin.jsx'))

function Site() {
  const webgl = useStore((s) => s.webgl)
  useEffect(() => startLenis(), [])
  useEffect(() => { document.fonts.ready.then(() => ScrollTrigger.refresh()) }, [])
  useEffect(() => { if (!webgl) { document.documentElement.classList.add('no-webgl'); useStore.setState({ progress: 1, assetsReady: true }) } }, [webgl])
  return (
    <>
      {webgl && <Suspense fallback={null}><StageCanvas /></Suspense>}
      <Labels />
      <Routes>
        <Route path="/:section?/:item?" element={<CompanyPage index={0} />} />
      </Routes>
      <Preloader />
      <Cursor />
      <div className="live" aria-live="polite" />
    </>
  )
}

export default function App() {
  const admin = useLocation().pathname.startsWith('/admin')
  useEffect(() => { if (!admin) loadCompanies() }, [admin])
  return admin ? <Suspense fallback={null}><Admin /></Suspense> : <Site />
}
