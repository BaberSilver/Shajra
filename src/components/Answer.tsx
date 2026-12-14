import { useTranslation } from 'react-i18next'
import { describeKin } from '../domain/relationEngine'
import { kinLabel } from '../i18n/kin'
import { useDisplayName } from '../hooks/useDisplayName'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSelectionStore } from '../store/useSelectionStore'
import { useSettingsStore, type Language } from '../store/useSettingsStore'

const OTHER: Record<Language, Language> = { en: 'ur', ur: 'en' }

/** The one big answer: what the selected person is to "me", in both languages. */
export function Answer({ onEdit }: { onEdit: () => void }) {
  const { t } = useTranslation()
  const nameOf = useDisplayName()
  const { people, relations } = useFamilyStore()
  const { meId, language } = useSettingsStore()
  const { selectedId, select } = useSelectionStore()

  const person = people.find((p) => p.id === selectedId)
  if (!person) return null

  const kin = meId ? describeKin(meId, person.id, people, relations) : null
  const other = OTHER[language]

  return (
    <section className="answer" aria-live="polite">
      <button type="button" className="answer-close" onClick={() => select(null)}>
        <span aria-hidden="true">×</span>
        <span className="visually-hidden">{t('answer.clear')}</span>
      </button>

      {!meId ? (
        <p className="answer-note">{t('search.needMe')}</p>
      ) : !kin ? (
        <>
          <p className="answer-lead">{nameOf(person)}</p>
          <p className="answer-note">{t('search.notConnected')}</p>
        </>
      ) : (
        <>
          <p className="answer-lead">
            {person.photo && <img className="answer-photo" src={person.photo} alt="" />}
            {nameOf(person)}
            {kin.key !== 'self' && ` ${t('search.isYour')}`}
          </p>
          <p className="answer-kin">{kinLabel(t, kin)}</p>
        </>
      )}

      <div className="answer-foot">
        {kin && (
          <p className="answer-alt" lang={other} dir={other === 'ur' ? 'rtl' : 'ltr'}>
            {kinLabel(t, kin, other)}
          </p>
        )}
        <button type="button" className="quiet answer-edit" onClick={onEdit}>
          {t('person.edit')}
        </button>
      </div>
    </section>
  )
}
