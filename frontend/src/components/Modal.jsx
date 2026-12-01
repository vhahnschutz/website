import { useEffect, useRef } from 'react'
import Icon from './Icon'

const focusable =
  'a[href], button:not(:disabled), input:not(:disabled):not([tabindex="-1"]), select:not(:disabled), textarea:not(:disabled), iframe'

// Fenêtre accessible : Échap, clic à côté, focus gardé à l'intérieur puis rendu.
// Un <dialog> natif bloquerait la vérification hCaptcha, affichée hors fenêtre.
function Modal({
  children,
  className = 'modal',
  closeLabel = 'Fermer',
  onClose,
  role = 'dialog',
  ...labels
}) {
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previousFocus = document.activeElement
    const panel = panelRef.current
    panel.focus({ preventScroll: true })
    document.body.classList.add('has-modal')

    const onKeyDown = (event) => {
      // Seule la fenêtre du dessus réagit.
      const panels = document.querySelectorAll('[aria-modal="true"]')
      if (panels[panels.length - 1] !== panel) {
        return
      }

      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }

      if (event.key !== 'Tab' || !panel.contains(document.activeElement)) {
        return
      }

      const items = [...panel.querySelectorAll(focusable)]
      const first = items[0]
      const last = items[items.length - 1]

      if (event.shiftKey && [first, panel].includes(document.activeElement)) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      // La fenêtre fermée est déjà retirée du DOM : on compte les restantes.
      if (document.querySelectorAll('[aria-modal="true"]').length === 0) {
        document.body.classList.remove('has-modal')
      }
      previousFocus?.focus?.()
    }
  }, [])

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <section
        ref={panelRef}
        className={className}
        role={role}
        aria-modal="true"
        tabIndex="-1"
        {...labels}
      >
        {children}
        <button
          type="button"
          className="icon-btn modal-close"
          aria-label={closeLabel}
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </section>
    </div>
  )
}

export default Modal
