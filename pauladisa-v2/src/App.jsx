import { useState, useEffect, lazy, Suspense } from 'react'
import { useScrollSpy, useScrollReveal, resolveSystemTheme, syncColorSchemeMeta } from './hooks'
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

const DEFAULT_SITE_SETTINGS = {
  aiChatEnabled: false,
  worksDefaultView: 'list',
  worksDefaultCategory: 'all',
  worksPerPage: 8,
  worksAllPerPage: 9,
  availabilityStatus: 'open_fulltime',
  availabilityNote: 'Available immediately • Remote / Relocation',
  cvDownloadEnabled: true,
  cvFilePath: '/Paul Adisa.pdf',
  defaultTheme: 'dark',
  preloaderMode: 'on',
  smoothScrollEnabled: true,
  visibleSections: {
    about: true,
    resume: true,
    services: true,
    works: true,
    testimonials: true,
    contact: true,
  },
  maintenanceMode: false,
  maintenanceMessage: 'Portfolio is currently undergoing scheduled updates. Please check back shortly or reach out via hello@pauladisa.com.',
}

export default function App() {
  const path = window.location.pathname
  const isAdminPath = path.startsWith(ADMIN_PATH) || path.includes(ADMIN_PATH)
  const [page, setPage] = useState(isAdminPath ? 'admin-login' : 'public')
  const [authed, setAuthed] = useState(false)
  const [loading, setLoading] = useState(isAdminPath)
  const [preloaderActive, setPreloaderActive] = useState(!isAdminPath)
  const [siteSettings, setSiteSettings] = useState(DEFAULT_SITE_SETTINGS)

  // Activate luxury smooth inertia scroll & editorial scroll reveals
  useLenis(siteSettings.smoothScrollEnabled)
  useScrollReveal()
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

  // Load public site settings (availability, CV, display defaults, visitor UX, maintenance mode)
  useEffect(() => {
    if (isAdminPath) return
    fetch('/api/settings/public')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!data) return
        setSiteSettings(prev => ({
          ...prev,
          ...data,
          visibleSections: { ...prev.visibleSections, ...(data.visibleSections || {}) },
        }))
        if (data.preloaderMode === 'off') {
          setPreloaderActive(false)
        }
        // Apply admin default theme only if visitor has not manually toggled theme
        if (!localStorage.getItem('pa-theme-user') && data.defaultTheme) {
          const resolved = resolveSystemTheme(data.defaultTheme)
          document.documentElement.setAttribute('data-theme', resolved)
          document.body.setAttribute('data-theme', resolved)
          syncColorSchemeMeta(data.defaultTheme === 'system' ? 'light dark' : resolved)
          localStorage.setItem('pa-theme', resolved)
        }
      })
      .catch(() => {
        setSiteSettings(prev => ({ ...prev, aiChatEnabled: true }))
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

  if (siteSettings.maintenanceMode && !isAdminPath) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: 'var(--bg)',
        color: 'var(--text)',
        textAlign: 'center',
      }}>
        <div style={{
          maxWidth: 540,
          padding: '40px 32px',
          borderRadius: 20,
          border: '1px solid var(--border)',
          background: 'rgba(255,255,255,0.03)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.35)'
        }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 14px',
            borderRadius: 999,
            background: 'rgba(34, 211, 238, 0.12)',
            color: 'var(--cyan)',
            fontSize: 12,
            fontWeight: 600,
            marginBottom: 18
          }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--cyan)' }} />
            Updating Portfolio
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 12px 0' }}>Paul Adisa</h1>
          <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--text-2)', margin: '0 0 24px 0' }}>
            {siteSettings.maintenanceMessage || DEFAULT_SITE_SETTINGS.maintenanceMessage}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <a href="mailto:hello@pauladisa.com" className="btn btn-primary btn-sm" style={{ textDecoration: 'none' }}>
              Email hello@pauladisa.com
            </a>
            {siteSettings.cvDownloadEnabled && (
              <a href="/api/resume/download" download="Paul-Adisa-CV.pdf" className="btn btn-ghost btn-sm" style={{ textDecoration: 'none' }}>
                Download CV (PDF)
              </a>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Dennis Snellenberg Multilingual Curve Preloader */}
      {preloaderActive && siteSettings.preloaderMode !== 'off' && (
        <Preloader mode={siteSettings.preloaderMode} onComplete={() => setPreloaderActive(false)} />
      )}

      {/* Skip link for keyboard & screen-reader accessibility */}
      <a href="#main-content" className="skip-link">Skip to main content</a>

      {/* Fluid Magnetic Cursor */}
      <MagneticCursor />

      <Navbar active={activeSection} />
      <main id="main-content" className="page">
        <Hero
          availabilityStatus={siteSettings.availabilityStatus}
          availabilityNote={siteSettings.availabilityNote}
          cvDownloadEnabled={siteSettings.cvDownloadEnabled}
        />
        <Suspense fallback={pageFallback}>
          {siteSettings.visibleSections.about !== false && <About />}
          {siteSettings.visibleSections.resume !== false && (
            <Resume cvDownloadEnabled={siteSettings.cvDownloadEnabled} />
          )}
          {siteSettings.visibleSections.services !== false && <Services />}
          {siteSettings.visibleSections.works !== false && (
            <Works
              activeProjectId={activeProjectId}
              onProjectClosed={() => setActiveProjectId(null)}
              defaultViewMode={siteSettings.worksDefaultView}
              defaultCategory={siteSettings.worksDefaultCategory}
              projectsPerPage={siteSettings.worksPerPage}
              allProjectsPerPage={siteSettings.worksAllPerPage}
            />
          )}
          {siteSettings.visibleSections.testimonials !== false && <Testimonials />}
          {siteSettings.visibleSections.contact !== false && <Contact />}
        </Suspense>
      </main>

      {/* Floating Interactive AI Portfolio Assistant */}
      {siteSettings.aiChatEnabled && (
        <AIAssistant onOpenProject={(id) => setActiveProjectId(id)} />
      )}
    </>
  )
}
