import { useState, useEffect } from 'react'
import Magnetic from './Magnetic'
import { IcChevL, IcChevR, IcArrowDown, IcX, IcArrow, IcAward } from '../icons'
import { resolveUrl } from '../utils/paths'

const DEFAULT_EXPERIENCES = [
  {
    period: 'Aug 2026 — Present',
    company: 'Buckler Systems Limited',
    location: 'Nigeria',
    role: 'Web Developer / E-commerce Officer',
    desc: 'Managed end-to-end storefront operations, inventory synchronization, and custom schema optimization. Engineered cross-functional digital workflows pairing e-commerce with CRM tools, automated notification pipelines, custom PHP plugins, and cPanel/DNS server tuning.'
  },
  {
    period: 'Mar 2026 — Jul 2026',
    company: 'MNIKS Purple',
    location: 'Nigeria (Remote)',
    role: 'WordPress & Web Developer',
    desc: 'Optimized platform performance using lazy loading, font preloading, caching, and database cleaning. Restructured data to migrate 1,600+ products, created AI-generated visuals, and established a unified design system.'
  },
  {
    period: 'Sep 2025 — Jan 2026',
    company: 'Ditrop',
    location: 'United Kingdom (Remote)',
    role: 'Web Developer',
    desc: 'Developed a custom service cost calculator plugin to boost quote request conversions. Built the main company website from scratch, translated complex Figma designs into responsive interfaces, and launched product-specific landing sites.'
  },
  {
    period: 'Aug 2025 — Sep 2025',
    company: 'Wellfareway Consulting LLC',
    location: 'United States (Remote)',
    role: 'Web & SEO Developer',
    desc: 'Engineered a sleek, responsive corporate web layout and executed technical on-page optimizations to maximize visibility and indexing on search engines.'
  },
  {
    period: 'Mar 2024 — Sep 2025',
    company: 'Mediv Consult',
    location: 'Nigeria (Remote)',
    role: 'Web Developer',
    desc: 'Built custom dynamic web systems with Elementor and Advanced Custom Fields (ACF). Improved UI accessibility resulting in a 30% increase in engagement metrics, and optimized Core Web Vitals via code minification.'
  },
  {
    period: 'Sep 2023 — Aug 2025',
    company: 'PowerWeb Design',
    location: 'Miami, USA (Remote)',
    role: 'Website Developer',
    desc: 'Collaborated with design teams to translate requirements into accessible, responsive interfaces using HTML5, CSS3, and JavaScript, while executing technical SEO to drive organic search traffic.'
  },
  {
    period: 'Sep 2021 — Dec 2024',
    company: 'Elior Digital Agency',
    location: 'United States (Remote)',
    role: 'Web Developer',
    desc: 'Developed bespoke client websites in a digital agency setting, standardizing UI consistency and boosting mobile responsiveness to improve conversion by 30%.'
  },
  {
    period: 'Mar 2020 — May 2024',
    company: 'ProfitableChoice LLC',
    location: 'Nigeria',
    role: 'Web Developer',
    desc: 'Developed full-stack web platforms from scratch, boosting organic traffic by 45% via Core Web Vitals, Google Lighthouse tuning, and robust WordPress security hardening.'
  }
]

const DEFAULT_CERTIFICATIONS = [
  { year: '2026', title: 'Microsoft Azure Essentials', issuer: 'Microsoft & LinkedIn' },
  { year: '2026', title: 'Sales & Marketing', issuer: 'Jobberman' },
  { year: '2025', title: 'A.I Agent & Engineering', issuer: 'ConCreap' },
  { year: '2025', title: 'Prompt Engineering', issuer: 'Udemy' },
  { year: '2025', title: 'WordPress Web Design', issuer: 'Udemy' }
]

const DEFAULT_EDUCATION = [
  { year: '2024', degree: 'Post-Graduate Diploma — ICT', school: 'SQI College of ICT' },
  { year: '2021', degree: 'B.Tech, Computer Engineering', school: 'Ladoke Akintola University of Technology (LAUTECH)' }
]

const ITEMS_PER_PAGE = 4
const CERTS_PER_PAGE = 5

export default function Resume({ cvDownloadEnabled = true }) {
  const [experiences, setExperiences] = useState(DEFAULT_EXPERIENCES)
  const [certifications, setCertifications] = useState(DEFAULT_CERTIFICATIONS)
  const [education, setEducation] = useState(DEFAULT_EDUCATION)
  const [expandedExp, setExpandedExp] = useState(0)
  const [page, setPage] = useState(0)
  const [certPage, setCertPage] = useState(0)
  const [selectedCert, setSelectedCert] = useState(null)

  useEffect(() => {
    fetch('/api/experiences')
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (Array.isArray(data) && data.length > 0) setExperiences(data) })
      .catch(() => {})

    fetch('/api/certifications')
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (Array.isArray(data) && data.length > 0) setCertifications(data) })
      .catch(() => {})

    fetch('/api/education')
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (Array.isArray(data) && data.length > 0) setEducation(data) })
      .catch(() => {})
  }, [])

  const totalPages = Math.max(1, Math.ceil(experiences.length / ITEMS_PER_PAGE))
  const currentItems = experiences.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE)

  const handlePrev = () => setPage(p => Math.max(0, p - 1))
  const handleNext = () => setPage(p => Math.min(totalPages - 1, p + 1))

  const toggleExp = (actualIndex) => {
    setExpandedExp(prev => prev === actualIndex ? null : actualIndex)
  }

  const certTotalPages = Math.max(1, Math.ceil(certifications.length / CERTS_PER_PAGE))
  const currentCerts = certifications.slice(certPage * CERTS_PER_PAGE, (certPage + 1) * CERTS_PER_PAGE)

  useEffect(() => {
    if (!selectedCert) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') setSelectedCert(null) }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [selectedCert])

  return (
    <section id="resume" className="ds-resume-section">
      <div className="ds-resume-container">
        <div className="ds-resume-header">
          <div>
            <span className="ds-section-sub">CAREER TRAJECTORY</span>
            <h2 className="ds-section-title">Experience & History</h2>
          </div>

          <div className="ds-pagination-meta" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span>Showing {page * ITEMS_PER_PAGE + 1}–{Math.min((page + 1) * ITEMS_PER_PAGE, experiences.length)} of {experiences.length} positions</span>
            {cvDownloadEnabled && (
              <a
                href="/api/resume/download"
                download="Paul-Adisa-CV.pdf"
                className="ds-copy-pill"
                style={{ textDecoration: 'none', padding: '7px 14px', fontSize: 13 }}
              >
                <IcArrowDown style={{ width: 14, height: 14 }} />
                <span>Download CV (PDF)</span>
              </a>
            )}
          </div>
        </div>

        {/* Editorial Career Timeline Rows (Paginated & Collapsible) */}
        <div className="ds-experience-list">
          {currentItems.map((exp, idx) => {
            const actualIndex = page * ITEMS_PER_PAGE + idx
            const isExpanded = expandedExp === actualIndex
            return (
              <div
                key={actualIndex}
                className={`ds-exp-row ${isExpanded ? 'expanded' : ''}`}
                onClick={() => toggleExp(actualIndex)}
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    toggleExp(actualIndex)
                  }
                }}
              >
                <div className="ds-exp-period">{exp.period}</div>
                <div className="ds-exp-main">
                  <div className="ds-exp-company-row">
                    <h3 className="ds-exp-company">{exp.company}</h3>
                    <span className="ds-exp-role">{exp.role}</span>
                    <span className="ds-exp-chevron" aria-hidden="true">
                      <IcChevR />
                    </span>
                  </div>
                  <div className={`ds-collapsible-wrap ${isExpanded ? 'open' : ''}`}>
                    <div className="ds-collapsible-inner">
                      <p className="ds-exp-desc">{exp.desc}</p>
                    </div>
                  </div>
                </div>
                <div className="ds-exp-location">{exp.location}</div>
              </div>
            )
          })}
        </div>

        {/* Experience Pagination Controls */}
        <div className="ds-pagination-bar">
          <div className="ds-page-indicator">
            <span>Page 0{page + 1}</span>
            <span className="ds-page-total"> / 0{totalPages}</span>
          </div>

          <div className="ds-pagination-pills">
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                className={`ds-page-btn ${page === i ? 'active' : ''}`}
                onClick={() => setPage(i)}
                aria-label={`Go to experience page ${i + 1}`}
              >
                {i + 1}
              </button>
            ))}
          </div>

          <div className="ds-pagination-arrows">
            <Magnetic strength={0.35}>
              <button
                className="ds-page-arrow-btn"
                onClick={handlePrev}
                disabled={page === 0}
                aria-label="Previous positions"
              >
                <IcChevL />
              </button>
            </Magnetic>
            <Magnetic strength={0.35}>
              <button
                className="ds-page-arrow-btn"
                onClick={handleNext}
                disabled={page === totalPages - 1}
                aria-label="Next positions"
              >
                <IcChevR />
              </button>
            </Magnetic>
          </div>
        </div>

        {/* Certifications Section from Updated CV */}
        <div className="ds-credentials-section">
          <div className="ds-credentials-block">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <span className="ds-section-sub">VERIFIED CERTIFICATIONS</span>
              {certTotalPages > 1 && (
                <span style={{ fontSize: 12, color: 'var(--text-3)' }}>
                  Showing {certPage * CERTS_PER_PAGE + 1}–{Math.min((certPage + 1) * CERTS_PER_PAGE, certifications.length)} of {certifications.length}
                </span>
              )}
            </div>

            <div className="ds-certs-grid">
              {currentCerts.map((cert, idx) => {
                const bgUrl = cert.image_path ? resolveUrl(`/${cert.image_path.replace(/^\/+/, '')}`) : ''
                return (
                  <div
                    key={cert.id || idx}
                    role="button"
                    tabIndex={0}
                    className={`ds-cert-card ${bgUrl ? 'has-cert-bg' : ''}`}
                    onClick={() => setSelectedCert(cert)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelectedCert(cert)
                      }
                    }}
                    aria-label={`View ${cert.title} certificate`}
                  >
                    {bgUrl && (
                      <>
                        <div className="ds-cert-bg" style={{ backgroundImage: `url("${bgUrl}")` }} />
                        <div className="ds-cert-scrim" />
                      </>
                    )}
                    <div className="ds-cert-content">
                      <span className="ds-cert-year">{cert.year}</span>
                      <h4 className="ds-cert-title">{cert.title}</h4>
                      <p className="ds-cert-issuer">{cert.issuer}</p>
                      <span className="ds-cert-cta">
                        <span>{cert.verify_url ? 'View & Verify' : 'View Certificate'}</span>
                        <IcArrow size={13} />
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            {certTotalPages > 1 && (
              <div className="ds-pagination-bar" style={{ marginTop: 28 }}>
                <div className="ds-page-indicator">
                  <span>Page 0{certPage + 1}</span>
                  <span className="ds-page-total"> / 0{certTotalPages}</span>
                </div>
                <div className="ds-pagination-pills">
                  {Array.from({ length: certTotalPages }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`ds-page-btn ${certPage === i ? 'active' : ''}`}
                      onClick={() => setCertPage(i)}
                      aria-label={`Go to certifications page ${i + 1}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <div className="ds-pagination-arrows">
                  <button
                    type="button"
                    className="ds-page-arrow-btn"
                    onClick={() => setCertPage(p => Math.max(0, p - 1))}
                    disabled={certPage === 0}
                    aria-label="Previous certifications"
                  >
                    <IcChevL />
                  </button>
                  <button
                    type="button"
                    className="ds-page-arrow-btn"
                    onClick={() => setCertPage(p => Math.min(certTotalPages - 1, p + 1))}
                    disabled={certPage === certTotalPages - 1}
                    aria-label="Next certifications"
                  >
                    <IcChevR />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Education & Academic Credentials */}
          <div className="ds-credentials-block" style={{ marginTop: 48 }}>
            <span className="ds-section-sub">EDUCATION</span>
            <div className="ds-edu-grid">
              {education.map((edu, idx) => (
                <div key={edu.id || idx} className="ds-edu-card">
                  <span className="ds-edu-year">{edu.year}</span>
                  <h4 className="ds-edu-degree">{edu.degree}</h4>
                  <p className="ds-edu-school">{edu.school}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Certification Detail & Verification Popup Modal */}
      {selectedCert && (
        <div
          className="modal-backdrop-large"
          data-lenis-prevent="true"
          onWheel={e => e.stopPropagation()}
          onTouchMove={e => e.stopPropagation()}
          onClick={e => e.target === e.currentTarget && setSelectedCert(null)}
        >
          <div
            className="modal-large"
            data-lenis-prevent="true"
            onClick={e => e.stopPropagation()}
          >
            <div className="project-detail-header">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="project-detail-title">{selectedCert.title}</div>
                <div className="project-detail-meta">
                  <span className="work-cat web">
                    <IcAward />
                    VERIFIED CERTIFICATION
                  </span>
                  {selectedCert.year && (
                    <span className="project-client-badge">
                      Issued: <strong>{selectedCert.year}</strong>
                    </span>
                  )}
                  {selectedCert.issuer && (
                    <span className="project-client-badge">
                      By: <strong>{selectedCert.issuer}</strong>
                    </span>
                  )}
                  {selectedCert.credential_id && (
                    <span className="project-client-badge">
                      ID: <strong>{selectedCert.credential_id}</strong>
                    </span>
                  )}
                </div>
              </div>
              <button className="nav-icon-btn" onClick={() => setSelectedCert(null)} aria-label="Close certificate modal">
                <IcX />
              </button>
            </div>

            {selectedCert.image_path ? (
              <div
                className="project-detail-hero"
                style={{
                  background: 'rgba(0,0,0,0.35)',
                  borderRadius: 14,
                  padding: 12,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  maxHeight: 480,
                }}
              >
                <img
                  src={resolveUrl(`/${selectedCert.image_path.replace(/^\/+/, '')}`)}
                  alt={selectedCert.title}
                  style={{ maxHeight: 456, width: '100%', objectFit: 'contain', borderRadius: 10 }}
                  loading="eager"
                />
              </div>
            ) : (
              <div
                style={{
                  padding: '36px 24px',
                  borderRadius: 14,
                  border: '1px dashed var(--border)',
                  textAlign: 'center',
                  color: 'var(--text-3)',
                  marginBottom: 18,
                  fontSize: 14,
                }}
              >
                Certificate image not uploaded yet.
              </div>
            )}

            {selectedCert.description && (
              <div className="project-detail-content" style={{ marginTop: 18 }}>
                <p style={{ margin: 0, lineHeight: 1.7, color: 'var(--text-2)', fontSize: 15 }}>
                  {selectedCert.description}
                </p>
              </div>
            )}

            <div className="project-detail-footer" style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedCert(null)}>
                Close
              </button>
              {selectedCert.verify_url && (
                <a
                  href={selectedCert.verify_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                  style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}
                >
                  <span>Verify Credential</span>
                  <IcArrow size={15} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
