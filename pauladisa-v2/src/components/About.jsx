import Magnetic from './Magnetic'
import { IcArrow } from '../icons'

export default function About() {
  const scrollToContact = (e) => {
    e.preventDefault()
    document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section id="about" className="ds-about-section">
      <div className="ds-about-container">
        {/* Massive Editorial Lead Statement */}
        <div className="ds-about-lead">
          <span className="ds-section-sub">THE PHILOSOPHY</span>
          <h2 className="ds-about-headline">
            I engineer high-performance web platforms, bespoke applications, and automated CRM pipelines designed to scale effortlessly and drive measurable business growth.
          </h2>
        </div>

        {/* Two-Column Editorial Details */}
        <div className="ds-about-body-grid">
          <div className="ds-about-col">
            <p className="ds-about-paragraph">
              With over <strong>6+ years of full-stack development experience</strong>, I collaborate with founders, digital agencies, and international scale-ups across Nigeria, the United Kingdom, the United States, Pakistan, and India.
            </p>
            <p className="ds-about-paragraph">
              My engineering stack spans modern JavaScript (React.js, Node.js), Python, PHP, and custom MySQL architectures. Beyond crafting clean frontend interfaces, I build custom CRM sync pipelines, automate multi-channel notifications, architect headless CMS backends, and optimize server-level environments to achieve 95–100 Google PageSpeed scores.
            </p>
          </div>

          <div className="ds-about-col">
            <div className="ds-capabilities-box">
              <span className="ds-cap-tag">CORE COMPETENCIES</span>
              <ul className="ds-cap-list">
                <li><span>01</span> Full-Stack Web Development & Modern Web Apps (React, Node.js)</li>
                <li><span>02</span> CRM Integrations, Webhooks & Automated Workflow Pipelines</li>
                <li><span>03</span> Custom WordPress Theme & Bespoke Plugin Architecture</li>
                <li><span>04</span> Technical SEO, Schema (JSON-LD) & Core Web Vitals Tuning</li>
                <li><span>05</span> Scalable E-Commerce Platforms & Payment Gateway Integrations</li>
                <li><span>06</span> Cloud Infrastructure, cPanel, WHM, Microsoft Azure & Security</li>
              </ul>
            </div>

            <div className="ds-about-action-row">
              <Magnetic strength={0.4}>
                <a href="#contact" className="ds-circular-btn" onClick={scrollToContact}>
                  <span>Get in touch</span>
                  <IcArrow />
                </a>
              </Magnetic>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
