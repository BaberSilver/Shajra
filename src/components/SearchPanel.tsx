import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { describeKin } from '../domain/relationEngine'
import { nameMatches, splitMatch } from '../domain/names'
import type { Person } from '../domain/types'
import { useDisplayName } from '../hooks/useDisplayName'
import { kinLabel } from '../i18n/kin'
import { useVoiceInput } from '../hooks/useVoiceInput'
import { MarkControls } from './MarkControls'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSelectionStore } from '../store/useSelectionStore'
import { useSettingsStore } from '../store/useSettingsStore'

const MAX_RESULTS = 6

const findMatches = (people: Person[], query: string): Person[] =>
  people.filter((p) => nameMatches(p, query))

export function SearchPanel() {
  const { t } = useTranslation()
  const nameOf = useDisplayName()
  const { people, relations } = useFamilyStore()
  const { meId, setMeId, language } = useSettingsStore()
  const { selectedId, select } = useSelectionStore()
  const [query, setQuery] = useState('')

  // A single match is the answer; several matches wait for a choice.
  const updateQuery = (value: string) => {
    setQuery(value)
    const found = findMatches(people, value)
    select(found.length === 1 ? found[0].id : null)
  }
  const voice = useVoiceInput(language, updateQuery)

  const matches = useMemo(() => findMatches(people, query), [people, query])

  if (people.length === 0) return null

  return (
    <div role="search" className="finder">
      <label className="finder-me">
        <span>{t('person.meSet')}</span>
        <select value={meId ?? ''} onChange={(e) => setMeId(e.target.value || null)}>
          <option value="" />
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {nameOf(p)}
            </option>
          ))}
        </select>
      </label>

      <MarkControls />

      {matches.length > 0 && (
        <ul className="finder-results">
          {matches.slice(0, MAX_RESULTS).map((p) => {
            const kin = meId ? describeKin(meId, p.id, people, relations) : null
            const { before, match, after } = splitMatch(nameOf(p), query)
            return (
              <li key={p.id}>
                <button type="button" aria-pressed={p.id === selectedId} onClick={() => select(p.id)}>
                  <span>
                    {before}
                    {match && <mark>{match}</mark>}
                    {after}
                  </span>
                  {meId && <span className="finder-kin">{kin ? kinLabel(t, kin) : t('search.notConnected')}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div role="status" className="finder-status">
        {voice.listening && <p>{t('search.listening')}</p>}
        {query.trim() && <p>{t('search.typed', { query: query.trim(), count: matches.length })}</p>}
        {!meId && query && <p>{t('search.needMe')}</p>}
        {meId && query && matches.length === 0 && <p>{t('search.none')}</p>}
      </div>

      <div className="finder-row">
        <input
          id="search-input"
          type="search"
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          placeholder={t('search.placeholder')}
          aria-label={t('search.placeholder')}
        />
        {voice.supported && (
          <button
            type="button"
            className="finder-voice"
            onClick={voice.listening ? voice.stop : voice.start}
            aria-label={t('search.voice')}
            aria-pressed={voice.listening}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V22h2v-3.08A7 7 0 0 0 19 12h-2Z"
              />
            </svg>
          </button>
        )}
      </div>

    </div>
  )
}
