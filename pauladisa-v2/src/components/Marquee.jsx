import { useEffect, useRef } from 'react'

export default function Marquee({ text = 'Paul Adisa — Freelance Developer — ', speed = 1.0 }) {
  const firstText = useRef(null)
  const secondText = useRef(null)
  const xPercent = useRef(0)
  const direction = useRef(-1)
  const scrollBoost = useRef(1)

  useEffect(() => {
    let animId
    let lastScroll = window.scrollY

    const onScroll = () => {
      const currentScroll = window.scrollY
      const delta = Math.abs(currentScroll - lastScroll)
      direction.current = currentScroll > lastScroll ? -1 : 1
      // Gentle acceleration on scroll
      scrollBoost.current = Math.min(1 + delta * 0.02, 2.5)
      lastScroll = currentScroll
    }

    window.addEventListener('scroll', onScroll, { passive: true })

    const animate = () => {
      if (xPercent.current <= -100) {
        xPercent.current = 0
      }
      if (xPercent.current > 0) {
        xPercent.current = -100
      }

      if (firstText.current && secondText.current) {
        firstText.current.style.transform = `translate3d(${xPercent.current}%, 0, 0)`
        secondText.current.style.transform = `translate3d(${xPercent.current}%, 0, 0)`
      }

      // Smooth decay of scroll acceleration back to 1
      scrollBoost.current += (1 - scrollBoost.current) * 0.04

      // Serene, slow Dennis Snellenberg pace (0.014 per frame)
      xPercent.current += 0.014 * speed * direction.current * scrollBoost.current
      animId = requestAnimationFrame(animate)
    }

    animId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('scroll', onScroll)
    }
  }, [speed])

  return (
    <div className="ds-marquee-container" aria-hidden="true">
      <div className="ds-marquee-track">
        <span ref={firstText} className="ds-marquee-text">
          {text} {text}
        </span>
        <span ref={secondText} className="ds-marquee-text">
          {text} {text}
        </span>
      </div>
    </div>
  )
}
