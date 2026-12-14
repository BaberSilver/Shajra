import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSettingsStore, type Accent } from '../store/useSettingsStore'

const ACCENTS: Accent[] = ['blue', 'green', 'rose', 'amber']

export function AppearancePanel() {
  const { t } = useTranslation()
  const { accent, setAccent } = useSettingsStore()
  const { people, resetPositions } = useFamilyStore()
  const hasMoved = people.some((p) => p.x !== undefined)

  return (
    <section className="panel">
      <h2>{t('nav.appearance')}</h2>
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

      <h2 className="panel-sub">{t('tree.title')}</h2>
      <p className="note">{t('tree.hint')}</p>
      <button type="button" disabled={!hasMoved} onClick={resetPositions}>
        {t('tree.reset')}
      </button>
    </section>
  )
}
