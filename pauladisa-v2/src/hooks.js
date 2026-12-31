import { useState, useEffect, useRef, useCallback } from 'react'

/* ── useTheme ───────────────────────────────── */
export function resolveSystemTheme(mode) {
  if (mode === 'light' || mode === 'dark') return mode
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  }
  return 'dark'
}

export function syncColorSchemeMeta(scheme) {
  if (typeof document === 'undefined') return
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) {
    meta.setAttribute('content', scheme === 'light' || scheme === 'dark' ? scheme : 'light dark')
  }
}

export function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('pa-theme') || 'dark')
  useEffect(() => {
    const val = theme === 'light' ? 'light' : 'dark'
    document.documentElement.setAttribute('data-theme', val)
    document.body.setAttribute('data-theme', val)
    syncColorSchemeMeta(val)
    localStorage.setItem('pa-theme', val)
  }, [theme])
  const toggle = useCallback(() => {
    localStorage.setItem('pa-theme-user', '1')
    setTheme(t => (t === 'dark' ? 'light' : 'dark'))
  }, [])
  return { theme, toggle, setTheme }
}

/* ── useScrollSpy ───────────────────────────── */
export function useScrollSpy(ids) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    const obs = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id) }),
      { rootMargin: '-40% 0px -55% 0px', threshold: 0 }
    )

    const observed = new Set()
    const observeId = (id) => {
      const el = document.getElementById(id)
      if (el && !observed.has(el)) {
        obs.observe(el)
        observed.add(el)
      }
    }

    ids.forEach(observeId)

    const mo = new MutationObserver(() => ids.forEach(observeId))
    mo.observe(document.body, { childList: true, subtree: true })

    return () => {
      mo.disconnect()
      obs.disconnect()
    }
  }, [ids])
  return active
}

/* ── useReveal ──────────────────────────────── */
export function useReveal(threshold = 0.1) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { el.classList.add('in'); obs.unobserve(el) }
    }, { threshold })
    obs.observe(el)
    return () => obs.disconnect()
  }, [threshold])
  return ref
}

/* ── useCounter ─────────────────────────────── */
export function useCounter(target) {
  const num = parseInt(target, 10) || 0
  const suffix = String(target).replace(String(num), '')
  const [val, setVal] = useState(0)
  const ref = useRef(null)
  const done = useRef(false)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const obs = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || done.current) return
      done.current = true
      const dur = 1200; const start = performance.now()
      const tick = (now) => {
        const t = Math.min(1, (now - start) / dur)
        const ease = 0.5 - Math.cos(Math.PI * t) / 2
        setVal(Math.round(num * ease))
        if (t < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [num])
  return { ref, display: `${val}${suffix}` }
}

/* ── useToast ───────────────────────────────── */
export function useToast() {
  const [toast, setToast] = useState(null)
  const show = useCallback((msg, type = 'ok', ms = 3000) => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), ms)
  }, [])
  return { toast, show }
}

/* ── useScrollReveal ────────────────────────── */
export function useScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed')
          }
        })
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    )

    const attach = () => {
      const elements = document.querySelectorAll(
        '.ds-reveal, .ds-reveal-card, .ds-project-row, .ds-service-card, .ds-role-card, .ds-cert-card, .ds-edu-card, .ds-testimonial-card, .ds-contact-main, .ds-contact-pills-row, .ds-about-col, .ds-stat-item, .ds-grid-card'
      )
      elements.forEach((el) => observer.observe(el))
    }

    attach()
    const timer = setTimeout(attach, 400)
    const mo = new MutationObserver(attach)
    mo.observe(document.body, { childList: true, subtree: true })

    return () => {
      clearTimeout(timer)
      mo.disconnect()
      observer.disconnect()
    }
  }, [])
}

