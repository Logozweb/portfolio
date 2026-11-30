import { useState, useEffect } from 'react'
import { useReveal } from '../hooks'
import Magnetic from './Magnetic'
import { IcChevL, IcChevR, IcStar } from '../icons'

const DEFAULT_TESTIMONIALS = [
  {
    quote: "Paul is a very good and skilled website developer. He converted my requirements into a responsive, visually pleasing website and communicated professionally throughout.",
    client: "Fintech & SaaS Founder",
    project: "WordPress Website Development with Animations",
    rating: "5.0",
    platform: "Upwork Verified"
  },
  {
    quote: "It was simple and effortless working with Paul. Clean code, sharp eye for design, and prompt delivery. I would definitely rehire him for any future high-impact projects.",
    client: "E-Commerce Director",
    project: "Custom WordPress Architecture & Speed Optimization",
    rating: "5.0",
    platform: "Upwork Verified"
  },
  {
    quote: "I was so lucky to find Paul. The website he built was beautiful, user-friendly and exactly what I envisioned. He exceeded my expectations and I recommend him without hesitation.",
    client: "Creative Agency Principal",
    project: "Interactive Showcase (Elementor & Custom Code)",
    rating: "5.0",
    platform: "Upwork Verified"
  },
  {
    quote: "Paul absolutely crushed it with a super fast turnaround. There is no aspect of performance, bespoke scripting, or responsive layout he can't optimize. Outstanding talent.",
    client: "Tech Startup CTO",
    project: "Full-Stack Web App & Strong PHP Integration",
    rating: "5.0",
    platform: "Upwork Verified"
  },
  {
    quote: "Paul was absolutely outstanding and did a great job. Timely, professional and patient even when our internal communication was slow. We highly recommend his skills.",
    client: "Healthcare & Corporate Lead",
    project: "Enterprise Bug Fix & Landing Page Re-architecture",
    rating: "5.0",
    platform: "Upwork Verified"
  }
]

export default function Testimonials() {
  const r = useReveal()
  const [testimonials, setTestimonials] = useState(DEFAULT_TESTIMONIALS)
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    fetch('/api/testimonials')
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setTestimonials(data)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!testimonials.length) return
    const id = setInterval(() => setIdx(i => (i + 1) % testimonials.length), 9000)
    return () => clearInterval(id)
  }, [testimonials.length])

  const prev = () => setIdx(i => (i - 1 + testimonials.length) % testimonials.length)
  const next = () => setIdx(i => (i + 1) % testimonials.length)

  const current = testimonials[idx] || testimonials[0] || DEFAULT_TESTIMONIALS[0]

  return (
    <section id="testimonials" className="ds-testimonials-section sec" ref={r}>
      <div className="ds-section-header">
        <span className="ds-section-sub">05 / RECOMMENDATIONS</span>
        <h2 className="ds-section-heading">Client Stories</h2>
        <p className="ds-section-lead">
          Trusted by international founders, agencies, and scale-ups for pixel-accurate execution.
        </p>
      </div>

      {/* Trust metric badges */}
      <div className="ds-trust-badges">
        <div className="ds-badge">
          <span className="ds-badge-dot"></span>
          <span>100% Job Success Rate</span>
        </div>
        <div className="ds-badge">
          <span className="ds-badge-star"><IcStar size={13} /></span>
          <span>5.0 / 5.0 Upwork Rating</span>
        </div>
        <div className="ds-badge">
          <span>Top Rated Plus Specialist</span>
        </div>
      </div>

      <div className="ds-testimonial-container">
        <div className="ds-testimonial-card">
          <div className="ds-testimonial-top">
            <span className="ds-quote-glyph">“</span>
            <div className="ds-testimonial-index">
              <span>0{idx + 1}</span>
              <span className="ds-testimonial-total"> / 0{testimonials.length}</span>
            </div>
          </div>

          <p className="ds-testimonial-quote">
            "{current.quote}"
          </p>

          <div className="ds-testimonial-footer">
            <div className="ds-client-meta">
              <span className="ds-client-name">{current.client || current.client_name}</span>
              <span className="ds-client-project">{current.project || current.client_project}</span>
            </div>
            <div className="ds-testimonial-tag">
              <span className="ds-rating-stars">
                <IcStar size={14} /><IcStar size={14} /><IcStar size={14} /><IcStar size={14} /><IcStar size={14} />
              </span>
              <span className="ds-tag-platform">{current.platform || 'Upwork Verified'}</span>
            </div>
          </div>
        </div>

        {/* Snellenberg Magnetic Circular Controls */}
        <div className="ds-testimonials-controls">
          <div className="ds-t-dots">
            {testimonials.map((_, i) => (
              <button
                key={i}
                className={`ds-t-dot ${i === idx ? 'active' : ''}`}
                onClick={() => setIdx(i)}
                aria-label={`Go to testimonial ${i + 1}`}
              />
            ))}
          </div>

          <div className="ds-arrows-group">
            <Magnetic strength={0.4}>
              <button className="ds-circular-arrow-btn" onClick={prev} aria-label="Previous story">
                <IcChevL />
              </button>
            </Magnetic>
            <Magnetic strength={0.4}>
              <button className="ds-circular-arrow-btn" onClick={next} aria-label="Next story">
                <IcChevR />
              </button>
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  )
}
