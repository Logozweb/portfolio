import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

/**
 * Accessible native <dialog> modal wrapper rendered via Portal to document.body
 * so it is never affected by parent content-visibility or transform contexts.
 */
export default function NativeModal({ open, onClose, labelledBy, className = 'modal-large ds-native-dialog', children }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) {
        dialog.showModal()
      }
      dialog.scrollTop = 0
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  // Fallback light-dismiss for browsers without native closedby support (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || !open || 'closedBy' in HTMLDialogElement.prototype) return

    const outside = (e) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }

    let pressedOutside = false
    const onPointerDown = (e) => { pressedOutside = outside(e) }
    const onPointerUp = (e) => {
      if (pressedOutside && outside(e) && dialog.open) {
        dialog.close()
      }
      pressedOutside = false
    }

    dialog.addEventListener('pointerdown', onPointerDown)
    dialog.addEventListener('pointerup', onPointerUp)
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown)
      dialog.removeEventListener('pointerup', onPointerUp)
    }
  }, [open])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <dialog
      ref={dialogRef}
      className={className}
      closedby="any"
      aria-labelledby={labelledBy}
      data-lenis-prevent="true"
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = ''
        onClose?.()
      }}
    >
      {children}
    </dialog>,
    document.body
  )
}
