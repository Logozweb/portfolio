import { useState, useEffect, useMemo, useRef } from 'react'
import { IcArrow, IcGlobe, IcCode, IcSmartphone, IcTrendingUp, IcChevL, IcChevR, IcList, IcGrid } from '../icons'
import { resolveUrl } from '../utils/paths'
import ProjectDetails from './ProjectDetails'
import Magnetic from './Magnetic'

const FILTERS = [
  { label: 'All Projects', val: 'all' },
  { label: 'Websites', val: 'web' },
  { label: 'Web Apps', val: 'app' },
  { label: 'SEO', val: 'seo' },
  { label: 'Mobile Apps', val: 'mobile' },
]

const PROJECTS_PER_PAGE = 8

function getSortValue(item) {
  const parsed = Number(item?.sort_order)
  return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER
}

export default function Works({
  activeProjectId,
  onProjectClosed,
  defaultViewMode = 'list',
  defaultCategory = 'all',
  projectsPerPage = 8,
}) {
  const perPage = [6, 8, 12].includes(Number(projectsPerPage)) ? Number(projectsPerPage) : 8
  const [all, setAll] = useState(null)
  const [filter, setFilter] = useState(['all', 'web', 'app', 'seo', 'mobile'].includes(defaultCategory) ? defaultCategory : 'all')
  const [currentPage, setCurrentPage] = useState(0)
  const [selectedProject, setSelectedProject] = useState(null)
  const [activeHoverProject, setActiveHoverProject] = useState(null)
  const [isHoveringList, setIsHoveringList] = useState(false)
  const [viewMode, setViewMode] = useState(defaultViewMode === 'grid' ? 'grid' : 'list') // 'list' or 'grid'
  const userToggledViewRef = useRef(false)
  const userToggledCatRef = useRef(false)

  useEffect(() => {
    if (!userToggledViewRef.current && (defaultViewMode === 'list' || defaultViewMode === 'grid')) {
      setViewMode(defaultViewMode)
    }
  }, [defaultViewMode])

  useEffect(() => {
    if (!userToggledCatRef.current && ['all', 'web', 'app', 'seo', 'mobile'].includes(defaultCategory)) {
      setFilter(defaultCategory)
      setCurrentPage(0)
    }
  }, [defaultCategory])

  // Cursor following floating preview modal
  const cursorRef = useRef(null)
  const pos = useRef({ x: -200, y: -200 })
  const targetPos = useRef({ x: -200, y: -200 })

  useEffect(() => {
    const loadWorks = async () => {
      try {
        const res = await fetch(resolveUrl('/api/works'))
        if (!res.ok) throw new Error('api unavailable')
        const data = await res.json()
        setAll(Array.isArray(data) ? data : [])
      } catch {
        try {
          const fallbackRes = await fetch(resolveUrl('/works.json'))
          if (!fallbackRes.ok) throw new Error('fallback unavailable')
          const data = await fallbackRes.json()
          setAll(Array.isArray(data) ? data : [])
        } catch {
          setAll([])
        }
      }
    }
    loadWorks()
  }, [])

  const works = all || []

  // Check initial deep-link path or activeProjectId prop
  useEffect(() => {
    if (!works.length) return
    let targetId = activeProjectId

    if (!targetId) {
      const match = window.location.pathname.match(/^\/(?:project|work)\/(\d+)/)
      if (match && match[1]) targetId = parseInt(match[1])
    }

    if (targetId) {
      const found = works.find(w => w.id === Number(targetId))
      if (found) {
        setSelectedProject(found)
      } else {
        fetch(resolveUrl(`/api/works/${targetId}`))
          .then(res => res.ok ? res.json() : null)
          .then(data => { if (data) setSelectedProject(data) })
          .catch(() => {})
      }
    }
  }, [works, activeProjectId])

  // Mouse trail animation for Dennis Snellenberg floating preview
  useEffect(() => {
    const handleMouseMove = (e) => {
      targetPos.current = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true })

    let animId
    const loop = () => {
      pos.current.x += (targetPos.current.x - pos.current.x) * 0.18
      pos.current.y += (targetPos.current.y - pos.current.y) * 0.18

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0) translate(-50%, -50%) scale(${isHoveringList ? 1 : 0})`
      }
      animId = requestAnimationFrame(loop)
    }
    animId = requestAnimationFrame(loop)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(animId)
    }
  }, [isHoveringList])

  // Ordered works for category tabs (sorted by category sort_order)
  const orderedWorks = useMemo(() => {
    return [...works].sort((a, b) => {
      const diff = getSortValue(a) - getSortValue(b)
      if (diff !== 0) return diff
      return (a.title || '').localeCompare(b.title || '')
    })
  }, [works])

  // Ordered works for ALL tab (sorted by all_order set in Admin Dashboard, falling back to sort_order)
  const allOrderedWorks = useMemo(() => {
    return [...works].sort((a, b) => {
      const aAll = Number.isFinite(Number(a.all_order)) && Number(a.all_order) > 0 ? Number(a.all_order) : 99999
      const bAll = Number.isFinite(Number(b.all_order)) && Number(b.all_order) > 0 ? Number(b.all_order) : 99999
      if (aAll !== bAll) return aAll - bAll
      const diff = getSortValue(a) - getSortValue(b)
      if (diff !== 0) return diff
      return (a.title || '').localeCompare(b.title || '')
    })
  }, [works])

  // Dynamic composition for 'all' tab generated once per page load/reload:
  // 1. Takes the top 10 projects selected in the Admin Dashboard for the ALL tab (ranks #1 to #10)
  // 2. Intertwines / randomly shuffles those 10 projects for the first page
  // 3. Appends all remaining projects in their exact admin all_order sequence
  const dynamicAllWorks = useMemo(() => {
    if (!allOrderedWorks.length) return []

    const top10 = allOrderedWorks.slice(0, 10)
    const rest = allOrderedWorks.slice(10)

    // Intertwine / randomly shuffle the 10 selected projects for page 1
    const shuffledTop10 = [...top10]
    for (let i = shuffledTop10.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledTop10[i], shuffledTop10[j]] = [shuffledTop10[j], shuffledTop10[i]];
    }

    return [...shuffledTop10, ...rest]
  }, [allOrderedWorks])

  const filtered = useMemo(() => {
    if (filter === 'all') return dynamicAllWorks
    return orderedWorks.filter(w => w.category === filter)
  }, [filter, dynamicAllWorks, orderedWorks])

  // Reset page when category changes
  const handleFilterChange = (val) => {
    userToggledCatRef.current = true
    setFilter(val)
    setCurrentPage(0)
  }

  // Pagination calculation: 10 on the first page of 'all' tab; perPage for subsequent pages & category tabs
  const totalPages = useMemo(() => {
    if (filter === 'all') {
      if (filtered.length <= 10) return 1
      return 1 + Math.ceil((filtered.length - 10) / perPage)
    }
    return Math.max(1, Math.ceil(filtered.length / perPage))
  }, [filter, filtered.length, perPage])

  const paginatedProjects = useMemo(() => {
    if (filter === 'all') {
      if (currentPage === 0) {
        return filtered.slice(0, 10)
      }
      const start = 10 + (currentPage - 1) * perPage
      return filtered.slice(start, start + perPage)
    }
    const start = currentPage * perPage
    return filtered.slice(start, start + perPage)
  }, [filter, filtered, currentPage, perPage])

  const showingStart = filter === 'all'
    ? (currentPage === 0 ? (filtered.length > 0 ? 1 : 0) : 10 + (currentPage - 1) * perPage + 1)
    : (filtered.length > 0 ? currentPage * perPage + 1 : 0)

  const showingEnd = filter === 'all'
    ? (currentPage === 0 ? Math.min(10, filtered.length) : Math.min(10 + currentPage * perPage, filtered.length))
    : Math.min((currentPage + 1) * perPage, filtered.length)

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage)
    document.querySelector('#works')?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleCloseProject = () => {
    setSelectedProject(null)
    if (onProjectClosed) onProjectClosed()
    if (window.location.pathname.startsWith('/project/') || window.location.pathname.startsWith('/work/')) {
      window.history.pushState(null, '', '/')
    }
  }

  return (
    <section id="works" className="ds-works-section">
      {/* Dennis Snellenberg Floating Hover Preview Modal */}
      <div
        ref={cursorRef}
        className="ds-floating-preview-modal"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: 380,
          height: 250,
          pointerEvents: 'none',
          zIndex: 9999,
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: '0 30px 80px rgba(0,0,0,0.85), 0 0 40px rgba(0,229,255,0.2)',
          transition: 'transform 0.15s ease-out, opacity 0.25s ease',
          opacity: isHoveringList && activeHoverProject ? 1 : 0
        }}
      >
        {activeHoverProject && (
          <div className="ds-preview-inner" style={{ position: 'relative', width: '100%', height: '100%' }}>
            <img
              src={resolveUrl(activeHoverProject.image_path)}
              alt={activeHoverProject.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div className="ds-preview-badge">
              <span>View Case Study</span>
              <IcArrow size={16} />
            </div>
          </div>
        )}
      </div>

      {/* Section Header */}
      <div className="ds-works-header">
        <div>
          <span className="ds-section-sub">RECENT WORK · {works.length} DELIVERED PROJECTS</span>
          <h2 className="ds-section-title">Selected Projects</h2>
        </div>

        {/* View Switcher: List vs Grid */}
        <div className="ds-view-switcher" role="tablist" aria-label="Layout view">
          <button
            className={`ds-switch-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => { userToggledViewRef.current = true; setViewMode('list') }}
            title="List View"
            aria-label="List View"
          >
            <IcList />
            <span className="ds-switch-label">List</span>
          </button>
          <button
            className={`ds-switch-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => { userToggledViewRef.current = true; setViewMode('grid') }}
            title="Grid View"
            aria-label="Grid View"
          >
            <IcGrid />
            <span className="ds-switch-label">Grid</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="ds-filter-row">
        {FILTERS.map(f => (
          <Magnetic key={f.val} strength={0.3}>
            <button
              className={`ds-filter-btn ${filter === f.val ? 'active' : ''}`}
              onClick={() => handleFilterChange(f.val)}
            >
              {f.label}
            </button>
          </Magnetic>
        ))}
      </div>

      {/* Dennis Snellenberg Editorial List Mode */}
      {viewMode === 'list' ? (
        <div
          className="ds-projects-list"
          onMouseEnter={() => setIsHoveringList(true)}
          onMouseLeave={() => {
            setIsHoveringList(false)
            setActiveHoverProject(null)
          }}
        >
          {paginatedProjects.length === 0 ? (
            <div className="ds-works-empty">No projects found in this category.</div>
          ) : (
            paginatedProjects.map((w) => (
              <div
                key={w.id}
                className="ds-project-row"
                onMouseEnter={() => setActiveHoverProject(w)}
                onClick={() => setSelectedProject(w)}
              >
                <div className="ds-row-main">
                  <h3 className="ds-row-title">{w.title}</h3>
                  <div className="ds-row-meta">
                    <span className="ds-row-client">{w.client_name || 'Client Project'}</span>
                  </div>
                </div>

                <div className="ds-row-category">
                  <span className={`work-cat ${w.category}`}>
                    {w.category === 'web' && <IcGlobe />}
                    {w.category === 'app' && <IcCode />}
                    {w.category === 'seo' && <IcTrendingUp />}
                    {w.category === 'mobile' && <IcSmartphone />}
                    {w.category === 'app' ? 'WEB APP' : w.category === 'mobile' ? 'MOBILE APP' : w.category === 'web' ? 'WEBSITE' : 'SEO'}
                  </span>
                </div>

                <div className="ds-row-action">
                  <span className="ds-row-arrow"><IcArrow /></span>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Dennis Snellenberg Editorial Card Grid Mode */
        <div className="ds-projects-grid">
          {paginatedProjects.map(w => (
            <article key={w.id} className="ds-grid-card" onClick={() => setSelectedProject(w)}>
              <div className="ds-card-img-wrap">
                <img src={resolveUrl(w.image_path)} alt={w.title} loading="lazy" />
                <div className="ds-card-overlay">
                  <span>View Case Study</span>
                  <IcArrow size={16} />
                </div>
              </div>
              <div className="ds-card-body">
                <div className="ds-card-title-row">
                  <h3 className="ds-card-title">{w.title}</h3>
                  <span className={`work-cat ${w.category}`}>{w.category === 'app' ? 'WEB APP' : w.category === 'mobile' ? 'MOBILE APP' : w.category === 'web' ? 'WEBSITE' : 'SEO'}</span>
                </div>
                {w.client_name && <p className="ds-card-client">Client: {w.client_name}</p>}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Dennis Snellenberg Editorial Pagination Bar */}
      {totalPages > 1 && (
        <div className="ds-pagination-bar" style={{ marginTop: 50 }}>
          <div className="ds-page-indicator">
            <span>Showing {showingStart}–{showingEnd} of {filtered.length} projects</span>
          </div>

          <div className="ds-pagination-pills">
            {Array.from({ length: totalPages }).map((_, i) => {
              // Show first, last, current, and adjacent pages
              if (
                totalPages <= 7 ||
                i === 0 ||
                i === totalPages - 1 ||
                Math.abs(i - currentPage) <= 1
              ) {
                return (
                  <button
                    key={i}
                    className={`ds-page-btn ${currentPage === i ? 'active' : ''}`}
                    onClick={() => handlePageChange(i)}
                    aria-label={`Go to page ${i + 1}`}
                  >
                    {i + 1}
                  </button>
                )
              } else if (
                (i === 1 && currentPage > 2) ||
                (i === totalPages - 2 && currentPage < totalPages - 3)
              ) {
                return <span key={i} className="ds-page-ellipsis">…</span>
              }
              return null
            })}
          </div>

          <div className="ds-pagination-arrows">
            <Magnetic strength={0.35}>
              <button
                className="ds-page-arrow-btn"
                onClick={() => handlePageChange(Math.max(0, currentPage - 1))}
                disabled={currentPage === 0}
                aria-label="Previous projects"
              >
                <IcChevL />
              </button>
            </Magnetic>
            <Magnetic strength={0.35}>
              <button
                className="ds-page-arrow-btn"
                onClick={() => handlePageChange(Math.min(totalPages - 1, currentPage + 1))}
                disabled={currentPage === totalPages - 1}
                aria-label="Next projects"
              >
                <IcChevR />
              </button>
            </Magnetic>
          </div>
        </div>
      )}

      {selectedProject && (
        <ProjectDetails project={selectedProject} onClose={handleCloseProject} />
      )}
    </section>
  )
}
