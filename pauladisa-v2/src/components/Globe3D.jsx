import { useEffect, useRef } from 'react'

/**
 * Dennis Snellenberg Luxury 3D Spinning Globe
 * Ultra-crisp vector-canvas wireframe globe with latitude parallels,
 * rotating longitude meridians, atmospheric depth, and a pulsating Lagos, Nigeria marker.
 * Crystal clear at 44x44 and scalable to any viewport size.
 */
export default function Globe3D({ className = '', style = {} }) {
  const canvasRef = useRef(null)
  const animRef = useRef(null)
  const isDragging = useRef(false)
  const lastMouseX = useRef(0)
  const rotationAngle = useRef(0)
  const rotationSpeed = useRef(0.007)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let width = canvas.clientWidth || 44
    let height = canvas.clientHeight || 44

    const resize = () => {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      width = rect.width || canvas.clientWidth || 44
      height = rect.height || canvas.clientHeight || 44
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }

    resize()
    window.addEventListener('resize', resize)

    let pulsePhase = 0

    const render = () => {
      if (!canvas || !ctx) return

      // Rotate with drag inertia
      if (!isDragging.current) {
        rotationAngle.current += rotationSpeed.current
        // Smoothly return speed to baseline
        if (Math.abs(rotationSpeed.current - 0.007) > 0.0001) {
          rotationSpeed.current += (0.007 - rotationSpeed.current) * 0.03
        }
      }

      pulsePhase += 0.05
      const angle = rotationAngle.current

      const w = canvas.width
      const h = canvas.height
      const cx = w / 2
      const cy = h / 2
      const radius = (Math.min(w, h) / 2) * 0.82

      ctx.clearRect(0, 0, w, h)

      // Detect theme from DOM
      const isLight = document.documentElement.getAttribute('data-theme') === 'light'

      // Sphere base fill
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.35,
        cy - radius * 0.35,
        radius * 0.1,
        cx,
        cy,
        radius
      )
      if (isLight) {
        sphereGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
        sphereGrad.addColorStop(0.7, 'rgba(230, 235, 248, 0.75)')
        sphereGrad.addColorStop(1, 'rgba(200, 210, 230, 0.5)')
      } else {
        sphereGrad.addColorStop(0, 'rgba(16, 24, 40, 0.85)')
        sphereGrad.addColorStop(0.7, 'rgba(8, 12, 22, 0.92)')
        sphereGrad.addColorStop(1, 'rgba(4, 6, 12, 0.98)')
      }
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.fillStyle = sphereGrad
      ctx.fill()

      // Atmospheric outer glow / rim ring
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.strokeStyle = isLight
        ? 'rgba(0, 100, 220, 0.35)'
        : 'rgba(0, 229, 255, 0.45)'
      ctx.lineWidth = 1.6 * dpr
      ctx.stroke()

      // Outer soft glow aura
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, radius + 2 * dpr, 0, Math.PI * 2)
      ctx.strokeStyle = isLight
        ? 'rgba(0, 140, 255, 0.15)'
        : 'rgba(0, 229, 255, 0.2)'
      ctx.lineWidth = 2.5 * dpr
      ctx.stroke()
      ctx.restore()

      // Clip subsequent wireframe lines inside the sphere
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, radius - 0.5 * dpr, 0, Math.PI * 2)
      ctx.clip()

      // Wireframe line color
      const wireColor = isLight
        ? 'rgba(40, 60, 100, 0.28)'
        : 'rgba(0, 229, 255, 0.25)'
      const wireColorMajor = isLight
        ? 'rgba(30, 50, 90, 0.45)'
        : 'rgba(0, 229, 255, 0.4)'

      ctx.lineWidth = 1 * dpr

      // 1. Latitude parallels (fixed elliptical arcs representing tropics & equator)
      const parallels = [0, 0.38, -0.38, 0.68, -0.68]
      parallels.forEach((offsetRatio, idx) => {
        const yOffset = cy + radius * offsetRatio
        const rAtLat = Math.sqrt(Math.max(0, radius * radius - Math.pow(radius * offsetRatio, 2)))
        const bMinor = rAtLat * 0.22 // Perspective tilt of ~12.5 deg

        ctx.beginPath()
        ctx.ellipse(cx, yOffset, rAtLat, bMinor, 0, 0, Math.PI * 2)
        ctx.strokeStyle = idx === 0 ? wireColorMajor : wireColor
        ctx.lineWidth = (idx === 0 ? 1.2 : 0.85) * dpr
        ctx.stroke()
      })

      // 2. Longitude meridians (rotating smoothly in 3D around vertical axis)
      const numMeridians = 8
      for (let i = 0; i < numMeridians; i++) {
        const meridianAngle = angle + (i * Math.PI) / numMeridians
        const cosA = Math.cos(meridianAngle)
        const sinA = Math.sin(meridianAngle)

        // Only draw or emphasize the front-facing curvature
        const radiusX = Math.abs(cosA) * radius

        ctx.beginPath()
        ctx.ellipse(cx, cy, radiusX, radius, 0, 0, Math.PI * 2)
        // Back-facing meridians are slightly fainter
        ctx.strokeStyle = sinA >= 0 ? wireColorMajor : wireColor
        ctx.lineWidth = (sinA >= 0 ? 1.1 : 0.75) * dpr
        ctx.stroke()
      }

      // 3. Lagos, Nigeria Location Pin (Lat: 6.52° N, Lon: 3.38° E)
      // Convert to 3D Cartesian on rotating sphere
      const latRad = (6.52 * Math.PI) / 180
      const lonRad = (3.38 * Math.PI) / 180 + angle
      const pinX = cx + radius * Math.cos(latRad) * Math.sin(lonRad)
      const pinY = cy - radius * Math.sin(latRad) * 0.95
      const pinZ = Math.cos(latRad) * Math.cos(lonRad) // Depth: > 0 means facing camera

      if (pinZ > 0) {
        // Shading intensity based on camera angle
        const alpha = Math.min(1, Math.max(0.2, pinZ))

        // Pulsing radar ripple
        const pulseR = (3 + (Math.sin(pulsePhase) * 0.5 + 0.5) * 4) * dpr
        ctx.beginPath()
        ctx.arc(pinX, pinY, pulseR, 0, Math.PI * 2)
        ctx.strokeStyle = isLight
          ? `rgba(0, 160, 240, ${0.7 * alpha})`
          : `rgba(0, 240, 255, ${0.7 * alpha})`
        ctx.lineWidth = 1.2 * dpr
        ctx.stroke()

        // Solid luminous beacon center
        ctx.beginPath()
        ctx.arc(pinX, pinY, 2.4 * dpr, 0, Math.PI * 2)
        ctx.fillStyle = isLight
          ? `rgba(0, 120, 255, ${alpha})`
          : `rgba(0, 255, 230, ${alpha})`
        ctx.fill()
      }

      ctx.restore() // Restore clipping

      animRef.current = requestAnimationFrame(render)
    }

    render()

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current)
      window.removeEventListener('resize', resize)
    }
  }, [])

  // Interactive drag-to-spin handlers
  const handlePointerDown = (e) => {
    isDragging.current = true
    lastMouseX.current = e.clientX || (e.touches && e.touches[0]?.clientX) || 0
  }

  const handlePointerMove = (e) => {
    if (!isDragging.current) return
    const currentX = e.clientX || (e.touches && e.touches[0]?.clientX) || 0
    const deltaX = currentX - lastMouseX.current
    lastMouseX.current = currentX
    rotationAngle.current += deltaX * 0.015
    rotationSpeed.current = deltaX * 0.015
  }

  const handlePointerUp = () => {
    isDragging.current = false
  }

  return (
    <div
      className={`globe-3d-wrap ${className}`}
      style={{
        width: '100%',
        height: '100%',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        cursor: 'grab',
        userSelect: 'none',
        ...style
      }}
      onMouseDown={handlePointerDown}
      onMouseMove={handlePointerMove}
      onMouseUp={handlePointerUp}
      onMouseLeave={handlePointerUp}
      onTouchStart={handlePointerDown}
      onTouchMove={handlePointerMove}
      onTouchEnd={handlePointerUp}
      title="Spinning Globe — Lagos, Nigeria (GMT+1)"
    >
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block'
        }}
      />
    </div>
  )
}
