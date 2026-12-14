import { useEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface DrawerProps {
  open: boolean
  onClose: () => void
  children: ReactNode
}

/** Side drawer on wide screens, bottom sheet on phones. Closed content is inert. */
export function Drawer({ open, onClose, children }: DrawerProps) {
  const { t } = useTranslation()
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeButton.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <aside id="drawer" className="drawer" data-open={open} inert={!open}>
      <button ref={closeButton} type="button" className="quiet drawer-close" onClick={onClose}>
        {t('nav.close')}
      </button>
      {children}
    </aside>
  )
}
