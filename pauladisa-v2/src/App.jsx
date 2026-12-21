import { useState, useEffect, lazy, Suspense } from 'react'
import { useScrollSpy, useScrollReveal } from './hooks'
import { useLenis } from './hooks/useLenis'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Preloader from './components/Preloader'
import AIAssistant from './components/AIAssistant'
import MagneticCursor from './components/MagneticCursor'
import { ADMIN_PATH } from './config'

const About = lazy(() => import('./components/About'))
const Resume = lazy(() => import('./components/Resume'))
const Services = lazy(() => import('./components/Services'))
const Works = lazy(() => import('./components/Works'))
const Testimonials = lazy(() => import('./components/Testimonials'))
const Contact = lazy(() => import('./components/Contact'))
const AdminLogin = lazy(() => import('./components/AdminLogin'))
const AdminDashboard = lazy(() => import('./components/AdminDashboard'))

const SECTIONS = ['home', 'about', 'resume', 'services', 'works', 'testimonials', 'contact']

export default function App() {
  // Activate luxury smooth inertia scroll & editorial scroll reveals
  useLenis()
  useScrollReveal()

  const path = window.location.pathname
  const isAdminPath = path.startsWith(ADMIN_PATH) || path.includes(ADMIN_PATH)
  const [page, setPage] = useState(isAdminPath ? 'admin-login' : 'public')
  const [authed, setAuthed] = useState(false)
  const [loading, setLoading] = useState(isAdminPath)
  const [preloaderActive, setPreloaderActive] = useState(!isAdminPath)
  const [aiChatEnabled, setAiChatEnabled] = useState(false)
  const [worksDefaultView, setWorksDefaultView] = useState('list')
  const [activeProjectId, setActiveProjectId] = useState(() => {
    const m = window.location.pathname.match(/^\/(?:project|work)\/(\d+)/)
    return m ? Number(m[1]) : null
  })
  const activeSection = useScrollSpy(SECTIONS)

  // Check auth status; do not block the public page render
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/me', { credentials: 'same-origin' })
        const j = await res.json()

        if (isAdminPath) {
          if (j.userId) {
            setPage('admin')
            setAuthed(true)
          } else {
            setPage('admin-login')
          }
        } else if (j.userId) {
          setAuthed(true)
        }
      } catch {
        if (isAdminPath) {
          setPage('admin-login')
        }
      } finally {
        if (isAdminPath) {
          setLoading(false)
        }
      }
    }
    checkAuth()
  }, [path, isAdminPath])

  // Load public feature flags (e.g., Paul AI chatbot enabled/disabled)
  useEffect(() => {
    if (isAdminPath) return
    fetch('/api/settings/public')
      .then(r => (r.ok ? r.json() : { aiChatEnabled: true, worksDefaultView: 'list' }))
      .then(data => {
        setAiChatEnabled(data.aiChatEnabled !== false)
        setWorksDefaultView(data.worksDefaultView === 'grid' ? 'grid' : 'list')
      })
      .catch(() => {
        setAiChatEnabled(true)
        setWorksDefaultView('list')
      })
  }, [isAdminPath])

  // Real-time visitor presence detection & WhatsApp notification beacon
  useEffect(() => {
    if (isAdminPath) return
    try {
      const pinged = sessionStorage.getItem('pa_vp_sent')
      if (!pinged) {
        sessionStorage.setItem('pa_vp_sent', '1')
        fetch('/api/visitor-ping', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            page: window.location.pathname + window.location.search + window.location.hash,
            referrer: document.referrer || 'Direct Visit',
            screen: typeof window !== 'undefined' ? `${window.screen.width}x${window.screen.height}` : ''
          }),
          keepalive: true
        }).catch(() => {})
      }
    } catch {}
  }, [isAdminPath])

  const handleAdminLogin = () => {
    setPage('admin')
    setAuthed(true)
    window.history.pushState(null, '', ADMIN_PATH)
  }

  const handleAdminLogout = () => {
    setPage('public')
    setAuthed(false)
    window.history.pushState(null, '', '/')
  }

  const pageFallback = <div className="page-loading" aria-live="polite">Loading content…</div>
  const adminFallback = <div className="page-loading" aria-live="polite">Loading admin…</div>

  if (loading) {
    return <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', color: 'var(--text)' }}>Loading...</div>
  }

  if (page === 'admin-login') {
    return (
      <Suspense fallback={adminFallback}>
        <AdminLogin onLogin={handleAdminLogin} />
      </Suspense>
    )
  }

  if (page === 'admin' && authed) {
    return (
      <Suspense fallback={adminFallback}>
        <AdminDashboard onLogout={handleAdminLogout} />
      </Suspense>
    )
  }

  return (
    <>
      {/* Dennis Snellenberg Multilingual Curve Preloader */}
      {preloaderActive && (
        <Preloader onComplete={() => setPreloaderActive(false)} />
      )}

      {/* Fluid Magnetic Cursor */}
      <MagneticCursor />

      <Navbar active={activeSection} />
      <div className="page">
        <Hero />
        <Suspense fallback={pageFallback}>
          <About />
          <Resume />
          <Services />
          <Works
            activeProjectId={activeProjectId}
            onProjectClosed={() => setActiveProjectId(null)}
            defaultViewMode={worksDefaultView}
          />
          <Testimonials />
          <Contact />
        </Suspense>
      </div>

      {/* Floating Interactive AI Portfolio Assistant */}
      {aiChatEnabled && (
        <AIAssistant onOpenProject={(id) => setActiveProjectId(id)} />
      )}
    </>
  )
}
