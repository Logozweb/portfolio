import { useEffect, useRef } from 'react'

export default function Hero3DCanvas({ className = '' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = (canvas.width = canvas.offsetWidth * 2)
    let height = (canvas.height = canvas.offsetHeight * 2)

    const onResize = () => {
      if (!canvas) return
      width = canvas.width = canvas.offsetWidth * 2
      height = canvas.height = canvas.offsetHeight * 2
    }
    window.addEventListener('resize', onResize)

    // 1. Generate 3D Icosahedron Vertices
    const phi = (1 + Math.sqrt(5)) / 2
    const baseVertices = [
      [-1,  phi, 0], [ 1,  phi, 0], [-1, -phi, 0], [ 1, -phi, 0],
      [ 0, -1,  phi], [ 0,  1,  phi], [ 0, -1, -phi], [ 0,  1, -phi],
      [ phi, 0, -1], [ phi, 0,  1], [-phi, 0, -1], [-phi, 0,  1]
    ]

    // Normalize and scale
    const radius = 170
    const icosaVertices = baseVertices.map(([x, y, z]) => {
      const len = Math.sqrt(x * x + y * y + z * z)
      return [(x / len) * radius, (y / len) * radius, (z / len) * radius]
    })

    // Edges connecting vertices
    const edges = [
      [0,11],[0,5],[0,1],[0,7],[0,10],
      [1,5],[1,9],[1,8],[1,7],
      [2,11],[2,4],[2,3],[2,6],[2,10],
      [3,9],[3,4],[3,8],[3,6],
      [4,5],[4,9],[4,11],
      [5,9],[5,11],
      [6,7],[6,8],[6,10],
      [7,8],[7,10],
      [8,9],[10,11]
    ]

    // 2. Generate 3D Floating Particles
    const particleCount = 90
    const particles = []
    for (let i = 0; i < particleCount; i++) {
      const r = 180 + Math.random() * 220
      const theta = Math.random() * Math.PI * 2
      const phiAngle = Math.acos(2 * Math.random() - 1)
      particles.push({
        x: r * Math.sin(phiAngle) * Math.cos(theta),
        y: r * Math.sin(phiAngle) * Math.sin(theta),
        z: r * Math.cos(phiAngle),
        size: 1.5 + Math.random() * 2,
        color: Math.random() > 0.5 ? '#00e5ff' : '#9b6dff',
        pulse: Math.random() * Math.PI * 2
      })
    }

    // 3. Mouse Interaction State
    let mouse = { x: 0, y: 0 }
    let targetAngle = { x: 0, y: 0 }
    let angle = { x: 0.2, y: 0.3 }

    const onMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect()
      const mx = (e.clientX - rect.left) / rect.width - 0.5
      const my = (e.clientY - rect.top) / rect.height - 0.5
      targetAngle.x = my * 0.8
      targetAngle.y = mx * 1.0
    }
    window.addEventListener('mousemove', onMouseMove, { passive: true })

    // 4. Visibility observer to pause RAF when out of viewport
    let isVisible = true
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting
    }, { threshold: 0.05 })
    observer.observe(canvas)

    // 5. Projection & Render Loop
    let animId
    const fov = 650

    const project = (x, y, z, cx, cy) => {
      const scale = fov / (fov + z + 500)
      return {
        x: cx + x * scale,
        y: cy + y * scale,
        scale,
        z
      }
    }

    const rotatePoint = (x, y, z, ax, ay) => {
      // Rotate around Y
      const cosY = Math.cos(ay)
      const sinY = Math.sin(ay)
      const x1 = x * cosY - z * sinY
      const z1 = z * cosY + x * sinY

      // Rotate around X
      const cosX = Math.cos(ax)
      const sinX = Math.sin(ax)
      const y2 = y * cosX - z1 * sinX
      const z2 = z1 * cosX + y * sinX

      return [x1, y2, z2]
    }

    const render = (time) => {
      animId = requestAnimationFrame(render)
      if (!isVisible) return

      ctx.clearRect(0, 0, width, height)

      const cx = width / 2
      const cy = height / 2

      // Smooth damping toward mouse
      angle.x += (targetAngle.x - angle.x) * 0.04
      angle.y += (targetAngle.y - angle.y) * 0.04

      const autoY = time * 0.0004
      const autoX = time * 0.0002

      const curAngleX = angle.x + autoX
      const curAngleY = angle.y + autoY

      // Render 3D Floating Particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        p.pulse += 0.02
        const [rx, ry, rz] = rotatePoint(p.x, p.y, p.z, curAngleX * 0.6, curAngleY * 0.6)
        const proj = project(rx, ry, rz, cx, cy)

        const alpha = Math.max(0.15, (0.5 + Math.sin(p.pulse) * 0.3) * (proj.scale * 1.2))
        ctx.fillStyle = p.color
        ctx.globalAlpha = Math.min(alpha, 0.8)
        ctx.beginPath()
        ctx.arc(proj.x, proj.y, p.size * proj.scale, 0, Math.PI * 2)
        ctx.fill()
      }

      // Project Icosahedron Vertices
      const projectedVertices = icosaVertices.map(([vx, vy, vz]) => {
        const [rx, ry, rz] = rotatePoint(vx, vy, vz, curAngleX, curAngleY)
        return project(rx, ry, rz, cx, cy)
      })

      // Draw Outer Orbital Rings
      ctx.lineWidth = 1.2
      ctx.strokeStyle = 'rgba(155, 109, 255, 0.28)'
      ctx.globalAlpha = 0.5
      ctx.beginPath()
      for (let a = 0; a <= Math.PI * 2; a += 0.1) {
        const ox = Math.cos(a) * (radius * 1.35)
        const oz = Math.sin(a) * (radius * 1.35)
        const [rx, ry, rz] = rotatePoint(ox, Math.sin(a * 2) * 20, oz, curAngleX * 1.2, curAngleY * 1.2)
        const pt = project(rx, ry, rz, cx, cy)
        if (a === 0) ctx.moveTo(pt.x, pt.y)
        else ctx.lineTo(pt.x, pt.y)
      }
      ctx.closePath()
      ctx.stroke()

      // Draw Icosahedron Edges with glowing gradient
      ctx.lineWidth = 1.5
      for (let i = 0; i < edges.length; i++) {
        const [i1, i2] = edges[i]
        const p1 = projectedVertices[i1]
        const p2 = projectedVertices[i2]

        // Depth alpha: items in front are brighter
        const avgZ = (p1.z + p2.z) / 2
        const edgeAlpha = Math.min(0.9, Math.max(0.12, (avgZ + radius) / (radius * 2) * 0.8))

        const grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y)
        grad.addColorStop(0, `rgba(0, 229, 255, ${edgeAlpha})`)
        grad.addColorStop(1, `rgba(155, 109, 255, ${edgeAlpha})`)

        ctx.strokeStyle = grad
        ctx.globalAlpha = edgeAlpha
        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.stroke()
      }

      // Draw Glowing Vertex Nodes
      for (let i = 0; i < projectedVertices.length; i++) {
        const pt = projectedVertices[i]
        const nodeAlpha = Math.min(1, Math.max(0.2, (pt.z + radius) / (radius * 2)))

        ctx.fillStyle = '#00e5ff'
        ctx.globalAlpha = nodeAlpha
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 3 * pt.scale, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.globalAlpha = 1
    }

    animId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('mousemove', onMouseMove)
      observer.disconnect()
    }
  }, [])

  return (
    <div
      className={`hero-3d-canvas-wrapper ${className}`}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden'
      }}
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
