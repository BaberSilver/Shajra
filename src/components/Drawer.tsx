import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

export interface DrawerTab<Id extends string> {
  id: Id
  label: string
}

interface DrawerProps<Id extends string> {
  open: boolean
  onClose: () => void
  tabs: DrawerTab<Id>[]
  active: Id
  onTab: (id: Id) => void
  children: ReactNode
}

/** Side drawer on wide screens, bottom sheet on phones. Closed content is inert. */
export function Drawer<Id extends string>({ open, onClose, tabs, active, onTab, children }: DrawerProps<Id>) {
  const { t } = useTranslation()
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeButton.current?.focus()
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const onTabKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    const rtl = document.documentElement.dir === 'rtl'
    const step = e.key === 'ArrowRight' ? (rtl ? -1 : 1) : e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0
    if (!step) return
    e.preventDefault()
    const index = tabs.findIndex((tab) => tab.id === active)
    const next = tabs[(index + step + tabs.length) % tabs.length]
    onTab(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }

  return (
    <aside id="drawer" className="drawer" data-open={open} inert={!open}>
      <button ref={closeButton} type="button" className="quiet drawer-close" onClick={onClose}>
        {t('nav.close')}
      </button>

      <div className="tabs" role="tablist" onKeyDown={onTabKeys}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={tab.id === active}
            aria-controls="drawer-panel"
            tabIndex={tab.id === active ? 0 : -1}
            onClick={() => onTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div id="drawer-panel" role="tabpanel" aria-labelledby={`tab-${active}`}>
        {children}
      </div>
    </aside>
  )
}
