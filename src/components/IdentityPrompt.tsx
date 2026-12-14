import { useTranslation } from 'react-i18next'
import { useDisplayName } from '../hooks/useDisplayName'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSettingsStore } from '../store/useSettingsStore'

/**
 * Shown when a tree has people but none of them is "you" - for example after
 * importing a shared tree that already includes you. Pick yourself instead of
 * adding a duplicate.
 */
export function IdentityPrompt({ onAddMe }: { onAddMe: () => void }) {
  const { t } = useTranslation()
  const nameOf = useDisplayName()
  const people = useFamilyStore((s) => s.people)
  const setMeId = useSettingsStore((s) => s.setMeId)

  return (
    <section className="identity" aria-labelledby="identity-title">
      <h2 id="identity-title">{t('identity.title')}</h2>
      <p className="note">{t('identity.hint')}</p>
      <ul className="identity-list">
        {people.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setMeId(p.id)}>
              {nameOf(p)}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="quiet" onClick={onAddMe}>
        {t('identity.none')}
      </button>
    </section>
  )
}
