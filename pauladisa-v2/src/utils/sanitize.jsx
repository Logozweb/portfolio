import { useEffect, useRef } from 'react'

let domPurifyPromise

function loadDOMPurify() {
  domPurifyPromise ??= import('dompurify').then((mod) => mod.default ?? mod)
  return domPurifyPromise
}

const ALLOWED_ELEMENTS = [
  'p', 'br', 'b', 'i', 'strong', 'em', 'u', 's',
  'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4',
  'blockquote', 'code', 'pre', 'a', 'img', 'span', 'div'
]
const ALLOWED_ATTRIBUTES = ['class', 'href', 'target', 'rel', 'src', 'alt']

export async function safeSetHTML(el, html) {
  if (!el) return
  const raw = typeof html === 'string' ? html : ''
  if ('setHTML' in Element.prototype) {
    el.setHTML(raw, {
      sanitizer: {
        elements: ALLOWED_ELEMENTS,
        attributes: ALLOWED_ATTRIBUTES,
      },
    })
  } else {
    const DOMPurify = await loadDOMPurify()
    el.innerHTML = DOMPurify.sanitize(raw, {
      ALLOWED_TAGS: [...ALLOWED_ELEMENTS, '#text'],
      ALLOWED_ATTR: ALLOWED_ATTRIBUTES,
      ALLOW_ARIA_ATTR: false,
      ALLOW_DATA_ATTR: false,
      KEEP_CONTENT: false,
    })
  }
}

export function SafeHtml({ html, className }) {
  const ref = useRef(null)

  useEffect(() => {
    let active = true
    if (ref.current && active) {
      safeSetHTML(ref.current, html)
    }
    return () => { active = false }
  }, [html])

  return <div ref={ref} className={className} />
}
