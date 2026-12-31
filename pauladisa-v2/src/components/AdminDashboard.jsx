import { useState, useEffect, useRef } from 'react'
import { useToast } from '../hooks'
import {
  IcHome, IcImage, IcSettings, IcLogout,
  IcPlus, IcEdit, IcTrash, IcX, IcCheck,
  IcArrowUp, IcArrowDown, IcArrowTop, IcArrowBottom,
  IcSearch, IcEye, IcTarget, IcCheckCircle, IcTrendingUp,
  IcArrow, IcBriefcase, IcAward, IcZap, IcStar, IcWhatsApp, IcBot, IcList, IcGrid
} from '../icons'
import {
  ServicesManager,
  ExperiencesManager,
  CredentialsManager,
  TestimonialsManager
} from './AdminEntities'
import WhatsAppAlertsManager from './WhatsAppAlertsManager'
import SiteSettingsManager from './SiteSettingsManager'

function Toast({ toast }) {
  if (!toast) return null
  return <div className={`toast ${toast.type}`}>{toast.msg}</div>
}

function WysiwygEditor({ name, initial = '', onChange }) {
  const editorRef = useRef(null)
  const inputRef = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => {
    if (editorRef.current && initial !== editorRef.current.innerHTML) {
      editorRef.current.innerHTML = initial || ''
    }
    if (inputRef.current) inputRef.current.value = initial || ''
  }, [initial])

  const sync = () => {
    const val = editorRef.current ? editorRef.current.innerHTML : ''
    if (inputRef.current) inputRef.current.value = val
    if (onChange) onChange(val)
  }

  const exec = (cmd, val = null) => {
    document.execCommand(cmd, false, val)
    sync()
    editorRef.current && editorRef.current.focus()
  }

  const handleImage = async (file) => {
    const fd = new FormData()
    fd.append('file', file)
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd, credentials: 'same-origin' })
      if (res.ok) {
        const j = await res.json()
        if (j.path) {
          const url = `/${j.path}`
          document.execCommand('insertImage', false, url)
          sync()
        }
      } else {
        alert('Image upload failed')
      }
    } catch { alert('Upload error') }
  }

  return (
    <div className="wysiwyg">
      <div className="wysiwyg-toolbar">
        <button type="button" onClick={() => exec('bold')} title="Bold"><strong>B</strong></button>
        <button type="button" onClick={() => exec('italic')} title="Italic"><em>I</em></button>
        <button type="button" onClick={() => { const url = prompt('Enter URL'); if (url) exec('createLink', url) }}>Link</button>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) handleImage(e.target.files[0]) }} />
        <button type="button" onClick={() => fileRef.current && fileRef.current.click()}>Upload Image</button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        className="wysiwyg-editor"
        onInput={sync}
        style={{
          minHeight: 120,
          padding: 12,
          borderRadius: 8,
          border: '1px solid var(--border)',
          background: 'rgba(255,255,255,.02)',
          color: 'var(--text)',
          lineHeight: 1.6
        }}
      />
      <input type="hidden" name={name} ref={inputRef} />
    </div>
  )
}

function Modal({ title, onClose, children }) {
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
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button className="nav-icon-btn" onClick={onClose} aria-label="Close"><IcX /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function ProjectsBoard({ works, onEdit, onDelete, onSaveOrder }) {
  const [activeCat, setActiveCat] = useState('all') // 'all', 'app', 'web', 'seo'
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [items, setItems] = useState([])
  const [dirty, setDirty] = useState(false)
  const [loading, setLoading] = useState(false)
  const [draggedId, setDraggedId] = useState(null)
  const [dragOverId, setDragOverId] = useState(null)

  // Sync and normalize items on category switch or works change
  useEffect(() => {
    const filtered = activeCat === 'all'
      ? [...works]
      : works.filter(w => w.category === activeCat)

    // Sort ascending by all_order when activeCat === 'all', otherwise sort_order
    filtered.sort((a, b) => {
      if (activeCat === 'all') {
        const aAll = Number.isFinite(Number(a.all_order)) && Number(a.all_order) > 0 ? Number(a.all_order) : 99999
        const bAll = Number.isFinite(Number(b.all_order)) && Number(b.all_order) > 0 ? Number(b.all_order) : 99999
        if (aAll !== bAll) return aAll - bAll
      }
      const ordA = Number.isFinite(Number(a.sort_order)) ? Number(a.sort_order) : 99999
      const ordB = Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 99999
      if (ordA !== ordB) return ordA - ordB
      return (a.id || 0) - (b.id || 0)
    })

    setItems(filtered)
    setDirty(false)
    setPage(1)
  }, [works, activeCat])

  const handleCatChange = (cat) => {
    if (dirty) {
      if (!confirm('You have unsaved arrangement changes. Switch tabs anyway?')) return
    }
    setActiveCat(cat)
    setSearch('')
    setPage(1)
  }

  // Move item to an exact target position (1-based index)
  const moveToPosition = (id, targetPos) => {
    setItems(prevItems => {
      const list = [...prevItems]
      const currentIndex = list.findIndex(item => item.id === id)
      if (currentIndex === -1) return prevItems

      const clampedPos = Math.max(1, Math.min(list.length, parseInt(targetPos) || 1))
      const targetIndex = clampedPos - 1
      if (currentIndex === targetIndex) return prevItems

      const [movedItem] = list.splice(currentIndex, 1)
      list.splice(targetIndex, 0, movedItem)

      return list
    })
    setDirty(true)
  }

  // Directional move helper: 'top', 'prev', 'next', 'bottom'
  const handleMove = (id, direction) => {
    const currentIndex = items.findIndex(item => item.id === id)
    if (currentIndex === -1) return

    if (direction === 'top') {
      moveToPosition(id, 1)
    } else if (direction === 'prev' && currentIndex > 0) {
      moveToPosition(id, currentIndex)
    } else if (direction === 'next' && currentIndex < items.length - 1) {
      moveToPosition(id, currentIndex + 2)
    } else if (direction === 'bottom') {
      moveToPosition(id, items.length)
    }
  }

  // Toggle whether a project is included in the All Projects tab
  const handleToggleInAll = async (work) => {
    const currentlyIncluded = work.show_in_all !== 0 && work.show_in_all !== false
    const nextVal = !currentlyIncluded
    // Optimistically update local items list
    setItems(prev => prev.map(item => item.id === work.id ? { ...item, show_in_all: nextVal ? 1 : 0 } : item))
    try {
      const res = await fetch(`/api/works/${work.id}/toggle-all`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ show_in_all: nextVal }),
      })
      if (!res.ok) throw new Error('Failed')
    } catch {
      // Revert on failure
      setItems(prev => prev.map(item => item.id === work.id ? { ...item, show_in_all: currentlyIncluded ? 1 : 0 } : item))
      alert('Failed to update All Tab visibility')
    }
  }

  // Save order to server
  const handleSaveOrder = async () => {
    setLoading(true)
    const orderMap = items.map((item, idx) => ({
      id: item.id,
      sort_order: idx + 1
    }))

    try {
      await onSaveOrder(activeCat, orderMap)
      setDirty(false)
    } catch {
      alert('Failed to save order')
    } finally {
      setLoading(false)
    }
  }

  // Drag and drop handlers
  const handleDragStart = (e, id) => {
    setDraggedId(id)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(id))
  }

  const handleDragOver = (e, id) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragOverId !== id) setDragOverId(id)
  }

  const handleDrop = (e, targetId) => {
    e.preventDefault()
    setDragOverId(null)
    if (!draggedId || draggedId === targetId) return

    const list = [...items]
    const fromIdx = list.findIndex(i => i.id === draggedId)
    const toIdx = list.findIndex(i => i.id === targetId)

    if (fromIdx !== -1 && toIdx !== -1) {
      const [moved] = list.splice(fromIdx, 1)
      list.splice(toIdx, 0, moved)
      setItems(list)
      setDirty(true)
    }
    setDraggedId(null)
  }

  // Filter items by search query
  const displayItems = items.filter(item => {
    if (!search.trim()) return true
    const term = search.toLowerCase()
    return (
      (item.title || '').toLowerCase().includes(term) ||
      (item.client_name || '').toLowerCase().includes(term) ||
      (item.tech_stack || '').toLowerCase().includes(term)
    )
  })

  // Pagination (Strictly 9 items per page for symmetric 3-per-line grid)
  const ITEMS_PER_PAGE = 9
  const totalPages = Math.max(1, Math.ceil(displayItems.length / ITEMS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const pageItems = displayItems.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE)

  const counts = {
    all: works.length,
    web: works.filter(w => w.category === 'web').length,
    app: works.filter(w => w.category === 'app').length,
    seo: works.filter(w => w.category === 'seo').length,
    mobile: works.filter(w => w.category === 'mobile').length
  }

  return (
    <div className="cat-board">
      {/* Category Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 14 }}>
        {[
          { id: 'all', label: 'All Projects', count: counts.all },
          { id: 'web', label: 'Websites', count: counts.web },
          { id: 'app', label: 'Web Apps', count: counts.app },
          { id: 'seo', label: 'SEO', count: counts.seo },
          { id: 'mobile', label: 'Mobile Apps', count: counts.mobile }
        ].map(c => (
          <button
            key={c.id}
            type="button"
            className={`tab-btn ${activeCat === c.id ? 'active' : ''}`}
            onClick={() => handleCatChange(c.id)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderRadius: 8, fontSize: 13.5 }}
          >
            <span>{c.label}</span>
            <span className="chip cyan" style={{ padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>
              {c.count}
            </span>
          </button>
        ))}
      </div>

      {/* Top Search & Actions Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div className="admin-search-box" style={{ flex: '1 1 280px', maxWidth: 420 }}>
          <IcSearch />
          <input
            type="text"
            placeholder={`Search ${activeCat === 'all' ? 'all ' + counts.all : activeCat.toUpperCase()} projects…`}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          {search && (
            <button className="search-clear-btn" onClick={() => { setSearch(''); setPage(1); }}>
              <IcX />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {dirty && (
            <span style={{ fontSize: 12, color: 'var(--amber)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              ● Unsaved arrangement changes
            </span>
          )}
          <button
            type="button"
            className={`btn ${dirty ? 'btn-primary' : 'btn-secondary'} btn-xs`}
            onClick={handleSaveOrder}
            disabled={loading || !dirty}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', fontWeight: 700 }}
          >
            <IcCheck /> {loading ? 'Saving Priority…' : 'Save Priority Order'}
          </button>
        </div>
      </div>

      {activeCat === 'all' && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          background: 'rgba(34, 211, 238, 0.08)',
          border: '1px solid rgba(34, 211, 238, 0.25)',
          borderRadius: 'var(--r-sm)',
          padding: '12px 18px',
          marginBottom: 18,
          fontSize: 13,
          color: 'var(--text-2)'
        }}>
          <span style={{ fontSize: 18 }}>★</span>
          <div>
            <strong style={{ color: 'var(--cyan)' }}>All Projects Tab Controls:</strong> Projects appear on the live <strong>All Projects</strong> tab in the exact order you arrange here (no random shuffling), paginated by your Settings. Use the <strong>In All Tab</strong> switch on any card to include or exclude a project from the All Projects tab.
          </div>
        </div>
      )}

      {/* 3-Column Projects Grid (9 per page) */}
      <div className="board-grid">
        {pageItems.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '48px 20px', color: 'var(--text-3)', fontSize: 14 }}>
            {search ? 'No projects match your search query.' : 'No projects found in this category.'}
          </div>
        ) : (
          pageItems.map(w => {
            const currentPos = items.findIndex(item => item.id === w.id) + 1
            const isFirst = currentPos === 1
            const isLast = currentPos === items.length

            return (
              <div
                key={w.id}
                className={`board-card ${draggedId === w.id ? 'is-dragging' : ''} ${dragOverId === w.id ? 'drag-over' : ''}`}
                draggable
                onDragStart={(e) => handleDragStart(e, w.id)}
                onDragOver={(e) => handleDragOver(e, w.id)}
                onDragLeave={() => setDragOverId(null)}
                onDrop={(e) => handleDrop(e, w.id)}
              >
                {/* Card Thumbnail & Overlays */}
                <div className="board-card-thumb">
                  <span className={`board-card-badge ${activeCat === 'all' && currentPos <= 10 ? 'is-page1-showcase' : ''}`}>
                    #{currentPos} {activeCat === 'all' && currentPos <= 10 && '★ Page 1'}
                  </span>
                  <span className={`board-card-cat cat-tag ${w.category}`}>
                    {w.category === 'app' ? 'WEB APP' : w.category === 'mobile' ? 'MOBILE APP' : w.category === 'web' ? 'WEBSITE' : 'SEO'}
                  </span>
                  {w.image_path ? (
                    <img src={`/${w.image_path}`} alt={w.title} loading="lazy" />
                  ) : (
                    <div style={{ display: 'grid', placeItems: 'center', width: '100%', height: '100%', color: 'var(--text-3)', fontSize: 13, fontWeight: 700 }}>
                      No Screenshot
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="board-card-body">
                  <h3 className="board-card-title" title={w.title}>{w.title}</h3>
                  <div className="board-card-meta">
                    {w.client_name && <span>Client: <strong>{w.client_name}</strong></span>}
                    {w.live_url && (
                      <a href={w.live_url} target="_blank" rel="noopener noreferrer" className="board-item-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <IcArrow size={12} /> Live Link
                      </a>
                    )}
                  </div>
                  {activeCat === 'all' && (
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        marginTop: 10,
                        padding: '5px 10px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                        background: w.show_in_all !== 0 ? 'rgba(34, 211, 238, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                        color: w.show_in_all !== 0 ? 'var(--cyan)' : '#ef4444',
                        border: `1px solid ${w.show_in_all !== 0 ? 'rgba(34, 211, 238, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
                      }}
                      title="Include or exclude this project from the All Projects tab on the live portfolio"
                    >
                      <input
                        type="checkbox"
                        checked={w.show_in_all !== 0 && w.show_in_all !== false}
                        onChange={() => handleToggleInAll(w)}
                        style={{ accentColor: 'var(--cyan)', width: 14, height: 14, cursor: 'pointer' }}
                      />
                      <span>{w.show_in_all !== 0 ? 'Shown in All Tab' : 'Hidden from All Tab'}</span>
                    </label>
                  )}
                </div>

                {/* Interactive Order & Arrangement Control Bar */}
                <div className="board-card-order-bar">
                  <div className="order-pos-box">
                    <span>Rank</span>
                    <input
                      type="number"
                      className="order-pos-input"
                      value={currentPos}
                      min="1"
                      max={items.length}
                      onChange={(e) => {
                        const val = parseInt(e.target.value)
                        if (!isNaN(val)) moveToPosition(w.id, val)
                      }}
                      title="Enter desired position rank (1 to end) to shift automatically"
                    />
                  </div>

                  <div className="order-arrow-group" title="Quickly adjust project rank position">
                    <button
                      type="button"
                      className="order-mini-btn"
                      onClick={() => handleMove(w.id, 'top')}
                      disabled={isFirst}
                      title="Move to #1 (Top priority)"
                    >
                      ⇤
                    </button>
                    <button
                      type="button"
                      className="order-mini-btn"
                      onClick={() => handleMove(w.id, 'prev')}
                      disabled={isFirst}
                      title="Move 1 position earlier"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      className="order-mini-btn"
                      onClick={() => handleMove(w.id, 'next')}
                      disabled={isLast}
                      title="Move 1 position later"
                    >
                      →
                    </button>
                    <button
                      type="button"
                      className="order-mini-btn"
                      onClick={() => handleMove(w.id, 'bottom')}
                      disabled={isLast}
                      title="Move to last position"
                    >
                      ⇥
                    </button>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="board-card-footer">
                  <button type="button" className="act-btn" onClick={() => onEdit(w)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <IcEdit size={13} /> Edit
                  </button>
                  <button type="button" className="act-btn del" onClick={() => onDelete(w.id)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <IcTrash size={13} /> Delete
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Pagination Controls (9 items per page) */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 28, paddingTop: 18, borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ fontSize: 13, color: 'var(--text-3)' }}>
            Showing {((safePage - 1) * ITEMS_PER_PAGE) + 1}–{Math.min(safePage * ITEMS_PER_PAGE, displayItems.length)} of {displayItems.length} projects (Page {safePage} of {totalPages})
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              disabled={safePage <= 1}
              onClick={() => { setPage(p => Math.max(1, p - 1)); }}
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => {
              if (totalPages > 7) {
                if (pageNum !== 1 && pageNum !== totalPages && Math.abs(pageNum - safePage) > 2) {
                  if (pageNum === 2 || pageNum === totalPages - 1) {
                    return <span key={pageNum} style={{ color: 'var(--text-3)', padding: '0 4px' }}>…</span>;
                  }
                  return null;
                }
              }
              return (
                <button
                  key={pageNum}
                  type="button"
                  className={`pg-btn ${safePage === pageNum ? 'on' : ''}`}
                  onClick={() => { setPage(pageNum); }}
                  style={{ minWidth: 32, height: 32, padding: 0 }}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              className="btn btn-ghost btn-xs"
              disabled={safePage >= totalPages}
              onClick={() => { setPage(p => Math.min(totalPages, p + 1)); }}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function AddWorkForm({ onAdded, toast }) {
  const [loading, setLoading] = useState(false)
  const [category, setCategory] = useState('web')

  const handle = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/works', {
        method: 'POST',
        body: new FormData(e.target),
        credentials: 'same-origin',
      })
      if (res.ok) {
        const w = await res.json()
        toast.show(`"${w.title}" added successfully!`, 'ok')
        e.target.reset()
        onAdded()
      } else {
        const j = await res.json().catch(() => ({}))
        toast.show(j.error || 'Failed to add project', 'err')
      }
    } catch { toast.show('Network error', 'err') }
    finally { setLoading(false) }
  }

  return (
    <div className="admin-card">
      <h2>Add New Project</h2>
      <p className="sub">Upload a project image and fill in comprehensive project details.</p>
      <form onSubmit={handle} encType="multipart/form-data">
        {/* Basic Info */}
        <div style={{ marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ marginBottom: 16, fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Basic Information</h3>
          <div className="admin-form-grid">
            <div className="field">
              <label>Project Title *</label>
              <input name="title" required placeholder="My Awesome Project" />
            </div>
            <div className="field">
              <label>Category *</label>
              <select
                name="category"
                value={category}
                onChange={e => setCategory(e.target.value)}
                required
                style={{ padding: '12px 14px', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)', background: 'rgba(255,255,255,.04)', color: 'var(--text)', fontSize: 14, fontFamily: 'var(--font)', outline: 'none', width: '100%' }}
              >
                <option value="web">Websites</option>
                <option value="app">Web Apps</option>
                <option value="seo">SEO</option>
                <option value="mobile">Mobile Apps</option>
              </select>
            </div>
            <div className="field">
              <label>Client Name (optional)</label>
              <input name="client_name" placeholder="e.g. Acme Corp" />
            </div>
            {category !== 'seo' && (
              <div className="field">
                <label>Live URL</label>
                <input name="live_url" type="url" placeholder="https://example.com" />
              </div>
            )}
          </div>
        </div>

        {/* Project Image */}
        <div style={{ marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ marginBottom: 16, fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Project Image</h3>
          <div className="admin-form-grid">
            <div className="field">
              <label>Main Project Image * (will be auto-optimized into WebP/AVIF)</label>
              <input name="image" type="file" accept="image/*" required />
            </div>
          </div>
        </div>

        {/* Project Description & Case Study */}
        <div style={{ marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ marginBottom: 16, fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Project Overview</h3>
          <div className="field">
            <label>Description</label>
            <WysiwygEditor name="description" initial="" />
          </div>
        </div>

        <div style={{ marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ marginBottom: 16, fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Challenge & Solution</h3>
          <div className="field">
            <label>Challenge Faced</label>
            <WysiwygEditor name="challenge" initial="" />
          </div>
          <div className="field" style={{ marginTop: 16 }}>
            <label>Solution Implemented</label>
            <WysiwygEditor name="solution" initial="" />
          </div>
        </div>

        <div style={{ marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ marginBottom: 16, fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Final Outcome</h3>
          <div className="field">
            <label>Outcome & Measurable Results</label>
            <WysiwygEditor name="outcome" initial="" />
          </div>
        </div>

        {/* Tech Stack & Timeline */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 16, fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>
            Tech Stack & Timeline
          </h3>
          <div className="admin-form-grid">
            <div className="field">
              <label>Technologies / Tools (comma-separated)</label>
              <input name="tech_stack" placeholder="React, Node.js, Tailwind, MongoDB" />
            </div>
            <div className="field">
              <label>Start Date</label>
              <input name="started_date" type="date" />
            </div>
            <div className="field">
              <label>Completion Date</label>
              <input name="completed_date" type="date" />
            </div>
          </div>
        </div>

        <div style={{ marginTop: 20 }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Uploading & Optimizing…' : <><IcPlus /> Add Project</>}
          </button>
        </div>
      </form>
    </div>
  )
}

function EditModal({ work, onClose, onSaved, toast }) {
  const [loading, setLoading] = useState(false)
  const [modalTab, setModalTab] = useState('form') // 'form' or 'preview'
  const [category, setCategory] = useState(work.category || 'web')
  const [formData, setFormData] = useState({
    title: work.title || '',
    live_url: work.live_url || '',
    client_name: work.client_name || '',
    tech_stack: work.tech_stack || '',
    description: work.description || '',
    challenge: work.challenge || '',
    solution: work.solution || '',
    outcome: work.outcome || ''
  })

  const handleFieldChange = (key, val) => {
    setFormData(prev => ({ ...prev, [key]: val }))
  }

  const handle = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch(`/api/works/${work.id}/edit`, {
        method: 'POST',
        body: new FormData(e.target),
        credentials: 'same-origin',
      })
      if (res.ok) {
        const j = await res.json()
        toast.show(`"${j.work?.title}" updated!`, 'ok')
        onSaved()
        onClose()
      } else {
        const j = await res.json().catch(() => ({}))
        toast.show(j.error || 'Update failed', 'err')
      }
    } catch { toast.show('Network error', 'err') }
    finally { setLoading(false) }
  }

  return (
    <Modal title={`Editing: ${work.title}`} onClose={onClose}>
      {/* Tab Switcher: Form vs Live Preview */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 18, borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
        <button
          type="button"
          className={`tab-btn ${modalTab === 'form' ? 'active' : ''}`}
          onClick={() => setModalTab('form')}
        >
          <IcEdit /> Edit Fields
        </button>
        <button
          type="button"
          className={`tab-btn ${modalTab === 'preview' ? 'active' : ''}`}
          onClick={() => setModalTab('preview')}
        >
          <IcEye /> Live Case Study Preview
        </button>
      </div>

      {modalTab === 'preview' ? (
        <div className="admin-live-preview">
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 20, marginBottom: 6 }}>{formData.title || 'Untitled Project'}</h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className={`work-cat ${category}`}>{category.toUpperCase()}</span>
              {formData.client_name && <span style={{ color: 'var(--text-3)', fontSize: 13 }}>Client: {formData.client_name}</span>}
              {formData.live_url && (
                <a href={formData.live_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cyan)', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span>Live Link</span> <IcArrow />
                </a>
              )}
            </div>
          </div>

          {work.image_path && (
            <div style={{ marginBottom: 20 }}>
              <img src={`/${work.image_path}`} alt="Preview" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />
            </div>
          )}

          {formData.description && (
            <div style={{ marginBottom: 16 }}>
              <h4 style={{ color: 'var(--cyan)', fontSize: 14, marginBottom: 6 }}>Overview</h4>
              <div dangerouslySetInnerHTML={{ __html: formData.description }} style={{ color: 'var(--text-2)', fontSize: 14, lineHeight: 1.6 }} />
            </div>
          )}

          {formData.challenge && (
            <div style={{ marginBottom: 16 }}>
              <h4 style={{ color: 'var(--violet)', fontSize: 14, marginBottom: 6 }}><IcTarget /> Challenge</h4>
              <div dangerouslySetInnerHTML={{ __html: formData.challenge }} style={{ color: 'var(--text-2)', fontSize: 14, lineHeight: 1.6 }} />
            </div>
          )}

          {formData.solution && (
            <div style={{ marginBottom: 16 }}>
              <h4 style={{ color: 'var(--green)', fontSize: 14, marginBottom: 6 }}><IcCheckCircle /> Solution</h4>
              <div dangerouslySetInnerHTML={{ __html: formData.solution }} style={{ color: 'var(--text-2)', fontSize: 14, lineHeight: 1.6 }} />
            </div>
          )}

          {formData.outcome && (
            <div style={{ marginBottom: 16 }}>
              <h4 style={{ color: 'var(--pink)', fontSize: 14, marginBottom: 6 }}><IcTrendingUp /> Outcome</h4>
              <div dangerouslySetInnerHTML={{ __html: formData.outcome }} style={{ color: 'var(--text-2)', fontSize: 14, lineHeight: 1.6 }} />
            </div>
          )}

          {formData.tech_stack && (
            <div>
              <h4 style={{ fontSize: 14, marginBottom: 6 }}>Tech Stack</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {formData.tech_stack.split(',').map((t, i) => (
                  <span key={i} className="chip cyan">{t.trim()}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <form className="modal-form" onSubmit={handle} encType="multipart/form-data">
          <div style={{ marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--border)' }}>
            <h4 style={{ marginBottom: 12, fontSize: 13, fontWeight: 600 }}>Basic Information</h4>
            <div className="field">
              <label>Title *</label>
              <input
                name="title"
                defaultValue={formData.title}
                onChange={e => handleFieldChange('title', e.target.value)}
                required
              />
            </div>
            <div className="admin-form-grid" style={{ marginTop: 12 }}>
              <div className="field">
                <label>Category *</label>
                <select
                  name="category"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  required
                  style={{ padding: '12px 14px', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)', background: 'rgba(255,255,255,.04)', color: 'var(--text)', fontSize: 14, fontFamily: 'var(--font)', outline: 'none', width: '100%' }}
                >
                  <option value="web">Websites</option>
                  <option value="app">Web Apps</option>
                  <option value="seo">SEO</option>
                  <option value="mobile">Mobile Apps</option>
                </select>
              </div>
              <div className="field">
                <label>Client Name</label>
                <input
                  name="client_name"
                  defaultValue={formData.client_name}
                  onChange={e => handleFieldChange('client_name', e.target.value)}
                  placeholder="Acme Corp"
                />
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--border)' }}>
            <h4 style={{ marginBottom: 12, fontSize: 13, fontWeight: 600 }}>URLs & Media</h4>
            <div className="field">
              <label>Live URL</label>
              <input
                name="live_url"
                type="url"
                defaultValue={formData.live_url}
                onChange={e => handleFieldChange('live_url', e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="field" style={{ marginTop: 12 }}>
              <label>Replace Main Image (optional)</label>
              <input name="image" type="file" accept="image/*" />
            </div>
            {work.image_path && (
              <div style={{ marginTop: 8 }}>
                <img src={`/${work.image_path}`} alt={work.title} style={{ height: 60, borderRadius: 6, objectFit: 'cover', border: '1px solid var(--border)' }} />
              </div>
            )}
          </div>

          <div style={{ marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--border)' }}>
            <h4 style={{ marginBottom: 12, fontSize: 13, fontWeight: 600 }}>Case Study Details</h4>
            <div className="field">
              <label>Description / Overview</label>
              <WysiwygEditor
                name="description"
                initial={formData.description}
                onChange={val => handleFieldChange('description', val)}
              />
            </div>
            <div className="field" style={{ marginTop: 14 }}>
              <label>Challenge Faced</label>
              <WysiwygEditor
                name="challenge"
                initial={formData.challenge}
                onChange={val => handleFieldChange('challenge', val)}
              />
            </div>
            <div className="field" style={{ marginTop: 14 }}>
              <label>Solution Implemented</label>
              <WysiwygEditor
                name="solution"
                initial={formData.solution}
                onChange={val => handleFieldChange('solution', val)}
              />
            </div>
            <div className="field" style={{ marginTop: 14 }}>
              <label>Outcome & Results</label>
              <WysiwygEditor
                name="outcome"
                initial={formData.outcome}
                onChange={val => handleFieldChange('outcome', val)}
              />
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <h4 style={{ marginBottom: 12, fontSize: 13, fontWeight: 600 }}>Tech Stack & Dates</h4>
            <div className="field">
              <label>Tech Stack (comma-separated)</label>
              <input
                name="tech_stack"
                defaultValue={formData.tech_stack}
                onChange={e => handleFieldChange('tech_stack', e.target.value)}
                placeholder="React, Node.js, MongoDB"
              />
            </div>
            <div className="admin-form-grid" style={{ marginTop: 12 }}>
              <div className="field">
                <label>Start Date</label>
                <input name="started_date" type="date" defaultValue={work.started_date || ''} />
              </div>
              <div className="field">
                <label>Completion Date</label>
                <input name="completed_date" type="date" defaultValue={work.completed_date || ''} />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
              {loading ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

function Settings({ toast }) {
  const [loading, setLoading] = useState(false)
  const [aiEnabled, setAiEnabled] = useState(true)
  const [aiLoading, setAiLoading] = useState(true)
  const [aiSaving, setAiSaving] = useState(false)
  const [defaultView, setDefaultView] = useState('list')
  const [viewLoading, setViewLoading] = useState(true)
  const [viewSaving, setViewSaving] = useState(false)

  useEffect(() => {
    fetch('/api/settings/ai-chat', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : { enabled: true }))
      .then(data => setAiEnabled(data.enabled !== false))
      .catch(() => {})
      .finally(() => setAiLoading(false))

    fetch('/api/settings/works-view', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : { defaultView: 'list' }))
      .then(data => setDefaultView(data.defaultView === 'grid' ? 'grid' : 'list'))
      .catch(() => {})
      .finally(() => setViewLoading(false))
  }, [])

  const handleSetDefaultView = async (mode) => {
    if (mode === defaultView || viewSaving) return
    setViewSaving(true)
    try {
      const res = await fetch('/api/settings/works-view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ defaultView: mode }),
      })
      const text = await res.text()
      let j = {}
      try { j = JSON.parse(text) } catch {
        if (text.includes('Cannot POST')) {
          toast.show('Server route not loaded yet. Click "Restart Application Server" below to reload Node.js.', 'err')
          return
        }
      }
      if (res.ok && j.ok) {
        setDefaultView(j.defaultView)
        toast.show(`Default project display set to ${j.defaultView === 'grid' ? 'Grid View' : 'List View'}!`, 'ok')
      } else {
        toast.show(j.error || `Failed to update default view (${res.status})`, 'err')
      }
    } catch {
      toast.show('Network error updating default project view', 'err')
    } finally {
      setViewSaving(false)
    }
  }

  const handleToggleAi = async () => {
    const next = !aiEnabled
    setAiSaving(true)
    try {
      const res = await fetch('/api/settings/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ enabled: next }),
      })
      const text = await res.text()
      let j = {}
      try {
        j = JSON.parse(text)
      } catch {
        if (text.includes('Cannot POST')) {
          toast.show('Server route not loaded yet. Click "Restart Application Server" below to reload Node.js.', 'err')
          return
        }
      }
      if (res.ok && j.ok) {
        setAiEnabled(j.enabled)
        toast.show(
          j.enabled ? 'Paul AI chatbot enabled on portfolio!' : 'Paul AI chatbot disabled.',
          'ok'
        )
      } else {
        toast.show(j.error || `Failed to update AI chatbot status (${res.status})`, 'err')
      }
    } catch {
      toast.show('Network error updating AI chatbot status', 'err')
    } finally {
      setAiSaving(false)
    }
  }

  const handle = async (e) => {
    e.preventDefault()
    setLoading(true)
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
    } catch { toast.show('Network error', 'err') }
    finally { setLoading(false) }
  }

  return (
    <div className="admin-card">
      <h2>Account Settings</h2>
      <p className="sub">Change your admin username, email and password.</p>
      <form className="settings-form" onSubmit={handle}>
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
        <button type="submit" className="btn btn-primary btn-sm" disabled={loading} style={{ alignSelf: 'flex-start' }}>
          {loading ? 'Saving…' : <><IcCheck style={{ width: 14, height: 14 }} /> Save Credentials</>}
        </button>
      </form>

      <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <IcBot style={{ width: 18, height: 18, color: 'var(--cyan)' }} />
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text)' }}>
                Paul AI Assistant Chatbot
              </h3>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '2px 9px',
                  borderRadius: 999,
                  background: aiEnabled ? 'rgba(34, 211, 238, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                  color: aiEnabled ? 'var(--cyan)' : '#ef4444',
                  border: `1px solid ${aiEnabled ? 'rgba(34, 211, 238, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`
                }}
              >
                {aiLoading ? 'Loading…' : aiEnabled ? '● Enabled' : '● Disabled'}
              </span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-3)', margin: 0, lineHeight: 1.5, maxWidth: 560 }}>
              Show or hide the floating Paul AI portfolio assistant widget on the live website and control access to the chat API.
            </p>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${aiEnabled ? 'btn-ghost' : 'btn-primary'}`}
            style={aiEnabled ? { borderColor: '#ef4444', color: '#ef4444' } : {}}
            disabled={aiLoading || aiSaving}
            onClick={handleToggleAi}
          >
            {aiSaving ? 'Updating…' : aiEnabled ? 'Disable Paul AI Bot' : 'Enable Paul AI Bot'}
          </button>
        </div>
      </div>

      <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <IcGrid style={{ width: 18, height: 18, color: 'var(--cyan)' }} />
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text)' }}>
                Portfolio Projects Default Display
              </h3>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '2px 9px',
                  borderRadius: 999,
                  background: 'rgba(34, 211, 238, 0.14)',
                  color: 'var(--cyan)',
                  border: '1px solid rgba(34, 211, 238, 0.35)'
                }}
              >
                {viewLoading ? 'Loading…' : defaultView === 'grid' ? 'Grid View' : 'List View'}
              </span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-3)', margin: 0, lineHeight: 1.5, maxWidth: 560 }}>
              Choose whether visitors see your Selected Projects section in List View or Grid View by default on initial page load.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${defaultView === 'list' ? 'btn-primary' : 'btn-ghost'}`}
              disabled={viewLoading || viewSaving}
              onClick={() => handleSetDefaultView('list')}
            >
              <IcList style={{ width: 14, height: 14 }} /> List View
            </button>
            <button
              type="button"
              className={`btn btn-sm ${defaultView === 'grid' ? 'btn-primary' : 'btn-ghost'}`}
              disabled={viewLoading || viewSaving}
              onClick={() => handleSetDefaultView('grid')}
            >
              <IcGrid style={{ width: 14, height: 14 }} /> Grid View
            </button>
          </div>
        </div>
      </div>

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
              const res = await fetch('/api/restart-server', { method: 'POST', credentials: 'same-origin' });
              if (res.ok) {
                toast.show('Server restart signal sent! Reconnecting in 3s...', 'ok');
                setTimeout(() => window.location.reload(), 3000);
              } else {
                toast.show('Failed to signal restart', 'err');
              }
            } catch {
              toast.show('Restart signal sent! Reloading...', 'ok');
              setTimeout(() => window.location.reload(), 3000);
            }
          }}
        >
          🔄 Restart Application Server
        </button>
      </div>
    </div>
  )
}

export default function AdminDashboard({ onLogout }) {
  const [tab, setTab] = useState('works')
  const [works, setWorks] = useState([])
  const [editWork, setEditWork] = useState(null)
  const toast = useToast()

  const load = async () => {
    try {
      const res = await fetch('/api/works', { credentials: 'same-origin' })
      if (res.status === 401) { onLogout(); return }
      setWorks(await res.json())
    } catch {}
  }

  useEffect(() => { load() }, [])

  const grouped = ['web', 'app', 'seo', 'mobile'].reduce((acc, cat) => {
    acc[cat] = works.filter(w => w.category === cat).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    return acc
  }, {})

  const handleSaveOrder = async (cat, orderMap) => {
    try {
      const res = await fetch('/api/works/save-sort-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ category: cat, items: orderMap }),
      })
      const j = await res.json()
      if (j.ok) {
        toast.show(cat === 'all' ? 'ALL PROJECTS priority saved! Top 10 are set for Page 1!' : `${cat.toUpperCase()} order saved!`, 'ok')
        load()
      } else {
        toast.show(j.error || 'Save failed', 'err')
      }
    } catch { toast.show('Network error', 'err') }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this project? This cannot be undone.')) return
    try {
      const res = await fetch(`/api/works/${id}`, { method: 'DELETE', credentials: 'same-origin' })
      if (res.ok) { toast.show('Project deleted', 'ok'); load() }
      else toast.show('Delete failed', 'err')
    } catch { toast.show('Network error', 'err') }
  }

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' })
    onLogout()
  }

  const total = works.length
  const byCat = cat => works.filter(w => w.category === cat).length

  const NAV = [
    { id: 'works',        icon: <IcImage />,        label: 'Manage Works' },
    { id: 'add',          icon: <IcPlus />,         label: 'Add Project' },
    { id: 'services',     icon: <IcZap />,          label: 'Services' },
    { id: 'experiences',  icon: <IcBriefcase />,    label: 'Experience' },
    { id: 'credentials',  icon: <IcAward />,        label: 'Credentials' },
    { id: 'testimonials', icon: <IcStar />,         label: 'Testimonials' },
    { id: 'whatsapp',     icon: <IcWhatsApp style={{ color: '#25D366' }} />, label: 'Visitor Alerts' },
    { id: 'settings',     icon: <IcSettings />,     label: 'Settings' },
  ]

  return (
    <div className="admin-layout">
      <Toast toast={toast.toast} />

      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-mark">PA</div>
          <div className="admin-brand-name">Admin Control</div>
        </div>

        {NAV.map(n => (
          <button key={n.id} className={`admin-nav-link ${tab === n.id ? 'on' : ''}`} onClick={() => setTab(n.id)}>
            {n.icon} {n.label}
          </button>
        ))}

        <div className="admin-spacer" />

        <a href="/" className="admin-nav-link" target="_blank" rel="noopener noreferrer">
          <IcHome /> <span>View Portfolio</span> <IcArrow />
        </a>
        <button className="admin-nav-link danger" onClick={handleLogout}>
          <IcLogout /> Logout
        </button>
      </aside>

      <main className="admin-main">
        {tab === 'works' && (
          <>
            <div className="admin-topbar">
              <div>
                <h1>Manage Projects</h1>
                <p>Filter, reorder with one-click arrows, or edit comprehensive case studies.</p>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => setTab('add')}>
                <IcPlus /> Add Project
              </button>
            </div>

            <div className="admin-stats">
              <div className="admin-stat">
                <div className="admin-stat-n">{total}</div>
                <div className="admin-stat-l">Total Projects</div>
              </div>
              <div className="admin-stat">
                <div className="admin-stat-n">{byCat('web')}</div>
                <div className="admin-stat-l">Websites</div>
              </div>
              <div className="admin-stat">
                <div className="admin-stat-n">{byCat('app')}</div>
                <div className="admin-stat-l">Web Apps</div>
              </div>
              <div className="admin-stat">
                <div className="admin-stat-n">{byCat('seo')}</div>
                <div className="admin-stat-l">SEO</div>
              </div>
              <div className="admin-stat">
                <div className="admin-stat-n">{byCat('mobile')}</div>
                <div className="admin-stat-l">Mobile Apps</div>
              </div>
            </div>

            <div className="admin-card">
              <h2>Projects Catalog &amp; Organization</h2>
              <p className="sub">Filter by category, search case studies, reorder priority, and paginate through all projects.</p>
              <ProjectsBoard
                works={works}
                onEdit={setEditWork}
                onDelete={handleDelete}
                onSaveOrder={handleSaveOrder}
              />
            </div>
          </>
        )}

        {tab === 'add' && (
          <>
            <div className="admin-topbar">
              <div>
                <h1>Add New Project</h1>
                <p>Upload screenshot and write a detailed case study.</p>
              </div>
            </div>
            <AddWorkForm onAdded={() => { load(); setTab('works') }} toast={toast} />
          </>
        )}

        {tab === 'services' && (
          <ServicesManager toast={toast} />
        )}

        {tab === 'experiences' && (
          <ExperiencesManager toast={toast} />
        )}

        {tab === 'credentials' && (
          <CredentialsManager toast={toast} />
        )}

        {tab === 'testimonials' && (
          <TestimonialsManager toast={toast} />
        )}

        {tab === 'whatsapp' && (
          <WhatsAppAlertsManager toast={toast} />
        )}

        {tab === 'settings' && (
          <>
            <div className="admin-topbar">
              <div>
                <h1>Portfolio &amp; Site Settings</h1>
                <p>Manage recruiter hiring status, CV uploads, portfolio defaults, visitor experience, and account security.</p>
              </div>
            </div>
            <SiteSettingsManager toast={toast} />
          </>
        )}
      </main>

      {editWork && (
        <EditModal
          work={editWork}
          onClose={() => setEditWork(null)}
          onSaved={load}
          toast={toast}
        />
      )}
    </div>
  )
}
