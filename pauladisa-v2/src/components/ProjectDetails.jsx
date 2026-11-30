import { useState, useEffect } from 'react'
import {
  IcX, IcArrow, IcTarget, IcCheckCircle, IcTrendingUp,
  IcGlobe, IcCode, IcSmartphone, IcCopy, IcCheck, IcShare,
  IcLinkedIn, IcWhatsApp, IcTwitter
} from '../icons'
import { resolveUrl } from '../utils/paths'

export default function ProjectDetails({ project, onClose }) {
  const [activeTab, setActiveTab] = useState('overview')
  const [copiedLink, setCopiedLink] = useState(false)

  // Prevent body scroll and sync URL
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    if (project?.id) {
      const targetUrl = `/project/${project.id}`
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({ projectId: project.id }, '', targetUrl)
      }
    }

    const handlePopState = () => {
      onClose()
    }
    window.addEventListener('popstate', handlePopState)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('popstate', handlePopState)
    }
  }, [project, onClose])

  if (!project) return null

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'challenge', label: 'Challenge' },
    { id: 'solution', label: 'Solution' },
    { id: 'outcome', label: 'Outcome' },
    { id: 'tech', label: 'Tech Stack' }
  ]

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
  }

  const shareUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/project/${project.id}`
    : `https://pauladisa.com/project/${project.id}`

  const shareText = `Check out the case study for "${project.title}" by Paul Adisa:`

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2200)
    } catch {
      // Fallback
      prompt('Copy this link:', shareUrl)
    }
  }

  const shareLinkedIn = () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, '_blank', 'width=600,height=550')
  }

  const shareWhatsApp = () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`, '_blank')
  }

  const shareTwitter = () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`, '_blank', 'width=600,height=400')
  }

  return (
    <div
      className="modal-backdrop-large"
      data-lenis-prevent="true"
      onWheel={e => e.stopPropagation()}
      onTouchMove={e => e.stopPropagation()}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="modal-large"
        data-lenis-prevent="true"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="project-detail-header">
          <div>
            <div className="project-detail-title">{project.title}</div>
            <div className="project-detail-meta">
              <span className={`work-cat ${project.category}`}>
                {project.category === 'web' && <IcGlobe />}
                {project.category === 'app' && <IcCode />}
                {project.category === 'seo' && <IcTrendingUp />}
                {project.category === 'mobile' && <IcSmartphone />}
                {project.category === 'app' ? 'WEB APP' : project.category === 'mobile' ? 'MOBILE APP' : project.category === 'web' ? 'WEBSITE' : 'SEO'}
              </span>
              {project.client_name && (
                <span className="project-client-badge">
                  Client: <strong>{project.client_name}</strong>
                </span>
              )}
            </div>
          </div>
          <button className="nav-icon-btn" onClick={onClose} aria-label="Close modal">
            <IcX />
          </button>
        </div>

        {/* Share Bar */}
        <div className="project-share-bar">
          <div className="share-bar-label">
            <IcShare /> <span>Share Case Study:</span>
          </div>
          <div className="share-bar-actions">
            <button
              className={`share-btn copy-btn ${copiedLink ? 'copied' : ''}`}
              onClick={handleCopyLink}
              title="Copy direct link to this project"
            >
              {copiedLink ? <IcCheck /> : <IcCopy />}
              <span>{copiedLink ? 'Link Copied!' : 'Copy Link'}</span>
            </button>
            <button className="share-btn linkedin-btn" onClick={shareLinkedIn} title="Share on LinkedIn">
              <IcLinkedIn />
            </button>
            <button className="share-btn whatsapp-btn" onClick={shareWhatsApp} title="Share on WhatsApp">
              <IcWhatsApp />
            </button>
            <button className="share-btn twitter-btn" onClick={shareTwitter} title="Share on X / Twitter">
              <IcTwitter />
            </button>
          </div>
        </div>

        {/* Main Image */}
        {project.image_path && (
          <div className="project-detail-hero">
            <img src={resolveUrl(project.image_path)} alt={project.title} loading="eager" />
          </div>
        )}

        {/* Timeline */}
        {(project.started_date || project.completed_date) && (
          <div className="project-detail-timeline">
            <div className="timeline-item">
              <div className="timeline-label">Started</div>
              <div className="timeline-value">{formatDate(project.started_date) || 'Not specified'}</div>
            </div>
            <div className="timeline-sep"><IcArrow /></div>
            <div className="timeline-item">
              <div className="timeline-label">Completed</div>
              <div className="timeline-value">{formatDate(project.completed_date) || 'Ongoing'}</div>
            </div>
          </div>
        )}

        {/* Tabs Navigation */}
        <div className="project-detail-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="project-detail-content">
          {activeTab === 'overview' && (
            <div className="tab-panel">
              <div className="detail-section">
                <h3>Project Overview</h3>
                {project.description ? (
                  <div className="detail-text" dangerouslySetInnerHTML={{ __html: project.description }} />
                ) : (
                  <p className="detail-empty">No description provided.</p>
                )}
              </div>

              {project.before_image_path && (
                <div className="detail-section">
                  <h3>Before Transformation</h3>
                  <img src={resolveUrl(project.before_image_path)} alt="Before" className="before-after-img" />
                </div>
              )}
            </div>
          )}

          {activeTab === 'challenge' && (
            <div className="tab-panel">
              <div className="detail-section">
                <h3><IcTarget /> Challenge Faced</h3>
                {project.challenge ? (
                  <div className="detail-text" dangerouslySetInnerHTML={{ __html: project.challenge }} />
                ) : (
                  <p className="detail-empty">No challenge details provided.</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'solution' && (
            <div className="tab-panel">
              <div className="detail-section">
                <h3><IcCheckCircle /> Solution Implemented</h3>
                {project.solution ? (
                  <div className="detail-text" dangerouslySetInnerHTML={{ __html: project.solution }} />
                ) : (
                  <p className="detail-empty">No solution details provided.</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'outcome' && (
            <div className="tab-panel">
              <div className="detail-section">
                <h3><IcTrendingUp /> Final Outcome</h3>
                {project.outcome ? (
                  <div className="detail-text" dangerouslySetInnerHTML={{ __html: project.outcome }} />
                ) : (
                  <p className="detail-empty">No outcome details provided.</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'tech' && (
            <div className="tab-panel">
              <div className="detail-section">
                <h3>Technology Stack</h3>
                {project.tech_stack ? (
                  <div className="tech-stack-display">
                    {project.tech_stack.split(',').map((tech, idx) => (
                      <TechBadge key={idx} tech={tech.trim()} />
                    ))}
                  </div>
                ) : (
                  <p className="detail-empty">No tech stack specified.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* CTA Footer */}
        <div className="project-detail-footer">
          {project.live_url && (
            <a href={project.live_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              {project.category === 'mobile' ? 'Download Mobile App' : project.category === 'app' ? 'Launch Web App' : 'View Live Website'} <IcArrow />
            </a>
          )}
          <a href="https://calendly.com/paulvictor433/30minutes" target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
            Discuss Similar Project
          </a>
        </div>
      </div>
    </div>
  )
}

function TechBadge({ tech }) {
  const [copied, setCopied] = useState(false)
  const handleClick = async () => {
    try {
      await navigator.clipboard.writeText(tech)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      // fallback
    }
  }
  return (
    <button className={`tech-badge ${copied ? 'copied' : ''}`} onClick={handleClick} title={`Click to copy ${tech}`}>
      {tech}
      {copied && <span className="tech-copied">Copied</span>}
    </button>
  )
}
