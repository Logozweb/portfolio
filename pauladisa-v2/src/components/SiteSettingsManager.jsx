import { useState, useEffect } from 'react'
import {
  IcCheck, IcBriefcase, IcGrid, IcList, IcZap, IcBot,
  IcSettings, IcRefreshCw, IcEye, IcArrowDown, IcSun, IcMoon
} from '../icons'

const SUBTABS = [
  { id: 'recruiter',   label: 'Recruiter & Hiring',   icon: <IcBriefcase style={{ width: 15, height: 15 }} /> },
  { id: 'display',     label: 'Portfolio Display',    icon: <IcGrid style={{ width: 15, height: 15 }} /> },
  { id: 'experience',  label: 'Visitor Experience',   icon: <IcZap style={{ width: 15, height: 15 }} /> },
  { id: 'maintenance', label: 'Maintenance Mode',     icon: <IcEye style={{ width: 15, height: 15 }} /> },
  { id: 'account',     label: 'Account & Server',     icon: <IcSettings style={{ width: 15, height: 15 }} /> },
]

const AVAILABILITY_OPTIONS = [
  { val: 'open_fulltime',       label: 'Open to Full-Time Roles',          color: '#22c55e' },
  { val: 'available_freelance', label: 'Available for Freelance / Contract', color: '#22d3ee' },
  { val: 'limited',             label: 'Booked / Limited Availability',    color: '#f59e0b' },
  { val: 'hidden',              label: 'Hide Availability Banner',         color: '#94a3b8' },
]

const SECTION_LIST = [
  { key: 'about',        label: 'About Me' },
  { key: 'resume',       label: 'Resume & Experience' },
  { key: 'services',     label: 'Services' },
  { key: 'works',        label: 'Selected Projects' },
  { key: 'testimonials', label: 'Client Testimonials' },
  { key: 'contact',      label: 'Contact Section' },
]

export default function SiteSettingsManager({ toast }) {
  const [subtab, setSubtab] = useState('recruiter')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [cvUploading, setCvUploading] = useState(false)
  const [acctLoading, setAcctLoading] = useState(false)

  const [site, setSite] = useState({
    aiChatEnabled: true,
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
  })

  useEffect(() => {
    fetch('/api/settings/site', { credentials: 'same-origin' })
      .then(async (res) => {
        if (!res.ok) return null
        return res.json()
      })
      .then((data) => {
        if (data) {
          setSite((prev) => ({
            ...prev,
            ...data,
            visibleSections: { ...prev.visibleSections, ...(data.visibleSections || {}) },
          }))
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const saveSiteSettings = async (patch, successMsg = 'Settings saved successfully!') => {
    const nextState = { ...site, ...patch }
    setSite(nextState)
    setSaving(true)
    try {
      const res = await fetch('/api/settings/site', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(nextState),
      })
      const text = await res.text()
      let j = {}
      try {
        j = JSON.parse(text)
      } catch {
        if (text.includes('Cannot POST')) {
          toast.show('Server route not loaded yet. Go to Account & Server and click "Restart Application Server".', 'err')
          return
        }
      }
      if (res.ok && j.ok) {
        if (j.settings) setSite(j.settings)
        toast.show(successMsg, 'ok')
      } else {
        toast.show(j.error || `Failed to save settings (${res.status})`, 'err')
      }
    } catch {
      toast.show('Network error saving settings', 'err')
    } finally {
      setSaving(false)
    }
  }

  const handleCvUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setCvUploading(true)
    try {
      const fd = new FormData()
      fd.append('cv', file)
      const res = await fetch('/api/settings/cv-upload', {
        method: 'POST',
        body: fd,
        credentials: 'same-origin',
      })
      const j = await res.json().catch(() => ({}))
      if (res.ok && j.ok) {
        setSite((s) => ({ ...s, cvFilePath: j.cvFilePath }))
        toast.show(`CV "${j.filename}" uploaded and live!`, 'ok')
      } else {
        toast.show(j.error || 'Failed to upload CV PDF', 'err')
      }
    } catch {
      toast.show('Network error uploading CV', 'err')
    } finally {
      setCvUploading(false)
      e.target.value = ''
    }
  }

  const handleCredentialsSave = async (e) => {
    e.preventDefault()
    setAcctLoading(true)
    const fd = Object.fromEntries(new FormData(e.target))
    try {
      const res = await fetch('/api/change-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          current_password: fd.current_password,
          new_username: fd.new_username,
          new_email: fd.new_email,
          new_password: fd.new_password,
        }),
      })
      const j = await res.json()
      if (res.ok && j.ok) {
        toast.show('Credentials updated successfully!', 'ok')
        e.target.reset()
      } else {
        toast.show(j.error || 'Update failed', 'err')
      }
    } catch {
      toast.show('Network error', 'err')
    } finally {
      setAcctLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="admin-card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-3)' }}>
        Loading site settings…
      </div>
    )
  }

  const activeAvail = AVAILABILITY_OPTIONS.find((o) => o.val === site.availabilityStatus) || AVAILABILITY_OPTIONS[0]

  return (
    <div>
      {/* Clean Sub-Navigation Bar */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          flexWrap: 'wrap',
          marginBottom: 22,
          padding: 6,
          borderRadius: 12,
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid var(--border)',
        }}
      >
        {SUBTABS.map((t) => {
          const active = subtab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubtab(t.id)}
              className={`btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`}
              style={{
                border: active ? 'none' : '1px solid transparent',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.id === 'maintenance' && site.maintenanceMode && (
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#ef4444' }} />
              )}
            </button>
          )
        })}
      </div>

      {/* 1. RECRUITER & HIRING */}
      {subtab === 'recruiter' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="admin-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
              <h2 style={{ margin: 0 }}>Availability &amp; Hiring Status Banner</h2>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  padding: '4px 12px',
                  borderRadius: 999,
                  background: `${activeAvail.color}1f`,
                  color: activeAvail.color,
                  border: `1px solid ${activeAvail.color}55`,
                }}
              >
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: activeAvail.color }} />
                {activeAvail.label}
              </span>
            </div>
            <p className="sub">Displayed prominently in the Hero section so recruiters know your availability immediately.</p>

            <div className="admin-form-grid" style={{ marginTop: 16 }}>
              <div className="field">
                <label>Current Hiring Status</label>
                <select
                  value={site.availabilityStatus}
                  onChange={(e) => setSite((s) => ({ ...s, availabilityStatus: e.target.value }))}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--r-sm)',
                    border: '1px solid var(--border)',
                    background: 'rgba(255,255,255,.04)',
                    color: 'var(--text)',
                    fontSize: 14,
                    fontFamily: 'var(--font)',
                    width: '100%',
                  }}
                >
                  {AVAILABILITY_OPTIONS.map((o) => (
                    <option key={o.val} value={o.val}>{o.label}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Custom Status Note</label>
                <input
                  type="text"
                  value={site.availabilityNote}
                  onChange={(e) => setSite((s) => ({ ...s, availabilityNote: e.target.value }))}
                  placeholder="e.g. Available immediately • Remote / Relocation"
                  maxLength={160}
                />
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={saving}
                onClick={() => saveSiteSettings({}, 'Availability & hiring status saved!')}
              >
                <IcCheck style={{ width: 14, height: 14 }} /> {saving ? 'Saving…' : 'Save Hiring Status'}
              </button>
            </div>
          </div>

          <div className="admin-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
              <h2 style={{ margin: 0 }}>CV / Resume PDF Manager</h2>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={site.cvDownloadEnabled}
                  onChange={(e) => saveSiteSettings({ cvDownloadEnabled: e.target.checked }, e.target.checked ? 'Download CV button enabled!' : 'Download CV button hidden.')}
                  style={{ width: 16, height: 16, accentColor: 'var(--cyan)' }}
                />
                <span style={{ fontWeight: 600 }}>Show &ldquo;Download CV&rdquo; Buttons</span>
              </label>
            </div>
            <p className="sub">Upload a new PDF resume anytime without redeploying code. Visitors download it from the Hero and Resume sections.</p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginTop: 16 }}>
              <label
                className="btn btn-primary btn-sm"
                style={{ cursor: cvUploading ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <IcArrowDown style={{ width: 14, height: 14 }} />
                <span>{cvUploading ? 'Uploading PDF…' : 'Upload New CV (PDF)'}</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={cvUploading}
                  onChange={handleCvUpload}
                  style={{ display: 'none' }}
                />
              </label>

              <a
                href="/api/resume/download"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost btn-sm"
                style={{ textDecoration: 'none' }}
              >
                Preview Current CV PDF
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 2. PORTFOLIO DISPLAY */}
      {subtab === 'display' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="admin-card">
            <h2 style={{ margin: '0 0 6px 0' }}>Projects Layout &amp; Defaults</h2>
            <p className="sub">Control how your Selected Projects section loads for first-time visitors and recruiters.</p>

            <div style={{ display: 'grid', gap: 20, marginTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>Default Display Mode</div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Choose List View (hover preview) or Grid View (cards) on initial load.</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${site.worksDefaultView === 'list' ? 'btn-primary' : 'btn-ghost'}`}
                    disabled={saving}
                    onClick={() => saveSiteSettings({ worksDefaultView: 'list' }, 'Default view set to List View!')}
                  >
                    <IcList style={{ width: 14, height: 14 }} /> List View
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${site.worksDefaultView === 'grid' ? 'btn-primary' : 'btn-ghost'}`}
                    disabled={saving}
                    onClick={() => saveSiteSettings({ worksDefaultView: 'grid' }, 'Default view set to Grid View!')}
                  >
                    <IcGrid style={{ width: 14, height: 14 }} /> Grid View
                  </button>
                </div>
              </div>

              <div className="admin-form-grid" style={{ paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                <div className="field">
                  <label>Default Category Tab</label>
                  <select
                    value={site.worksDefaultCategory}
                    onChange={(e) => saveSiteSettings({ worksDefaultCategory: e.target.value }, 'Default category tab updated!')}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--r-sm)',
                      border: '1px solid var(--border)',
                      background: 'rgba(255,255,255,.04)',
                      color: 'var(--text)',
                      fontSize: 14,
                      fontFamily: 'var(--font)',
                      width: '100%',
                    }}
                  >
                    <option value="all">All Projects</option>
                    <option value="web">Websites</option>
                    <option value="app">Web Apps</option>
                    <option value="seo">SEO</option>
                    <option value="mobile">Mobile Apps</option>
                  </select>
                </div>

                <div className="field">
                  <label>All Projects Tab Per Page</label>
                  <select
                    value={site.worksAllPerPage}
                    onChange={(e) => saveSiteSettings({ worksAllPerPage: Number(e.target.value) }, `All Projects tab set to ${e.target.value} per page!`)}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--r-sm)',
                      border: '1px solid var(--border)',
                      background: 'rgba(255,255,255,.04)',
                      color: 'var(--text)',
                      fontSize: 14,
                      fontFamily: 'var(--font)',
                      width: '100%',
                    }}
                  >
                    <option value={6}>6 per page</option>
                    <option value={9}>9 per page (Default)</option>
                    <option value={12}>12 per page</option>
                  </select>
                </div>

                <div className="field">
                  <label>Other Category Tabs Per Page</label>
                  <select
                    value={site.worksPerPage}
                    onChange={(e) => saveSiteSettings({ worksPerPage: Number(e.target.value) }, `Category tabs set to ${e.target.value} per page!`)}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--r-sm)',
                      border: '1px solid var(--border)',
                      background: 'rgba(255,255,255,.04)',
                      color: 'var(--text)',
                      fontSize: 14,
                      fontFamily: 'var(--font)',
                      width: '100%',
                    }}
                  >
                    <option value={6}>6 per page</option>
                    <option value={8}>8 per page (Default)</option>
                    <option value={12}>12 per page</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="admin-card">
            <h2 style={{ margin: '0 0 6px 0' }}>Section Visibility</h2>
            <p className="sub">Show or hide individual sections on your public portfolio without editing code.</p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 12,
                marginTop: 16,
              }}
            >
              {SECTION_LIST.map((sec) => {
                const isOn = site.visibleSections?.[sec.key] !== false
                return (
                  <label
                    key={sec.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      background: isOn ? 'rgba(34,211,238,0.06)' : 'rgba(255,255,255,0.02)',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{sec.label}</span>
                    <input
                      type="checkbox"
                      checked={isOn}
                      onChange={(e) => {
                        const updated = { ...site.visibleSections, [sec.key]: e.target.checked }
                        saveSiteSettings(
                          { visibleSections: updated },
                          `${sec.label} section ${e.target.checked ? 'shown' : 'hidden'}.`
                        )
                      }}
                      style={{ width: 16, height: 16, accentColor: 'var(--cyan)' }}
                    />
                  </label>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. VISITOR EXPERIENCE */}
      {subtab === 'experience' && (
        <div className="admin-card">
          <h2 style={{ margin: '0 0 6px 0' }}>Visitor Experience &amp; Performance</h2>
          <p className="sub">Fine-tune theme defaults, preloader speed, smooth scrolling, and the AI portfolio assistant.</p>

          <div style={{ display: 'grid', gap: 20, marginTop: 18 }}>
            {/* Default Theme */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Default Color Theme (First-Time Visitors)</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Visitors can still switch themes manually via the navbar toggle.</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${site.defaultTheme === 'dark' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => saveSiteSettings({ defaultTheme: 'dark' }, 'Default theme set to Dark!')}
                >
                  <IcMoon style={{ width: 14, height: 14 }} /> Dark
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${site.defaultTheme === 'light' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => saveSiteSettings({ defaultTheme: 'light' }, 'Default theme set to Light!')}
                >
                  <IcSun style={{ width: 14, height: 14 }} /> Light
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${site.defaultTheme === 'system' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => saveSiteSettings({ defaultTheme: 'system' }, 'Default theme set to System!')}
                >
                  System
                </button>
              </div>
            </div>

            {/* Preloader Mode */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Preloader Animation</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Full multilingual greeting, fast fade, or instant load.</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {[
                  { id: 'on', label: 'Full' },
                  { id: 'fast', label: 'Fast' },
                  { id: 'off', label: 'Off (Instant)' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`btn btn-sm ${site.preloaderMode === m.id ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => saveSiteSettings({ preloaderMode: m.id }, `Preloader set to ${m.label}!`)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Smooth Scroll */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Smooth Inertia Scroll (Lenis)</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Disable for native browser scrolling on all devices.</div>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${site.smoothScrollEnabled ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => saveSiteSettings({ smoothScrollEnabled: !site.smoothScrollEnabled }, `Smooth scroll ${!site.smoothScrollEnabled ? 'enabled' : 'disabled'}!`)}
              >
                {site.smoothScrollEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            {/* Paul AI Assistant */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 14 }}>
                  <IcBot style={{ width: 16, height: 16, color: 'var(--cyan)' }} />
                  <span>Paul AI Assistant Chatbot</span>
                  <span style={{
                    fontSize: 11,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: site.aiChatEnabled ? 'rgba(34,211,238,0.14)' : 'rgba(239,68,68,0.14)',
                    color: site.aiChatEnabled ? 'var(--cyan)' : '#ef4444',
                  }}>
                    {site.aiChatEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Show or hide the floating AI assistant widget and control /api/chat access.</div>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${site.aiChatEnabled ? 'btn-ghost' : 'btn-primary'}`}
                style={site.aiChatEnabled ? { borderColor: '#ef4444', color: '#ef4444' } : {}}
                disabled={saving}
                onClick={() => saveSiteSettings({ aiChatEnabled: !site.aiChatEnabled }, !site.aiChatEnabled ? 'Paul AI chatbot enabled!' : 'Paul AI chatbot disabled.')}
              >
                {site.aiChatEnabled ? 'Disable Paul AI Bot' : 'Enable Paul AI Bot'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. MAINTENANCE MODE */}
      {subtab === 'maintenance' && (
        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
            <h2 style={{ margin: 0 }}>Maintenance / &ldquo;Updating Portfolio&rdquo; Mode</h2>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                padding: '4px 12px',
                borderRadius: 999,
                background: site.maintenanceMode ? 'rgba(239, 68, 68, 0.14)' : 'rgba(34, 197, 94, 0.14)',
                color: site.maintenanceMode ? '#ef4444' : '#22c55e',
                border: `1px solid ${site.maintenanceMode ? 'rgba(239,68,68,0.35)' : 'rgba(34,197,94,0.35)'}`,
              }}
            >
              {site.maintenanceMode ? '● Maintenance Mode Active' : '● Portfolio Live'}
            </span>
          </div>
          <p className="sub">
            Display a clean &ldquo;Updating Portfolio&rdquo; screen to public visitors while you make major updates. Your admin dashboard (/icu4u) remains accessible.
          </p>

          <div className="field" style={{ marginTop: 16 }}>
            <label>Public Maintenance Message</label>
            <textarea
              rows={3}
              value={site.maintenanceMessage}
              onChange={(e) => setSite((s) => ({ ...s, maintenanceMessage: e.target.value }))}
              maxLength={400}
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--r-sm)',
                border: '1px solid var(--border)',
                background: 'rgba(255,255,255,.04)',
                color: 'var(--text)',
                fontSize: 14,
                fontFamily: 'var(--font)',
                width: '100%',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
            <button
              type="button"
              className={`btn btn-sm ${site.maintenanceMode ? 'btn-primary' : 'btn-ghost'}`}
              style={!site.maintenanceMode ? { borderColor: '#ef4444', color: '#ef4444' } : {}}
              disabled={saving}
              onClick={() =>
                saveSiteSettings(
                  { maintenanceMode: !site.maintenanceMode },
                  !site.maintenanceMode ? 'Maintenance mode enabled for public visitors.' : 'Portfolio is back live!'
                )
              }
            >
              {site.maintenanceMode ? 'Turn Off Maintenance Mode (Go Live)' : 'Enable Maintenance Mode'}
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={saving}
              onClick={() => saveSiteSettings({}, 'Maintenance message saved!')}
            >
              <IcCheck style={{ width: 14, height: 14 }} /> Save Message
            </button>
          </div>
        </div>
      )}

      {/* 5. ACCOUNT & SERVER */}
      {subtab === 'account' && (
        <div className="admin-card">
          <h2>Account Settings</h2>
          <p className="sub">Change your admin username, email and password.</p>
          <form className="settings-form" onSubmit={handleCredentialsSave}>
            <div className="field">
              <label>Current Password *</label>
              <input name="current_password" type="password" autoComplete="current-password" required placeholder="Your current password" />
            </div>
            <div className="field">
              <label>New Username *</label>
              <input name="new_username" autoComplete="username" required placeholder="admin" minLength={3} />
            </div>
            <div className="field">
              <label>New Email *</label>
              <input name="new_email" type="email" autoComplete="email" required placeholder="hello@pauladisa.com" />
            </div>
            <div className="field">
              <label>New Password * (8+ chars, letters + numbers)</label>
              <input name="new_password" type="password" autoComplete="new-password" required placeholder="NewPassword123!" />
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={acctLoading} style={{ alignSelf: 'flex-start' }}>
              {acctLoading ? 'Saving…' : <><IcCheck style={{ width: 14, height: 14 }} /> Save Credentials</>}
            </button>
          </form>

          <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text)' }}>
              Server &amp; Application Maintenance
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-3)', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              Restart the Node.js backend runner to clear memory, reload configuration files, and refresh API routes immediately.
            </p>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ borderColor: 'var(--cyan)', color: 'var(--cyan)' }}
              onClick={async () => {
                if (!confirm('Restart the server application now? LiteSpeed / Passenger will reload with the latest code.')) return
                try {
                  const res = await fetch('/api/restart-server', { method: 'POST', credentials: 'same-origin' })
                  if (res.ok) {
                    toast.show('Server restart signal sent! Reconnecting in 3s...', 'ok')
                    setTimeout(() => window.location.reload(), 3000)
                  } else {
                    toast.show('Failed to signal restart', 'err')
                  }
                } catch {
                  toast.show('Restart signal sent! Reloading...', 'ok')
                  setTimeout(() => window.location.reload(), 3000)
                }
              }}
            >
              <IcRefreshCw style={{ width: 14, height: 14 }} /> Restart Application Server
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
