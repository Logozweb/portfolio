import { useState, useEffect } from 'react'

const DEFAULT_SERVICES = [
  {
    num: '01',
    title: 'Full-Stack Web Development & Modern Web Apps',
    desc: 'Bespoke, high-converting digital platforms and interactive web applications engineered with clean React.js, modern JavaScript (ES6+), HTML5, and CSS3. Built for lightning-fast speeds, seamless interactivity, and pixel-perfect responsiveness across all screen sizes.',
    tags: ['React.js', 'Node.js', 'JavaScript (ES6+)', 'Clean Code', 'Responsive UI']
  },
  {
    num: '02',
    title: 'Backend Architecture & REST API Engineering',
    desc: 'Scalable server-side architectures, REST API integrations, and robust database design using Node.js, Express, Python, and MySQL. Structured to handle high-traffic concurrency, secure authentication, and real-time data synchronization.',
    tags: ['Node.js', 'Python', 'REST APIs', 'MySQL', 'Database Design']
  },
  {
    num: '03',
    title: 'CRM Systems & Automated Workflow Pipelines',
    desc: 'End-to-end CRM integrations (HubSpot, GoHighLevel), automated webhook pipelines, and notification bots. Connecting frontend customer touchpoints directly into automated operational workflows to supercharge conversion tracking and team productivity.',
    tags: ['CRM Integrations', 'Webhooks', 'Automations', 'API Pipelines']
  },
  {
    num: '04',
    title: 'Custom WordPress & Bespoke Plugin Architecture',
    desc: 'Advanced custom theme development from scratch, bespoke WordPress plugins, and high-performance builder setups (Elementor, Divi, ACF, WPLMS). Enterprise-grade content architecture tailored for maintainability, speed, and zero plugin bloat.',
    tags: ['Custom Themes', 'Plugin Development', 'ACF', 'Elementor', 'WooCommerce']
  },
  {
    num: '05',
    title: 'Technical SEO & Core Web Vitals Optimization',
    desc: 'Comprehensive technical SEO audits, structured JSON-LD schema markup, font preloading, image optimization, and server-side caching. Proven track record tuning web platforms to achieve consistent 95–100 Google PageSpeed scores and top organic visibility.',
    tags: ['Core Web Vitals', 'PageSpeed 100', 'JSON-LD Schema', 'Technical Audits']
  },
  {
    num: '06',
    title: 'E-Commerce Storefronts & Cloud Infrastructure',
    desc: 'Scalable e-commerce systems (WooCommerce, Shopify) handling thousands of live products, optimized checkout funnels, and payment gateway integrations. Backed by secure cPanel/WHM server tuning and Microsoft Azure cloud essentials.',
    tags: ['WooCommerce', 'Payment Gateways', 'cPanel / WHM', 'Azure', 'Security']
  }
]

export default function Services() {
  const [services, setServices] = useState(DEFAULT_SERVICES)
  const [expanded, setExpanded] = useState(0)

  useEffect(() => {
    fetch('/api/services')
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setServices(data)
        }
      })
      .catch(() => {})
  }, [])

  const toggleService = (idx) => {
    setExpanded(prev => prev === idx ? null : idx)
  }

  return (
    <section id="services" className="ds-services-section">
      <div className="ds-services-container">
        <div className="ds-services-header">
          <span className="ds-section-sub">WHAT I DELIVER</span>
          <h2 className="ds-section-title">Services & Expertise</h2>
        </div>

        <div className="ds-services-list">
          {services.map((s, idx) => {
            const isExpanded = expanded === idx
            const tagList = Array.isArray(s.tags)
              ? s.tags
              : (s.tags ? String(s.tags).split(',').map(t => t.trim()) : [])
            return (
              <div
                key={s.id || s.num || idx}
                className={`ds-service-row ${isExpanded ? 'expanded' : ''}`}
                onClick={() => toggleService(idx)}
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    toggleService(idx)
                  }
                }}
              >
                <div className="ds-service-num">{s.num || `0${idx + 1}`}</div>
                <div className="ds-service-main">
                  <div className="ds-service-title-row">
                    <h3 className="ds-service-title">{s.title}</h3>
                  </div>
                  <div className={`ds-collapsible-wrap ${isExpanded ? 'open' : ''}`}>
                    <div className="ds-collapsible-inner">
                      <p className="ds-service-desc">{s.desc}</p>
                      {tagList.length > 0 && (
                        <div className="ds-service-tags">
                          {tagList.map(t => (
                            <span key={t} className="ds-service-tag">{t}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="ds-service-indicator">
                  <span className="ds-indicator-symbol">+</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
