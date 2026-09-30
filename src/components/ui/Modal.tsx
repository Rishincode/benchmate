import clsx from 'clsx'
import { X } from '@phosphor-icons/react'
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from './Button'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
  footerSplit?: boolean
  wide?: boolean
  /**
   * Selector for the element to focus when opened. Without it the dialog itself
   * takes focus — most dialogs are tap-first, so we don't pop up a keyboard.
   */
  initialFocus?: string
}

let openCount = 0

export function Modal({ open, onClose, title, subtitle, children, footer, footerSplit, wide, initialFocus }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const onCloseRef = useRef(onClose)
  useLayoutEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    openCount += 1
    document.body.style.overflow = 'hidden'

    const el = panel.current
    // On touch screens never jump into a text field: the keyboard would cover the options.
    const touch = window.matchMedia?.('(pointer: coarse)').matches
    const wanted = initialFocus && el?.querySelector<HTMLElement>(initialFocus)
    const isTextField = wanted instanceof HTMLInputElement || wanted instanceof HTMLTextAreaElement
    const target = (wanted && !(touch && isTextField) ? wanted : null) || el
    window.setTimeout(() => target?.focus({ preventScroll: true }), 30)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCloseRef.current()
      }
      if (e.key === 'Tab' && el) {
        // Keep keyboard focus inside the dialog.
        const items = el.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
        )
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      openCount -= 1
      if (openCount === 0) document.body.style.overflow = ''
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [open, initialFocus])

  if (!open) return null

  return createPortal(
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={clsx('modal', wide && 'modal--wide')}
      >
        <div className="modal__head">
          <div>
            <h2 id={titleId} className="modal__title">
              {title}
            </h2>
            {subtitle && <p className="modal__sub">{subtitle}</p>}
          </div>
          <IconButton label="Close" onClick={onClose}>
            <X size={18} weight="bold" />
          </IconButton>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className={clsx('modal__foot', footerSplit && 'modal__foot--split')}>{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = 'Delete',
  danger = true,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  body: ReactNode
  confirmLabel?: string
  danger?: boolean
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      initialFocus="[data-autofocus]"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            data-autofocus
            className={clsx('btn', danger ? 'btn--danger-solid' : 'btn--primary')}
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="soft">{body}</div>
    </Modal>
  )
}
