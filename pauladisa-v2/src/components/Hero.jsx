import { useState, useEffect } from 'react'
import Marquee from './Marquee'
import Magnetic from './Magnetic'
import Globe3D from './Globe3D'
import { IcArrow, IcCopy, IcCheck, IcArrowDown } from '../icons'

const AVAILABILITY_LABELS = {
  open_fulltime: { label: 'Open to Full-Time Roles', color: '#22c55e' },
  available_freelance: { label: 'Available for Freelance / Contract', color: '#22d3ee' },
  limited: { label: 'Booked / Limited Availability', color: '#f59e0b' },
}

export default function Hero({
  availabilityStatus = 'open_fulltime',
  availabilityNote = 'Available immediately • Remote / Relocation',
  cvDownloadEnabled = true,
}) {
  const [lagosTime, setLagosTime] = useState('')
  const [copied, setCopied] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })

  // Parallax inertia scroll animation for Dennis Snellenberg centerpiece portrait
  useEffect(() => {
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY)
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Subtle magnetic mouse parallax on hero portrait
  const handleMouseMove = (e) => {
    const { clientX, clientY } = e
    const cx = window.innerWidth / 2
    const cy = window.innerHeight / 2
    setMousePos({
      x: ((clientX - cx) / cx) * 12,
      y: ((clientY - cy) / cy) * 12
    })
  }

  // Live Lagos, Nigeria time (GMT+1)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      const timeStr = now.toLocaleTimeString('en-US', {
        timeZone: 'Africa/Lagos',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      })
      setLagosTime(timeStr)
    }
    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText('hello@pauladisa.com')
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  const scrollToContact = (e) => {
    e.preventDefault()
    document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' })
  }

  const scrollToWorks = (e) => {
    e.preventDefault()
    document.querySelector('#works')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="ds-hero" id="home" onMouseMove={handleMouseMove}>
      {/* Background Accent Gradients */}
      <div className="ds-hero-glow-orb" />

      {/* Dennis Snellenberg Centerpiece: Prominent Center Portrait with Scroll Parallax */}
      <div
        className="ds-hero-center-portrait"
        style={{
          transform: `translate3d(calc(-50% + ${mousePos.x}px), calc(-50% + ${scrollY * 0.35 + mousePos.y}px), 0) scale(${Math.max(0.85, 1 - scrollY * 0.0002)})`,
          opacity: Math.max(0.2, 1 - scrollY * 0.0014),
          transition: 'transform 0.15s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease-out',
          willChange: 'transform, opacity'
        }}
      >
        <picture className="ds-hero-picture">
          <source media="(max-width: 640px)" srcSet="/My Pic-mobile.png" />
          <img
            src="/My Pic.png"
            srcSet="/My Pic-mobile.png 960w, /My Pic.png 2400w"
            sizes="(max-width: 640px) 88vw, 580px"
            onError={(e) => {
              // Fallback to jpg if png is not yet placed
              if (!e.target.src.endsWith('/My%20Pic.jpg') && !e.target.src.endsWith('/My Pic.jpg')) {
                e.target.src = '/My Pic.jpg'
              }
            }}
            alt="Paul Adisa — Freelance Developer"
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="ds-hero-portrait-img"
          />
        </picture>
        <div className="ds-portrait-bottom-mask" />
      </div>

      {/* Dennis Snellenberg Signature: Colossal Horizontal Slider Marquee passing across hero */}
      <div className="ds-hero-slider-wrap">
        <Marquee
          text="Paul Adisa — Full-Stack Web Developer — WordPress Architect — Technical SEO — CRM & Automations — "
          speed={1.0}
        />
      </div>

      {/* Dennis Snellenberg Bottom Flanks: Located in Nigeria (Left) & Specialist (Right) */}
      <div className="ds-hero-bottom-flanks">
        {/* Left Flank: Located in Nigeria with Interactive 3D Spinning Globe */}
        <div className="ds-flank-item ds-flank-left">
          <div className="ds-flank-globe-wrap">
            <Globe3D />
          </div>
          <div className="ds-flank-text-group">
            <div className="ds-flank-top-row">
              <span className="ds-pulse-dot" />
              <span className="ds-flank-sub">Located in Nigeria</span>
            </div>
            <span className="ds-flank-main">Lagos ({lagosTime || 'GMT+1'})</span>
          </div>
        </div>

        {/* Center Quick Magnetic Pill Actions */}
        <div className="ds-flank-actions">
          {availabilityStatus !== 'hidden' && AVAILABILITY_LABELS[availabilityStatus] && (
            <a
              href="#contact"
              onClick={scrollToContact}
              className="ds-copy-pill"
              title={availabilityNote || AVAILABILITY_LABELS[availabilityStatus].label}
              style={{
                borderColor: `${AVAILABILITY_LABELS[availabilityStatus].color}55`,
                background: `${AVAILABILITY_LABELS[availabilityStatus].color}14`,
                textDecoration: 'none',
                gap: 8
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: AVAILABILITY_LABELS[availabilityStatus].color,
                  boxShadow: `0 0 8px ${AVAILABILITY_LABELS[availabilityStatus].color}`,
                  flexShrink: 0
                }}
              />
              <span>
                <strong>{AVAILABILITY_LABELS[availabilityStatus].label}</strong>
                {availabilityNote ? ` · ${availabilityNote}` : ''}
              </span>
            </a>
          )}

          <Magnetic strength={0.35}>
            <button
              className={`ds-copy-pill ${copied ? 'copied' : ''}`}
              onClick={handleCopyEmail}
              title="Copy direct email address"
            >
              {copied ? <IcCheck /> : <IcCopy />}
              <span>{copied ? 'Copied!' : 'hello@pauladisa.com'}</span>
            </button>
          </Magnetic>

          {cvDownloadEnabled && (
            <Magnetic strength={0.35}>
              <a
                href="/api/resume/download"
                className="ds-copy-pill"
                download="Paul-Adisa-CV.pdf"
                title="Download Paul Adisa CV (PDF)"
                style={{ textDecoration: 'none' }}
              >
                <IcArrowDown />
                <span>Download CV</span>
              </a>
            </Magnetic>
          )}

          <Magnetic strength={0.35}>
            <a href="#works" className="ds-works-pill" onClick={scrollToWorks}>
              <span>Selected Works</span>
              <span className="ds-pill-arrow"><IcArrowDown /></span>
            </a>
          </Magnetic>
        </div>

        {/* Right Flank: Freelance Developer & Specialist with Direction Arrow */}
        <div className="ds-flank-item ds-flank-right">
          <Magnetic strength={0.3}>
            <a href="#contact" className="ds-flank-arrow-btn" onClick={scrollToContact} aria-label="Scroll to contact">
              <svg width="18" height="18" viewBox="0 0 14 14" fill="none">
                <path d="M1 13L13 1M13 1H5M13 1V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </a>
          </Magnetic>
          <div className="ds-flank-text-group right-align">
            <span className="ds-flank-sub">Freelance</span>
            <span className="ds-flank-main">Web Developer & Engineer</span>
          </div>
        </div>
      </div>
    </section>
  )
}
