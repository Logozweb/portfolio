import { useState, useEffect } from 'react'
import {
  IcPlus, IcEdit, IcTrash, IcX, IcCheck, IcStar,
  IcAward, IcBriefcase, IcZap, IcSearch
} from '../icons'


async function parseError(res, fallback) {
  try {
    const text = await res.text();
    try {
      const json = JSON.parse(text);
      if (json && json.error) return json.error;
    } catch {}
    if (text) {
      if (text.includes('Cannot POST') || text.includes('Cannot PUT') || text.includes('Cannot DELETE')) {
        return 'Server route not loaded. Please restart the Node.js app in cPanel.';
      }
      if (text.trim().startsWith('<')) {
        return `Server returned status ${res.status} (${res.statusText || 'Error'})`;
      }
      return text.slice(0, 120);
    }
  } catch {}
  return fallback || `Request failed (${res.status})`;
}


const DEFAULT_SERVICES = [
  { id: 1, num: '01', title: 'Full-Stack Web Development & Modern Web Apps', desc: 'Bespoke, high-converting digital platforms and interactive web applications engineered with clean React.js, modern JavaScript (ES6+), HTML5, and CSS3. Built for lightning-fast speeds, seamless interactivity, and pixel-perfect responsiveness across all screen sizes.', tags: ['React.js', 'Node.js', 'JavaScript (ES6+)', 'Clean Code', 'Responsive UI'], sort_order: 1 },
  { id: 2, num: '02', title: 'Backend Architecture & REST API Engineering', desc: 'Scalable server-side architectures, REST API integrations, and robust database design using Node.js, Express, Python, and MySQL. Structured to handle high-traffic concurrency, secure authentication, and real-time data synchronization.', tags: ['Node.js', 'Python', 'REST APIs', 'MySQL', 'Database Design'], sort_order: 2 },
  { id: 3, num: '03', title: 'CRM Systems & Automated Workflow Pipelines', desc: 'End-to-end CRM integrations (HubSpot, GoHighLevel), automated webhook pipelines, and notification bots. Connecting frontend customer touchpoints directly into automated operational workflows to supercharge conversion tracking and team productivity.', tags: ['CRM Integrations', 'Webhooks', 'Automations', 'API Pipelines'], sort_order: 3 },
  { id: 4, num: '04', title: 'Custom WordPress & Bespoke Plugin Architecture', desc: 'Advanced custom theme development from scratch, bespoke WordPress plugins, and high-performance builder setups (Elementor, Divi, ACF, WPLMS). Enterprise-grade content architecture tailored for maintainability, speed, and zero plugin bloat.', tags: ['Custom Themes', 'Plugin Development', 'ACF', 'Elementor', 'WooCommerce'], sort_order: 4 },
  { id: 5, num: '05', title: 'Technical SEO & Core Web Vitals Optimization', desc: 'Comprehensive technical SEO audits, structured JSON-LD schema markup, font preloading, image optimization, and server-side caching. Proven track record tuning web platforms to achieve consistent 95–100 Google PageSpeed scores and top organic visibility.', tags: ['Core Web Vitals', 'PageSpeed 100', 'JSON-LD Schema', 'Technical Audits'], sort_order: 5 },
  { id: 6, num: '06', title: 'E-Commerce Storefronts & Cloud Infrastructure', desc: 'Scalable e-commerce systems (WooCommerce, Shopify) handling thousands of live products, optimized checkout funnels, and payment gateway integrations. Backed by secure cPanel/WHM server tuning and Microsoft Azure cloud essentials.', tags: ['WooCommerce', 'Payment Gateways', 'cPanel / WHM', 'Azure', 'Security'], sort_order: 6 }
];

const DEFAULT_EXPERIENCES = [
  { id: 1, period: 'Aug 2026 — Present', company: 'Buckler Systems Limited', location: 'Nigeria', role: 'Web Developer / E-commerce Officer', desc: 'Managed end-to-end storefront operations, inventory synchronization, and custom schema optimization. Engineered cross-functional digital workflows pairing e-commerce with CRM tools, automated notification pipelines, custom PHP plugins, and cPanel/DNS server tuning.', sort_order: 1 },
  { id: 2, period: 'Mar 2026 — Jul 2026', company: 'MNIKS Purple', location: 'Nigeria (Remote)', role: 'WordPress & Web Developer', desc: 'Optimized platform performance using lazy loading, font preloading, caching, and database cleaning. Restructured data to migrate 1,600+ products, created AI-generated visuals, and established a unified design system.', sort_order: 2 },
  { id: 3, period: 'Sep 2025 — Jan 2026', company: 'Ditrop', location: 'United Kingdom (Remote)', role: 'Web Developer', desc: 'Developed a custom service cost calculator plugin to boost quote request conversions. Built the main company website from scratch, translated complex Figma designs into responsive interfaces, and launched product-specific landing sites.', sort_order: 3 },
  { id: 4, period: 'Aug 2025 — Sep 2025', company: 'Wellfareway Consulting LLC', location: 'United States (Remote)', role: 'Web & SEO Developer', desc: 'Engineered a sleek, responsive corporate web layout and executed technical on-page optimizations to maximize visibility and indexing on search engines.', sort_order: 4 },
  { id: 5, period: 'Mar 2024 — Sep 2025', company: 'Mediv Consult', location: 'Nigeria (Remote)', role: 'Web Developer', desc: 'Built custom dynamic web systems with Elementor and Advanced Custom Fields (ACF). Improved UI accessibility resulting in a 30% increase in engagement metrics, and optimized Core Web Vitals via code minification.', sort_order: 5 },
  { id: 6, period: 'Sep 2023 — Aug 2025', company: 'PowerWeb Design', location: 'Miami, USA (Remote)', role: 'Website Developer', desc: 'Collaborated with design teams to translate requirements into accessible, responsive interfaces using HTML5, CSS3, and JavaScript, while executing technical SEO to drive organic search traffic.', sort_order: 6 },
  { id: 7, period: 'Sep 2021 — Dec 2024', company: 'Elior Digital Agency', location: 'United States (Remote)', role: 'Web Developer', desc: 'Developed bespoke client websites in a digital agency setting, standardizing UI consistency and boosting mobile responsiveness to improve conversion by 30%.', sort_order: 7 },
  { id: 8, period: 'Mar 2020 — May 2024', company: 'ProfitableChoice LLC', location: 'Nigeria', role: 'Web Developer', desc: 'Developed full-stack web platforms from scratch, boosting organic traffic by 45% via Core Web Vitals, Google Lighthouse tuning, and robust WordPress security hardening.', sort_order: 8 }
];

const DEFAULT_CERTIFICATIONS = [
  { id: 1, year: '2026', title: 'Microsoft Azure Essentials', issuer: 'Microsoft & LinkedIn', sort_order: 1 },
  { id: 2, year: '2026', title: 'Sales & Marketing', issuer: 'Jobberman', sort_order: 2 },
  { id: 3, year: '2025', title: 'A.I Agent & Engineering', issuer: 'ConCreap', sort_order: 3 },
  { id: 4, year: '2025', title: 'Prompt Engineering', issuer: 'Udemy', sort_order: 4 },
  { id: 5, year: '2025', title: 'WordPress Web Design', issuer: 'Udemy', sort_order: 5 }
];

const DEFAULT_EDUCATION = [
  { id: 1, year: '2024', degree: 'Post-Graduate Diploma — ICT', school: 'SQI College of ICT', sort_order: 1 },
  { id: 2, year: '2021', degree: 'B.Tech, Computer Engineering', school: 'Ladoke Akintola University of Technology (LAUTECH)', sort_order: 2 }
];

const DEFAULT_TESTIMONIALS = [
  { id: 1, client_name: 'Fintech & SaaS Founder', client_project: 'WordPress Website Development with Animations', rating: '5.0', platform: 'Upwork Verified', quote: 'Paul is a very good and skilled website developer. He converted my requirements into a responsive, visually pleasing website and communicated professionally throughout.', sort_order: 1 },
  { id: 2, client_name: 'E-Commerce Director', client_project: 'Custom WordPress Architecture & Speed Optimization', rating: '5.0', platform: 'Upwork Verified', quote: 'It was simple and effortless working with Paul. Clean code, sharp eye for design, and prompt delivery. I would definitely rehire him for any future high-impact projects.', sort_order: 2 },
  { id: 3, client_name: 'Creative Agency Principal', client_project: 'Interactive Showcase (Elementor & Custom Code)', rating: '5.0', platform: 'Upwork Verified', quote: 'I was so lucky to find Paul. The website he built was beautiful, user-friendly and exactly what I envisioned. He exceeded my expectations and I recommend him without hesitation.', sort_order: 3 },
  { id: 4, client_name: 'Tech Startup CTO', client_project: 'Full-Stack Web App & Strong PHP Integration', rating: '5.0', platform: 'Upwork Verified', quote: 'Paul absolutely crushed it with a super fast turnaround. There is no aspect of performance, bespoke scripting, or responsive layout he can\'t optimize. Outstanding talent.', sort_order: 4 },
  { id: 5, client_name: 'Healthcare & Corporate Lead', client_project: 'Enterprise Bug Fix & Landing Page Re-architecture', rating: '5.0', platform: 'Upwork Verified', quote: 'Paul was absolutely outstanding and did a great job. Timely, professional and patient even when our internal communication was slow. We highly recommend his skills.', sort_order: 5 }
];

function EntityModal({ title, onClose, children }) {
  return (
    <div
      className="modal-backdrop"
      data-lenis-prevent="true"
      onWheel={e => e.stopPropagation()}
      onTouchMove={e => e.stopPropagation()}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="modal"
        data-lenis-prevent="true"
        style={{ maxWidth: 640 }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{title}</h3>
          <button className="nav-icon-btn" onClick={onClose} aria-label="Close"><IcX /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════
// 1. SERVICES MANAGER
// ══════════════════════════════════════════════════════════════
export function ServicesManager({ toast }) {
  const [items, setItems] = useState(DEFAULT_SERVICES)
  const [loading, setLoading] = useState(false)
  const [modalItem, setModalItem] = useState(null) // null = closed, {} = add new, { ... } = edit
  const [search, setSearch] = useState('')

  const load = async () => {
    try {
      const res = await fetch('/api/services', { credentials: 'same-origin' })
      if (res.ok) {
        const ct = res.headers.get('content-type') || ''
        if (ct.includes('application/json')) {
          const data = await res.json()
          if (Array.isArray(data) && data.length > 0) setItems(data)
        }
      }
    } catch {}
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this service?')) return
    try {
      const res = await fetch(`/api/services/${id}`, { method: 'DELETE', credentials: 'same-origin' })
      if (res.ok) {
        toast.show('Service deleted', 'ok')
        load()
      } else {
        const msg = await parseError(res, 'Failed to delete service');
        toast.show(msg, 'err');
      }
    } catch (err) {
      toast.show(err.message || 'Request failed', 'err');
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setLoading(true)
    const fd = new FormData(e.target)
    const data = {
      num: fd.get('num'),
      title: fd.get('title'),
      desc: fd.get('desc'),
      tags: fd.get('tags'),
      sort_order: parseInt(fd.get('sort_order')) || 0
    }

    try {
      const isEdit = modalItem && modalItem.id
      const url = isEdit ? `/api/services/${modalItem.id}` : '/api/services'
      const method = isEdit ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(data)
      })

      if (res.ok) {
        toast.show(`Service ${isEdit ? 'updated' : 'added'} successfully!`, 'ok')
        setModalItem(null)
        load()
      } else {
        const msg = await parseError(res, 'Failed to save');
        toast.show(msg, 'err');
      }
    } catch (err) {
      toast.show(err.message || 'Request failed', 'err');
    } finally {
      setLoading(false)
    }
  }

  const filtered = items.filter(s =>
    (s.title || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.desc || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Services &amp; Offerings</h1>
          <p>Add, edit, or customize client services and technical capabilities.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setModalItem({})}>
          <IcPlus /> Add New Service
        </button>
      </div>

      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <IcZap style={{ color: 'var(--cyan)' }} /> All Services ({items.length})
          </h2>
          <div className="admin-search-box">
            <IcSearch />
            <input
              type="text"
              placeholder="Search services…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-3)' }}>No services found.</div>
          ) : (
            filtered.map(s => {
              const tagList = Array.isArray(s.tags) ? s.tags : (s.tags ? String(s.tags).split(',').map(t => t.trim()) : [])
              return (
                <div key={s.id} className="board-item" style={{ alignItems: 'flex-start', padding: '16px 18px' }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--cyan)', minWidth: 28 }}>
                    {s.num || '•'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)', marginBottom: 4 }}>
                      {s.title}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5, marginBottom: 8 }}>
                      {s.desc}
                    </div>
                    {tagList.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {tagList.map((tag, i) => (
                          <span key={i} className="chip cyan" style={{ fontSize: 11, padding: '2px 8px' }}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="board-item-actions" style={{ marginLeft: 12 }}>
                    <button className="act-btn" onClick={() => setModalItem(s)}>
                      <IcEdit style={{ width: 12, height: 12 }} /> Edit
                    </button>
                    <button className="act-btn del" onClick={() => handleDelete(s.id)}>
                      <IcTrash style={{ width: 12, height: 12 }} /> Del
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {modalItem && (
        <EntityModal
          title={modalItem.id ? 'Edit Service' : 'Add New Service'}
          onClose={() => setModalItem(null)}
        >
          <form className="modal-form" onSubmit={handleSave}>
            <div className="admin-form-grid">
              <div className="field">
                <label>Number / Index *</label>
                <input name="num" defaultValue={modalItem.num || `0${items.length + 1}`} required />
              </div>
              <div className="field">
                <label>Sort Priority (Order)</label>
                <input name="sort_order" type="number" defaultValue={modalItem.sort_order ?? (items.length + 1)} />
              </div>
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Service Title *</label>
              <input name="title" defaultValue={modalItem.title || ''} required placeholder="e.g. Custom WordPress & Plugin Architecture" />
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Detailed Description *</label>
              <textarea
                name="desc"
                defaultValue={modalItem.desc || ''}
                required
                rows={4}
                style={{
                  width: '100%',
                  padding: 12,
                  borderRadius: 'var(--r-sm)',
                  border: '1px solid var(--border)',
                  background: 'rgba(255,255,255,.04)',
                  color: 'var(--text)',
                  fontFamily: 'var(--font)',
                  fontSize: 14,
                  lineHeight: 1.5,
                  resize: 'vertical'
                }}
                placeholder="Explain the scope, technical strengths, and value delivered..."
              />
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Key Skills / Tags (comma-separated)</label>
              <input
                name="tags"
                defaultValue={modalItem.raw_tags || (Array.isArray(modalItem.tags) ? modalItem.tags.join(', ') : (modalItem.tags || ''))}
                placeholder="React.js, Node.js, Clean Code, Responsive UI"
              />
            </div>

            <div className="modal-footer" style={{ marginTop: 20 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalItem(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                {loading ? 'Saving…' : <><IcCheck style={{ width: 14, height: 14 }} /> Save Service</>}
              </button>
            </div>
          </form>
        </EntityModal>
      )}
    </>
  )
}

// ══════════════════════════════════════════════════════════════
// 2. EXPERIENCES MANAGER
// ══════════════════════════════════════════════════════════════
export function ExperiencesManager({ toast }) {
  const [items, setItems] = useState(DEFAULT_EXPERIENCES)
  const [loading, setLoading] = useState(false)
  const [modalItem, setModalItem] = useState(null)
  const [search, setSearch] = useState('')

  const load = async () => {
    try {
      const res = await fetch('/api/experiences', { credentials: 'same-origin' })
      if (res.ok) {
        const ct = res.headers.get('content-type') || ''
        if (ct.includes('application/json')) {
          const data = await res.json()
          if (Array.isArray(data) && data.length > 0) setItems(data)
        }
      }
    } catch {}
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this career experience?')) return
    try {
      const res = await fetch(`/api/experiences/${id}`, { method: 'DELETE', credentials: 'same-origin' })
      if (res.ok) {
        toast.show('Experience deleted', 'ok')
        load()
      } else {
        const msg = await parseError(res, 'Failed to delete experience');
        toast.show(msg, 'err');
      }
    } catch (err) {
      toast.show(err.message || 'Request failed', 'err');
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setLoading(true)
    const fd = new FormData(e.target)
    const data = {
      period: fd.get('period'),
      company: fd.get('company'),
      role: fd.get('role'),
      location: fd.get('location'),
      desc: fd.get('desc'),
      sort_order: parseInt(fd.get('sort_order')) || 0
    }

    try {
      const isEdit = modalItem && modalItem.id
      const url = isEdit ? `/api/experiences/${modalItem.id}` : '/api/experiences'
      const method = isEdit ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(data)
      })

      if (res.ok) {
        toast.show(`Experience ${isEdit ? 'updated' : 'added'} successfully!`, 'ok')
        setModalItem(null)
        load()
      } else {
        const msg = await parseError(res, 'Failed to save');
        toast.show(msg, 'err');
      }
    } catch (err) {
      toast.show(err.message || 'Request failed', 'err');
    } finally {
      setLoading(false)
    }
  }

  const filtered = items.filter(exp =>
    (exp.company || '').toLowerCase().includes(search.toLowerCase()) ||
    (exp.role || '').toLowerCase().includes(search.toLowerCase()) ||
    (exp.desc || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Career Experience</h1>
          <p>Add, edit, or delete professional positions and timeline milestones.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setModalItem({})}>
          <IcPlus /> Add Experience
        </button>
      </div>

      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <IcBriefcase style={{ color: 'var(--cyan)' }} /> Positions &amp; Timeline ({items.length})
          </h2>
          <div className="admin-search-box">
            <IcSearch />
            <input
              type="text"
              placeholder="Search experiences…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-3)' }}>No experiences found.</div>
          ) : (
            filtered.map(exp => (
              <div key={exp.id} className="board-item" style={{ alignItems: 'flex-start', padding: '16px 18px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span style={{ fontWeight: 800, fontSize: 16, color: 'var(--text)' }}>{exp.company}</span>
                    <span style={{ color: 'var(--cyan)', fontWeight: 600, fontSize: 13 }}>{exp.role}</span>
                    <span className="chip" style={{ fontSize: 11, padding: '2px 8px' }}>{exp.period}</span>
                    {exp.location && <span style={{ color: 'var(--text-3)', fontSize: 12 }}>• {exp.location}</span>}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5 }}>
                    {exp.desc}
                  </div>
                </div>
                <div className="board-item-actions" style={{ marginLeft: 12 }}>
                  <button className="act-btn" onClick={() => setModalItem(exp)}>
                    <IcEdit style={{ width: 12, height: 12 }} /> Edit
                  </button>
                  <button className="act-btn del" onClick={() => handleDelete(exp.id)}>
                    <IcTrash style={{ width: 12, height: 12 }} /> Del
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {modalItem && (
        <EntityModal
          title={modalItem.id ? 'Edit Experience' : 'Add New Experience'}
          onClose={() => setModalItem(null)}
        >
          <form className="modal-form" onSubmit={handleSave}>
            <div className="admin-form-grid">
              <div className="field">
                <label>Company / Organization *</label>
                <input name="company" defaultValue={modalItem.company || ''} required placeholder="e.g. Ditrop" />
              </div>
              <div className="field">
                <label>Role / Job Title *</label>
                <input name="role" defaultValue={modalItem.role || ''} required placeholder="e.g. Senior Web Developer" />
              </div>
            </div>

            <div className="admin-form-grid" style={{ marginTop: 12 }}>
              <div className="field">
                <label>Time Period *</label>
                <input name="period" defaultValue={modalItem.period || ''} required placeholder="e.g. Aug 2026 — Present" />
              </div>
              <div className="field">
                <label>Location</label>
                <input name="location" defaultValue={modalItem.location || ''} placeholder="e.g. United Kingdom (Remote)" />
              </div>
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Detailed Responsibilities &amp; Impact *</label>
              <textarea
                name="desc"
                defaultValue={modalItem.desc || ''}
                required
                rows={4}
                style={{
                  width: '100%',
                  padding: 12,
                  borderRadius: 'var(--r-sm)',
                  border: '1px solid var(--border)',
                  background: 'rgba(255,255,255,.04)',
                  color: 'var(--text)',
                  fontFamily: 'var(--font)',
                  fontSize: 14,
                  lineHeight: 1.5,
                  resize: 'vertical'
                }}
                placeholder="Describe key platforms developed, performance improvements, and business results..."
              />
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Sort Priority (Order)</label>
              <input name="sort_order" type="number" defaultValue={modalItem.sort_order ?? (items.length + 1)} />
            </div>

            <div className="modal-footer" style={{ marginTop: 20 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalItem(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                {loading ? 'Saving…' : <><IcCheck style={{ width: 14, height: 14 }} /> Save Experience</>}
              </button>
            </div>
          </form>
        </EntityModal>
      )}
    </>
  )
}

// ══════════════════════════════════════════════════════════════
// 3. CREDENTIALS MANAGER (CERTIFICATIONS & EDUCATION)
// ══════════════════════════════════════════════════════════════
export function CredentialsManager({ toast }) {
  const [certs, setCerts] = useState([])
  const [education, setEducation] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalCert, setModalCert] = useState(null)
  const [modalEdu, setModalEdu] = useState(null)

  const load = async () => {
    try {
      const [r1, r2] = await Promise.all([
        fetch('/api/certifications', { credentials: 'same-origin' }),
        fetch('/api/education', { credentials: 'same-origin' })
      ])
      if (r1.ok) setCerts(await r1.json())
      if (r2.ok) setEducation(await r2.json())
    } catch {}
  }

  useEffect(() => { load() }, [])

  // Certification CRUD
  const handleDeleteCert = async (id) => {
    if (!confirm('Delete this certification?')) return
    try {
      const res = await fetch(`/api/certifications/${id}`, { method: 'DELETE', credentials: 'same-origin' })
      if (res.ok) { toast.show('Certification deleted', 'ok'); load() }
      else { const msg = await parseError(res, 'Delete failed'); toast.show(msg, 'err'); }
    } catch (err) { toast.show(err.message || 'Request failed', 'err'); }
  }

  const handleSaveCert = async (e) => {
    e.preventDefault()
    setLoading(true)
    const fd = new FormData(e.target)
    try {
      const isEdit = modalCert && modalCert.id
      const url = isEdit ? `/api/certifications/${modalCert.id}` : '/api/certifications'
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        credentials: 'same-origin',
        body: fd
      })
      if (res.ok) {
        toast.show(`Certification ${isEdit ? 'updated' : 'added'}!`, 'ok')
        setModalCert(null)
        load()
      } else {
        const msg = await parseError(res, 'Failed to save');
        toast.show(msg, 'err');
      }
    } catch (err) { toast.show(err.message || 'Request failed', 'err'); }
    finally { setLoading(false) }
  }

  // Education CRUD
  const handleDeleteEdu = async (id) => {
    if (!confirm('Delete this education entry?')) return
    try {
      const res = await fetch(`/api/education/${id}`, { method: 'DELETE', credentials: 'same-origin' })
      if (res.ok) { toast.show('Education entry deleted', 'ok'); load() }
      else { const msg = await parseError(res, 'Delete failed'); toast.show(msg, 'err'); }
    } catch (err) { toast.show(err.message || 'Request failed', 'err'); }
  }

  const handleSaveEdu = async (e) => {
    e.preventDefault()
    setLoading(true)
    const fd = new FormData(e.target)
    const data = {
      year: fd.get('year'),
      degree: fd.get('degree'),
      school: fd.get('school'),
      sort_order: parseInt(fd.get('sort_order')) || 0
    }
    try {
      const isEdit = modalEdu && modalEdu.id
      const url = isEdit ? `/api/education/${modalEdu.id}` : '/api/education'
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(data)
      })
      if (res.ok) {
        toast.show(`Education ${isEdit ? 'updated' : 'added'}!`, 'ok')
        setModalEdu(null)
        load()
      } else {
        const msg = await parseError(res, 'Failed to save');
        toast.show(msg, 'err');
      }
    } catch (err) { toast.show(err.message || 'Request failed', 'err'); }
    finally { setLoading(false) }
  }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Credentials &amp; Education</h1>
          <p>Manage verified certifications, professional licenses, and academic degrees.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setModalEdu({})}>
            <IcPlus /> Add Education
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setModalCert({})}>
            <IcPlus /> Add Certification
          </button>
        </div>
      </div>

      {/* Certifications Block */}
      <div className="admin-card" style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <IcAward style={{ color: 'var(--cyan)' }} /> Verified Certifications ({certs.length})
          </h2>
          <button className="btn btn-primary btn-xs" onClick={() => setModalCert({})}>
            <IcPlus /> Add Cert
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {certs.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-3)' }}>No certifications listed.</div>
          ) : (
            certs.map(c => (
              <div key={c.id} className="board-item" style={{ padding: '12px 16px', gap: 12 }}>
                {c.image_path ? (
                  <img
                    src={`/${c.image_path}`}
                    alt={c.title}
                    style={{ width: 52, height: 38, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)', flexShrink: 0 }}
                  />
                ) : null}
                <span className="chip cyan" style={{ fontWeight: 700, fontSize: 12 }}>{c.year}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{c.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <span>Issued by: {c.issuer}</span>
                    {c.verify_url && (
                      <a href={c.verify_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cyan)', textDecoration: 'none', fontWeight: 600 }}>
                        Verify Link ↗
                      </a>
                    )}
                  </div>
                </div>
                <div className="board-item-actions">
                  <button className="act-btn" onClick={() => setModalCert(c)}>
                    <IcEdit style={{ width: 12, height: 12 }} /> Edit
                  </button>
                  <button className="act-btn del" onClick={() => handleDeleteCert(c.id)}>
                    <IcTrash style={{ width: 12, height: 12 }} /> Del
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Education Block */}
      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <IcBriefcase style={{ color: 'var(--violet)' }} /> Academic Education ({education.length})
          </h2>
          <button className="btn btn-ghost btn-xs" onClick={() => setModalEdu({})}>
            <IcPlus /> Add Education
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {education.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-3)' }}>No education records listed.</div>
          ) : (
            education.map(e => (
              <div key={e.id} className="board-item" style={{ padding: '12px 16px' }}>
                <span className="chip" style={{ fontWeight: 700, fontSize: 12 }}>{e.year}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{e.degree}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{e.school}</div>
                </div>
                <div className="board-item-actions">
                  <button className="act-btn" onClick={() => setModalEdu(e)}>
                    <IcEdit style={{ width: 12, height: 12 }} /> Edit
                  </button>
                  <button className="act-btn del" onClick={() => handleDeleteEdu(e.id)}>
                    <IcTrash style={{ width: 12, height: 12 }} /> Del
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal for Certification */}
      {modalCert && (
        <EntityModal
          title={modalCert.id ? 'Edit Certification' : 'Add New Certification'}
          onClose={() => setModalCert(null)}
        >
          <form className="modal-form" onSubmit={handleSaveCert} encType="multipart/form-data">
            <input type="hidden" name="existing_image_path" value={modalCert.image_path || ''} />
            <div className="admin-form-grid">
              <div className="field">
                <label>Year *</label>
                <input name="year" defaultValue={modalCert.year || new Date().getFullYear().toString()} required placeholder="e.g. 2026" />
              </div>
              <div className="field">
                <label>Sort Priority</label>
                <input name="sort_order" type="number" defaultValue={modalCert.sort_order ?? (certs.length + 1)} />
              </div>
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Certification Title *</label>
              <input name="title" defaultValue={modalCert.title || ''} required placeholder="e.g. Microsoft Azure Essentials" />
            </div>

            <div className="admin-form-grid" style={{ marginTop: 12 }}>
              <div className="field">
                <label>Issuing Organization / Platform *</label>
                <input name="issuer" defaultValue={modalCert.issuer || ''} required placeholder="e.g. Microsoft & LinkedIn" />
              </div>
              <div className="field">
                <label>Credential ID (optional)</label>
                <input name="credential_id" defaultValue={modalCert.credential_id || ''} placeholder="e.g. UC-12345678" />
              </div>
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Verification URL (optional)</label>
              <input name="verify_url" type="url" defaultValue={modalCert.verify_url || ''} placeholder="https://www.credly.com/badges/..." />
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Certificate Image (optional — used as card background &amp; popup preview)</label>
              <input name="image" type="file" accept="image/*" />
              {modalCert.image_path && (
                <div style={{ marginTop: 8 }}>
                  <img
                    src={`/${modalCert.image_path}`}
                    alt={modalCert.title || 'Certificate'}
                    style={{ height: 64, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border)' }}
                  />
                </div>
              )}
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Summary / Notes (optional)</label>
              <textarea
                name="description"
                rows={3}
                defaultValue={modalCert.description || ''}
                placeholder="Key skills, topics covered, or credential details..."
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--r-sm)',
                  border: '1px solid var(--border)',
                  background: 'rgba(255,255,255,.04)',
                  color: 'var(--text)',
                  fontSize: 13.5,
                  fontFamily: 'var(--font)',
                  width: '100%',
                  resize: 'vertical',
                }}
              />
            </div>

            <div className="modal-footer" style={{ marginTop: 20 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalCert(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                {loading ? 'Saving…' : <><IcCheck style={{ width: 14, height: 14 }} /> Save Certification</>}
              </button>
            </div>
          </form>
        </EntityModal>
      )}

      {/* Modal for Education */}
      {modalEdu && (
        <EntityModal
          title={modalEdu.id ? 'Edit Education' : 'Add New Education'}
          onClose={() => setModalEdu(null)}
        >
          <form className="modal-form" onSubmit={handleSaveEdu}>
            <div className="admin-form-grid">
              <div className="field">
                <label>Year / Graduation *</label>
                <input name="year" defaultValue={modalEdu.year || ''} required placeholder="e.g. 2024" />
              </div>
              <div className="field">
                <label>Sort Priority</label>
                <input name="sort_order" type="number" defaultValue={modalEdu.sort_order ?? (education.length + 1)} />
              </div>
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Degree / Qualification *</label>
              <input name="degree" defaultValue={modalEdu.degree || ''} required placeholder="e.g. Post-Graduate Diploma — ICT" />
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>University / Institution *</label>
              <input name="school" defaultValue={modalEdu.school || ''} required placeholder="e.g. SQI College of ICT" />
            </div>

            <div className="modal-footer" style={{ marginTop: 20 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalEdu(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                {loading ? 'Saving…' : <><IcCheck style={{ width: 14, height: 14 }} /> Save Education</>}
              </button>
            </div>
          </form>
        </EntityModal>
      )}
    </>
  )
}

// ══════════════════════════════════════════════════════════════
// 4. TESTIMONIALS MANAGER
// ══════════════════════════════════════════════════════════════
export function TestimonialsManager({ toast }) {
  const [items, setItems] = useState(DEFAULT_TESTIMONIALS)
  const [loading, setLoading] = useState(false)
  const [modalItem, setModalItem] = useState(null)
  const [search, setSearch] = useState('')

  const load = async () => {
    try {
      const res = await fetch('/api/testimonials', { credentials: 'same-origin' })
      if (res.ok) {
        const ct = res.headers.get('content-type') || ''
        if (ct.includes('application/json')) {
          const data = await res.json()
          if (Array.isArray(data) && data.length > 0) setItems(data)
        }
      }
    } catch {}
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this testimonial?')) return
    try {
      const res = await fetch(`/api/testimonials/${id}`, { method: 'DELETE', credentials: 'same-origin' })
      if (res.ok) {
        toast.show('Testimonial deleted', 'ok')
        load()
      } else {
        const msg = await parseError(res, 'Failed to delete testimonial');
        toast.show(msg, 'err');
      }
    } catch (err) {
      toast.show(err.message || 'Request failed', 'err');
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setLoading(true)
    const fd = new FormData(e.target)
    const data = {
      client_name: fd.get('client_name'),
      client_project: fd.get('client_project'),
      platform: fd.get('platform'),
      quote: fd.get('quote'),
      rating: fd.get('rating') || '5.0',
      sort_order: parseInt(fd.get('sort_order')) || 0
    }

    try {
      const isEdit = modalItem && modalItem.id
      const url = isEdit ? `/api/testimonials/${modalItem.id}` : '/api/testimonials'
      const method = isEdit ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(data)
      })

      if (res.ok) {
        toast.show(`Testimonial ${isEdit ? 'updated' : 'added'} successfully!`, 'ok')
        setModalItem(null)
        load()
      } else {
        const msg = await parseError(res, 'Failed to save');
        toast.show(msg, 'err');
      }
    } catch (err) {
      toast.show(err.message || 'Request failed', 'err');
    } finally {
      setLoading(false)
    }
  }

  const filtered = items.filter(t =>
    (t.client_name || t.client || '').toLowerCase().includes(search.toLowerCase()) ||
    (t.client_project || t.project || '').toLowerCase().includes(search.toLowerCase()) ||
    (t.quote || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Client Testimonials</h1>
          <p>Manage verified reviews, client feedback quotes, and project recommendations.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setModalItem({})}>
          <IcPlus /> Add Testimonial
        </button>
      </div>

      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <IcStar style={{ color: '#fbbf24' }} /> Recommendations &amp; Reviews ({items.length})
          </h2>
          <div className="admin-search-box">
            <IcSearch />
            <input
              type="text"
              placeholder="Search testimonials…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-3)' }}>No testimonials found.</div>
          ) : (
            filtered.map(t => (
              <div key={t.id} className="board-item" style={{ alignItems: 'flex-start', padding: '16px 18px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>
                      {t.client_name || t.client}
                    </span>
                    <span className="chip cyan" style={{ fontSize: 11, padding: '2px 8px' }}>
                      ★ {t.rating || '5.0'}
                    </span>
                    <span className="chip" style={{ fontSize: 11, padding: '2px 8px' }}>
                      {t.platform || 'Upwork Verified'}
                    </span>
                    {(t.client_project || t.project) && (
                      <span style={{ color: 'var(--text-3)', fontSize: 12 }}>
                        • {t.client_project || t.project}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5, fontStyle: 'italic' }}>
                    "{t.quote}"
                  </div>
                </div>
                <div className="board-item-actions" style={{ marginLeft: 12 }}>
                  <button className="act-btn" onClick={() => setModalItem(t)}>
                    <IcEdit style={{ width: 12, height: 12 }} /> Edit
                  </button>
                  <button className="act-btn del" onClick={() => handleDelete(t.id)}>
                    <IcTrash style={{ width: 12, height: 12 }} /> Del
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {modalItem && (
        <EntityModal
          title={modalItem.id ? 'Edit Testimonial' : 'Add New Testimonial'}
          onClose={() => setModalItem(null)}
        >
          <form className="modal-form" onSubmit={handleSave}>
            <div className="admin-form-grid">
              <div className="field">
                <label>Client Name / Title *</label>
                <input name="client_name" defaultValue={modalItem.client_name || modalItem.client || ''} required placeholder="e.g. Fintech Founder" />
              </div>
              <div className="field">
                <label>Platform / Channel</label>
                <input name="platform" defaultValue={modalItem.platform || 'Upwork Verified'} placeholder="e.g. Upwork Verified, LinkedIn, Direct" />
              </div>
            </div>

            <div className="admin-form-grid" style={{ marginTop: 12 }}>
              <div className="field">
                <label>Project Reference</label>
                <input name="client_project" defaultValue={modalItem.client_project || modalItem.project || ''} placeholder="e.g. WordPress & Speed Optimization" />
              </div>
              <div className="field">
                <label>Rating (e.g. 5.0)</label>
                <input name="rating" defaultValue={modalItem.rating || '5.0'} placeholder="5.0" />
              </div>
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Quote Content *</label>
              <textarea
                name="quote"
                defaultValue={modalItem.quote || ''}
                required
                rows={4}
                style={{
                  width: '100%',
                  padding: 12,
                  borderRadius: 'var(--r-sm)',
                  border: '1px solid var(--border)',
                  background: 'rgba(255,255,255,.04)',
                  color: 'var(--text)',
                  fontFamily: 'var(--font)',
                  fontSize: 14,
                  lineHeight: 1.5,
                  resize: 'vertical'
                }}
                placeholder="Paste the client's direct review or recommendation quote..."
              />
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Sort Priority (Order)</label>
              <input name="sort_order" type="number" defaultValue={modalItem.sort_order ?? (items.length + 1)} />
            </div>

            <div className="modal-footer" style={{ marginTop: 20 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalItem(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                {loading ? 'Saving…' : <><IcCheck style={{ width: 14, height: 14 }} /> Save Testimonial</>}
              </button>
            </div>
          </form>
        </EntityModal>
      )}
    </>
  )
}
