import { useState, useEffect } from 'react'
import { useTheme } from '../hooks'
import { IcSun, IcMoon, IcX, IcArrow } from '../icons'
import Magnetic from './Magnetic'

const NAV = [
  { href: '#home',     label: 'Home' },
  { href: '#works',    label: 'Work' },
  { href: '#about',    label: 'About' },
  { href: '#services', label: 'Services' },
  { href: '#contact',  label: 'Contact' },
]

function scrollTo(href) {
  const el = document.querySelector(href)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function Navbar({ active }) {
  const { theme, toggle } = useTheme()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    document.body.classList.toggle('ds-drawer-open', open)
    return () => document.body.classList.remove('ds-drawer-open')
  }, [open])

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 140)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleClick = (e, href) => {
    e.preventDefault()
    scrollTo(href)
    setOpen(false)
  }

  return (
    <>
      <header className="ds-navbar">
        <Magnetic strength={0.25}>
          <a href="#home" className="ds-brand" onClick={(e) => handleClick(e, '#home')}>
            <span className="ds-brand-symbol">©</span>
            <div className="ds-brand-names">
              <span className="ds-code-by">Code by</span>
              <span className="ds-author-name">Paul Adisa</span>
            </div>
          </a>
        </Magnetic>

        <div className="ds-nav-links">
          {NAV.slice(1).map(n => (
            <Magnetic key={n.href} strength={0.35}>
              <a
                href={n.href}
                className={`ds-nav-link ${active === n.href.slice(1) ? 'active' : ''}`}
                onClick={e => handleClick(e, n.href)}
              >
                <span>{n.label}</span>
                <span className="ds-dot" />
              </a>
            </Magnetic>
          ))}
          <Magnetic strength={0.3}>
            <button className="ds-theme-toggle" onClick={toggle} title="Toggle theme" aria-label="Toggle theme">
              {theme === 'dark' ? <IcSun /> : <IcMoon />}
            </button>
          </Magnetic>
        </div>
      </header>

      {/* Floating Magnetic Menu Button on Scroll / Mobile */}
      <div className={`ds-floating-menu-wrap ${scrolled ? 'visible' : ''}`}>
        <button
          className="ds-floating-theme-btn"
          onClick={toggle}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <IcSun /> : <IcMoon />}
        </button>
        <Magnetic strength={0.4}>
          <button
            className="ds-floating-menu-btn"
            onClick={() => setOpen(true)}
            aria-label="Toggle Navigation Menu"
          >
            <span className="ds-burger-line" />
            <span className="ds-burger-line" />
          </button>
        </Magnetic>
      </div>

      {/* Dennis Snellenberg Full-Screen Luxury Sliding Menu */}
      <div className={`ds-menu-overlay ${open ? 'open' : ''}`}>
        <div className="ds-menu-backdrop" onClick={() => setOpen(false)} />
        <aside className="ds-menu-drawer" aria-label="Main menu">
          <div className="ds-menu-header">
            <span className="ds-menu-sublabel">NAVIGATION</span>
            <div className="ds-menu-header-actions">
              <button
                className="ds-drawer-theme-pill"
                onClick={toggle}
                title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
                aria-label="Toggle theme"
              >
                <span className="ds-drawer-theme-icon">{theme === 'dark' ? <IcSun /> : <IcMoon />}</span>
                <span className="ds-drawer-theme-text">{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
              <Magnetic strength={0.3}>
                <button className="ds-menu-close" onClick={() => setOpen(false)} aria-label="Close menu">
                  <IcX />
                </button>
              </Magnetic>
            </div>
          </div>

          <nav className="ds-drawer-nav">
            {NAV.map((n, idx) => (
              <a
                key={n.href}
                href={n.href}
                className={`ds-drawer-link ${active === n.href.slice(1) ? 'active' : ''}`}
                onClick={e => handleClick(e, n.href)}
              >
                <div className="ds-drawer-link-left">
                  <span className="ds-drawer-num">0{idx + 1}</span>
                  <span className="ds-drawer-label">{n.label}</span>
                </div>
                <span className="ds-drawer-arrow">
                  <IcArrow />
                </span>
              </a>
            ))}
          </nav>

          <div className="ds-drawer-footer">
            <div className="ds-footer-col">
              <span className="ds-drawer-tag">SOCIALS</span>
              <div className="ds-drawer-socials">
                <a href="https://github.com/Logozweb" target="_blank" rel="noopener noreferrer">GitHub</a>
                <a href="https://www.linkedin.com/in/paul-adisa-575318242/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
              </div>
            </div>
            <div className="ds-footer-col">
              <span className="ds-drawer-tag">LOCATION</span>
              <span className="ds-drawer-text">Lagos, Nigeria (GMT+1)</span>
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}
