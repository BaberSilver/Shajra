import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AppearancePanel } from './AppearancePanel'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSettingsStore } from '../store/useSettingsStore'

interface HeaderProps {
  menuOpen: boolean
  onMenu: () => void
  onHelp: () => void
}

export function Header({ menuOpen, onMenu, onHelp }: HeaderProps) {
  const { t } = useTranslation()
  const { language, theme, setLanguage, setTheme } = useSettingsStore()
  const { history, undo } = useFamilyStore()
  const nextLanguage = language === 'en' ? 'ur' : 'en'
  const [paletteOpen, setPaletteOpen] = useState(false)
  const paletteRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!paletteOpen) return

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !paletteRef.current?.contains(event.target)
      ) {
        setPaletteOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setPaletteOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [paletteOpen])

  return (
    <header className="header">
      <h1 className="brand">{t('app.title')}</h1>

      <div className="header-controls">
        <button
          type="button"
          className="quiet"
          lang={nextLanguage}
          onClick={() => setLanguage(nextLanguage)}
        >
          {nextLanguage === 'ur' ? 'اردو' : 'English'}
        </button>

        <button type="button" className="quiet desk-only" aria-label={t('shortcuts.title')} title={t('shortcuts.title')} onClick={onHelp}>
          <span aria-hidden="true">⌨</span>
        </button>

        <button
          type="button"
          className="quiet"
          aria-label={t('nav.undo')}
          title={t('nav.undo')}
          disabled={history.length === 0}
          onClick={() => void undo()}
        >
          <span aria-hidden="true">↶</span>
        </button>

        <div className="palette" ref={paletteRef}>
          <button
            type="button"
            className="quiet"
            aria-label={t('nav.appearance')}
            aria-expanded={paletteOpen}
            aria-controls="palette-popover"
            onClick={() => setPaletteOpen((open) => !open)}
          >
            <span aria-hidden="true">🎨︎</span>
          </button>
          {paletteOpen && (
            <div id="palette-popover" className="popover">
              <AppearancePanel />
            </div>
          )}
        </div>

        <button
          type="button"
          className="quiet"
          aria-label={t('nav.theme')}
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        >
          <span aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span>
        </button>

        <button
          type="button"
          className="primary"
          aria-expanded={menuOpen}
          aria-controls="drawer"
          onClick={onMenu}
        >
          {t('nav.menu')}
        </button>
      </div>
    </header>
  )
}
