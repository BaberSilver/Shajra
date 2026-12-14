import { useTranslation } from 'react-i18next'
import { useSettingsStore } from '../store/useSettingsStore'

interface HeaderProps {
  menuOpen: boolean
  onMenu: () => void
}

export function Header({ menuOpen, onMenu }: HeaderProps) {
  const { t } = useTranslation()
  const { language, theme, setLanguage, setTheme } = useSettingsStore()
  const nextLanguage = language === 'en' ? 'ur' : 'en'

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
