import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSettingsStore } from '../store/useSettingsStore'

interface GuideProps {
  onOpen: (tab: 'add' | 'connect') => void
}

/**
 * A one-line "what to do next" for newcomers. It is worked out from the data
 * (nothing is stored except that the last tip was seen), so it disappears by
 * itself as the tree fills in.
 */
export function Guide({ onOpen }: GuideProps) {
  const { t } = useTranslation()
  const { people, relations } = useFamilyStore()
  const { tipSeen, setTipSeen } = useSettingsStore()

  let step: { text: string; action?: { label: string; tab: 'add' | 'connect' } } | null = null
  if (people.length === 1) {
    step = { text: t('guide.addRelative'), action: { label: t('guide.addAction'), tab: 'add' } }
  } else if (people.length > 1 && relations.length === 0) {
    step = { text: t('guide.connect'), action: { label: t('guide.connectAction'), tab: 'connect' } }
  } else if (people.length > 1 && !tipSeen) {
    step = { text: t('guide.search') }
  }
  if (!step) return null

  return (
    <aside className="guide" aria-live="polite">
      <p>{step.text}</p>
      <div className="guide-actions">
        {step.action && (
          <button type="button" className="primary" onClick={() => onOpen(step.action!.tab)}>
            {step.action.label}
          </button>
        )}
        {!step.action && (
          <button type="button" onClick={() => setTipSeen(true)}>{t('guide.gotIt')}</button>
        )}
      </div>
    </aside>
  )
}
