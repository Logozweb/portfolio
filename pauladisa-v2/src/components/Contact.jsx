import { useState, useEffect } from 'react'
import { IcArrow, IcMail, IcPhone, IcLocation, IcCopy, IcCheck, IcCalendar, IcSend } from '../icons'
import Magnetic from './Magnetic'

export default function Contact() {
  const [lagosTime, setLagosTime] = useState('')
  const [copiedEmail, setCopiedEmail] = useState(false)
  const [status, setStatus] = useState({ msg: '', type: '' })
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)

  // Live Lagos time
  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      setLagosTime(now.toLocaleTimeString('en-US', {
        timeZone: 'Africa/Lagos',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }))
    }
    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText('hello@pauladisa.com')
      setCopiedEmail(true)
      setTimeout(() => setCopiedEmail(false), 2000)
    } catch {}
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setStatus({ msg: '', type: '' })
    try {
      const res = await fetch('https://formspree.io/f/mqaljdgj', {
        method: 'POST',
        body: new FormData(e.target),
        headers: { Accept: 'application/json' },
      })
      if (res.ok) {
        setStatus({ msg: 'Message received! I will get back to you shortly.', type: 'ok' })
        e.target.reset()
      } else {
        const j = await res.json()
        setStatus({ msg: j.errors?.map(x => x.message).join(', ') || 'Submission failed.', type: 'err' })
      }
    } catch {
      setStatus({ msg: 'Could not send message. Please email me directly.', type: 'err' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <footer id="contact" className="ds-contact-footer">
      <div className="ds-contact-container">
        {/* Main CTA Block */}
        <div className="ds-contact-main">
          <div className="ds-contact-title-group">
            <span className="ds-section-sub">INITIATE COLLABORATION</span>
            <h2 className="ds-contact-headline">
              <span className="ds-line">Let's work</span>
              <span className="ds-line ds-gradient-text">together.</span>
            </h2>
          </div>

          <div className="ds-contact-button-wrap">
            <Magnetic strength={0.45}>
              <button
                className="ds-contact-circle-btn"
                onClick={() => setShowForm(prev => !prev)}
                title="Send a message or book consultation"
              >
                <span>{showForm ? 'Close Form' : 'Get in touch'}</span>
                <span className="ds-circle-arrow"><IcArrow size={20} /></span>
              </button>
            </Magnetic>
          </div>
        </div>

        {/* Expandable Form Box */}
        {showForm && (
          <div className="ds-contact-form-card">
            <h3 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Send a Direct Message</h3>
            <p style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 20 }}>
              Fill in your details below and I'll respond within 24 hours.
            </p>
            {status.msg && (
              <div className={`ds-form-status ${status.type}`}>{status.msg}</div>
            )}
            <form onSubmit={handleSubmit} className="ds-form">
              <div className="ds-form-grid">
                <div className="ds-form-field">
                  <label htmlFor="contact-name">Your Name *</label>
                  <input id="contact-name" name="name" autoComplete="name" required placeholder="John Doe" />
                </div>
                <div className="ds-form-field">
                  <label htmlFor="contact-email">Your Email *</label>
                  <input id="contact-email" name="email" type="email" autoComplete="email" required placeholder="john@example.com" />
                </div>
              </div>
              <div className="ds-form-field" style={{ marginTop: 14 }}>
                <label htmlFor="contact-message">Message / Project Scope *</label>
                <textarea id="contact-message" name="message" required rows="4" placeholder="Tell me about what you're building, timeline, and goals…" />
              </div>
              <button type="submit" className="ds-form-submit-btn" disabled={loading}>
                {loading ? 'Sending…' : (
                  <>
                    <span>Send Message</span>
                    <IcSend size={16} />
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Dennis Snellenberg Signature Contact Pills */}
        <div className="ds-contact-pills-row">
          <Magnetic strength={0.3}>
            <button
              className={`ds-pill-btn ds-pill-email ${copiedEmail ? 'copied' : ''}`}
              onClick={handleCopyEmail}
            >
              <span className="ds-pill-icon">{copiedEmail ? <IcCheck size={18} /> : <IcMail size={18} />}</span>
              <span>{copiedEmail ? 'Copied to Clipboard!' : 'hello@pauladisa.com'}</span>
            </button>
          </Magnetic>

          <Magnetic strength={0.3}>
            <a href="tel:07036953951" className="ds-pill-btn ds-pill-phone">
              <span className="ds-pill-icon"><IcPhone size={18} /></span>
              <span>+234 703 695 3951</span>
            </a>
          </Magnetic>

          <Magnetic strength={0.3}>
            <a
              href="https://calendly.com/paulvictor433/30minutes"
              target="_blank"
              rel="noopener noreferrer"
              className="ds-pill-btn highlight ds-pill-calendly"
            >
              <span className="ds-pill-icon"><IcCalendar size={18} /></span>
              <span>Book Free 30-min Call</span>
            </a>
          </Magnetic>
        </div>

        {/* Dennis Snellenberg Editorial Bottom Bar */}
        <div className="ds-contact-bottom-bar">
          <div className="ds-bottom-col">
            <span className="ds-bottom-label">VERSION</span>
            <span className="ds-bottom-val">2026 © Edition</span>
          </div>

          <div className="ds-bottom-col">
            <span className="ds-bottom-label">LOCAL TIME</span>
            <span className="ds-bottom-val">Lagos, NG ({lagosTime || 'GMT+1'})</span>
          </div>

          <div className="ds-bottom-col">
            <span className="ds-bottom-label">SOCIALS</span>
            <div className="ds-bottom-links">
              <Magnetic strength={0.25}><a href="https://github.com/Logozweb" target="_blank" rel="noopener noreferrer">GitHub</a></Magnetic>
              <Magnetic strength={0.25}><a href="https://www.linkedin.com/in/paul-adisa-575318242/" target="_blank" rel="noopener noreferrer">LinkedIn</a></Magnetic>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
