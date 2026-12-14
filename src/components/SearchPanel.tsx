import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSettingsStore } from '../store/useSettingsStore'
import { describeRelation } from '../domain/relationEngine'
import { useVoiceInput } from '../hooks/useVoiceInput'

export function SearchPanel() {
  const { t } = useTranslation()
  const { people, relations } = useFamilyStore()
  const { meId, setMeId, language } = useSettingsStore()
  const [query, setQuery] = useState('')
  const voice = useVoiceInput(language, setQuery)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? people.filter((p) => p.name.toLowerCase().includes(q)) : []
  }, [people, query])

  return (
    <section className="card">
      <h2>{t('search.title')}</h2>

      <label>
        {t('person.meSet')}
        <select value={meId ?? ''} onChange={(e) => setMeId(e.target.value || null)}>
          <option value="" />
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>

      <div className="row">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('search.placeholder')}
          aria-label={t('search.placeholder')}
        />
        {voice.supported && (
          <button
            type="button"
            onClick={voice.listening ? voice.stop : voice.start}
            aria-label={t('search.voice')}
            aria-pressed={voice.listening}
          >
            🎤
          </button>
        )}
      </div>
      {voice.listening && <p className="muted">{t('search.listening')}</p>}

      {!meId && query && <p className="muted">{t('search.needMe')}</p>}
      {meId && query && matches.length === 0 && <p className="muted">{t('search.none')}</p>}

      <ul className="results" aria-live="polite">
        {meId &&
          matches.map((p) => {
            const kin = describeRelation(meId, p.id, people, relations)
            return (
              <li key={p.id}>
                <strong>{p.name}</strong>{' '}
                {kin ? (
                  <span>
                    {kin === 'self' ? '' : `${t('search.isYour')} `}
                    <mark>{t(`kin.${kin}`)}</mark>
                  </span>
                ) : (
                  <span className="muted">{t('search.notConnected')}</span>
                )}
              </li>
            )
          })}
      </ul>
    </section>
  )
}
