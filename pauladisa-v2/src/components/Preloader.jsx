import { useState, useEffect, useRef } from 'react'

const WORDS = [
  'Bawo ni o',    // Yoruba (First welcome greeting)
  'Hello',        // English
  'Bonjour',      // French
  'Ciao',         // Italian
  'Olà',          // Portuguese
  'やあ',          // Japanese
  'Hallå',        // Swedish
  'Guten Tag',    // German
  'Hallo',        // Dutch
  'Welcome'
]

export default function Preloader({ onComplete, mode = 'on' }) {
  const words = mode === 'fast' ? ['Hello', 'Welcome'] : WORDS
  const [index, setIndex] = useState(0)
  const [dimension, setDimension] = useState({ width: 0, height: 0 })
  const [exiting, setExiting] = useState(false)
  const [done, setDone] = useState(mode === 'off')
  const pathRef = useRef(null)

  useEffect(() => {
    if (mode === 'off') {
      setDone(true)
      if (onComplete) onComplete()
    }
  }, [mode, onComplete])

  // Track window dimensions for the SVG curve
  useEffect(() => {
    const updateDim = () => {
      setDimension({
        width: window.innerWidth,
        height: window.innerHeight
      })
    }
    updateDim()
    window.addEventListener('resize', updateDim)
    return () => window.removeEventListener('resize', updateDim)
  }, [])

  // Words cycling animation with comfortable reading speed for mobile & desktop
  useEffect(() => {
    if (mode === 'off') return
    if (index >= words.length - 1) {
      // Allow user to comfortably view final word ("Welcome") before exit curve
      const timeout = setTimeout(() => {
        setExiting(true)
      }, mode === 'fast' ? 220 : 600)
      return () => clearTimeout(timeout)
    }

    // Give first Yoruba greeting ("Bawo ni o") 0.8s (800ms) as requested,
    // and subsequent greetings retain their 300ms speed
    const duration = mode === 'fast' ? 180 : (index === 0 ? 800 : 300)

    const interval = setTimeout(() => {
      setIndex(prev => prev + 1)
    }, duration)

    return () => clearTimeout(interval)
  }, [index, mode, words.length])

  // Animate SVG curve when exiting
  useEffect(() => {
    if (!exiting || !dimension.width) return

    const { width, height } = dimension
    const startTime = performance.now()
    const duration = mode === 'fast' ? 420 : 800 // exit transition

    let animId
    const step = (now) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)

      // Dennis Snellenberg signature smooth cubic-bezier easing [0.76, 0, 0.24, 1]
      const ease = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2

      // Curve starts bulged downwards (+300px) and flattens to 0
      const curveY = (1 - ease) * 300
      const d = `M0 0 L${width} 0 L${width} ${height} Q${width / 2} ${height + curveY} 0 ${height} Z`

      if (pathRef.current) {
        pathRef.current.setAttribute('d', d)
      }

      if (progress < 1) {
        animId = requestAnimationFrame(step)
      } else {
        setDone(true)
        if (onComplete) onComplete()
      }
    }

    animId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(animId)
  }, [exiting, dimension, onComplete, mode])

  if (done) return null

  const { width, height } = dimension
  const initialCurve = `M0 0 L${width} 0 L${width} ${height} Q${width / 2} ${height + 300} 0 ${height} Z`

  return (
    <aside
      className={`ds-preloader-container ${exiting ? 'exiting' : ''}`}
      aria-label="Loading portfolio"
      aria-live="polite"
    >
      <div className="ds-preloader-content">
        <span className="ds-preloader-dot" />
        <p className="ds-preloader-text">{WORDS[index]}</p>
      </div>

      {width > 0 && (
        <svg className="ds-preloader-curve" viewBox={`0 0 ${width} ${height + 300}`} preserveAspectRatio="none">
          <path ref={pathRef} d={initialCurve} fill="#141516" />
        </svg>
      )}
    </aside>
  )
}
