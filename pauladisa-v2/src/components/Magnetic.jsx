import { useRef, useState, useEffect } from 'react'

export default function Magnetic({ children, strength = 0.35, className = '', style = {}, onClick }) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })

  const handleMouseMove = (e) => {
    const el = ref.current
    if (!el) return

    const { left, top, width, height } = el.getBoundingClientRect()
    const centerX = left + width / 2
    const centerY = top + height / 2

    const dx = e.clientX - centerX
    const dy = e.clientY - centerY

    setPos({
      x: dx * strength,
      y: dy * strength,
    })
  }

  const handleMouseLeave = () => {
    setPos({ x: 0, y: 0 })
  }

  return (
    <div
      ref={ref}
      className={`magnetic-wrap ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        display: 'inline-block',
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        transition: pos.x === 0 && pos.y === 0 ? 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)' : 'transform 0.1s ease-out',
        willChange: 'transform',
        ...style
      }}
    >
      {children}
    </div>
  )
}
