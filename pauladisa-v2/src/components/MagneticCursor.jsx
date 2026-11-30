import { useEffect, useState, useRef } from 'react'

export default function MagneticCursor() {
  const [enabled, setEnabled] = useState(false)
  const cursorDotRef = useRef(null)
  const cursorRingRef = useRef(null)

  const pos = useRef({ x: -100, y: -100 })
  const ringPos = useRef({ x: -100, y: -100 })
  const isHovered = useRef(false)

  useEffect(() => {
    // Only enable on desktop pointer devices
    if (typeof window === 'undefined') return
    const isPointerFine = window.matchMedia('(pointer: fine)').matches
    if (!isPointerFine) return

    setEnabled(true)

    const onMouseMove = (e) => {
      pos.current = { x: e.clientX, y: e.clientY }

      // Check if hovering over clickable elements
      const target = e.target
      const clickable = target.closest('a, button, input, select, textarea, .ds-project-row, .ds-circular-btn, .ds-pill-btn, .ds-magnetic-btn, .ds-filter-pill, .ds-circular-arrow-btn, .ds-view-btn, .ai-launcher-btn, .chip')
      isHovered.current = !!clickable
    }

    window.addEventListener('mousemove', onMouseMove, { passive: true })

    let animId
    const render = () => {
      // Direct update for inner dot
      if (cursorDotRef.current) {
        cursorDotRef.current.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`
      }

      // Smooth lerp for outer ring
      ringPos.current.x += (pos.current.x - ringPos.current.x) * 0.16
      ringPos.current.y += (pos.current.y - ringPos.current.y) * 0.16

      if (cursorRingRef.current) {
        const scale = isHovered.current ? 1.75 : 1
        cursorRingRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0) scale(${scale})`
        cursorRingRef.current.classList.toggle('cursor-hover', isHovered.current)
      }

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      cancelAnimationFrame(animId)
    }
  }, [])

  if (!enabled) return null

  return (
    <>
      <div ref={cursorDotRef} className="magnetic-cursor-dot" />
      <div ref={cursorRingRef} className="magnetic-cursor-ring" />
    </>
  )
}
