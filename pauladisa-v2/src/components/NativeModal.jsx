import { useEffect, useRef } from 'react'

/**
 * Accessible native <dialog> modal wrapper using showModal(), closedby="any"
 * with Safari pointer-bounds light-dismiss fallback, and CSS overscroll containment.
 */
export default function NativeModal({ open, onClose, labelledBy, className = 'modal-large ds-native-dialog', children }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  // Fallback light-dismiss for browsers without native closedby support (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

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

  if (!open) return null

  return (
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
    </dialog>
  )
}
