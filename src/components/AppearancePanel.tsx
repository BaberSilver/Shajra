import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import { TINTS, useSettingsStore, type Accent, type Tint } from '../store/useSettingsStore'

const ACCENTS: Accent[] = ['blue', 'green', 'rose', 'amber']

interface TintPickerProps {
  label: string
  value: Tint
  onChange: (tint: Tint) => void
}

function TintPicker({ label, value, onChange }: TintPickerProps) {
  const { t } = useTranslation()
  return (
    <div role="group" aria-label={label}>
      <p className="note">{label}</p>
      <div className="swatches">
        {TINTS.map((tint) => (
          <button
            key={tint}
            type="button"
            className="swatch swatch-tint"
            style={{ '--tint': `var(--tint-${tint})` } as React.CSSProperties}
            aria-pressed={value === tint}
            aria-label={t(`tints.${tint}`)}
            onClick={() => onChange(tint)}
          />
        ))}
      </div>
    </div>
  )
}

export function AppearancePanel() {
  const { t } = useTranslation()
  const { accent, setAccent, maleTint, femaleTint, setMaleTint, setFemaleTint } = useSettingsStore()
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
      <TintPicker label={t('nav.maleColour')} value={maleTint} onChange={setMaleTint} />
      <TintPicker label={t('nav.femaleColour')} value={femaleTint} onChange={setFemaleTint} />

      <h2 className="panel-sub">{t('tree.title')}</h2>
      <p className="note">{t('tree.hint')}</p>
      <button type="button" disabled={!hasMoved} onClick={resetPositions}>
        {t('tree.reset')}
      </button>
    </section>
  )
}
