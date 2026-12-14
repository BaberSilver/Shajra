import { useTranslation } from 'react-i18next'
import { useSettingsStore, type Accent, type Language } from '../store/useSettingsStore'

const ACCENTS: Accent[] = ['green', 'blue', 'rose', 'amber']

export function Header() {
  const { t } = useTranslation()
  const { language, theme, accent, setLanguage, setTheme, setAccent } = useSettingsStore()

  return (
    <header className="header">
      <div>
        <h1>{t('app.title')}</h1>
        <p className="muted">{t('app.tagline')}</p>
      </div>

      <div className="header-controls">
        <label>
          <span className="visually-hidden">{t('nav.language')}</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
            <option value="en">English</option>
            <option value="ur">اردو</option>
          </select>
        </label>

        <div role="group" aria-label={t('nav.accent')} className="swatches">
          {ACCENTS.map((a) => (
            <button
              key={a}
              type="button"
              className={`swatch swatch-${a}`}
              aria-pressed={accent === a}
              aria-label={a}
              onClick={() => setAccent(a)}
            />
          ))}
        </div>

        <button type="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
          {theme === 'light' ? '🌙' : '☀️'}
          <span className="visually-hidden">{t('nav.theme')}</span>
        </button>
      </div>
    </header>
  )
}
