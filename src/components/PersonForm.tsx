import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSettingsStore } from '../store/useSettingsStore'
import type { Gender } from '../domain/types'

export function PersonForm() {
  const { t } = useTranslation()
  const addPerson = useFamilyStore((s) => s.addPerson)
  const { meId, setMeId } = useSettingsStore()
  const [name, setName] = useState('')
  const [gender, setGender] = useState<Gender>('male')
  const [isMe, setIsMe] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const person = await addPerson(name, gender)
    if (isMe || !meId) setMeId(person.id)
    setName('')
    setIsMe(false)
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{t('person.add')}</h2>

      <label>
        {t('person.name')}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('person.namePlaceholder')}
          required
        />
      </label>

      <fieldset>
        <legend>{t('person.gender')}</legend>
        {(['male', 'female'] as Gender[]).map((g) => (
          <label key={g} className="inline">
            <input type="radio" name="gender" checked={gender === g} onChange={() => setGender(g)} />
            {t(`person.${g}`)}
          </label>
        ))}
      </fieldset>

      {meId && (
        <label className="inline">
          <input type="checkbox" checked={isMe} onChange={(e) => setIsMe(e.target.checked)} />
          {t('person.me')}
        </label>
      )}

      <button type="submit" className="primary">
        {t('person.submit')}
      </button>
    </form>
  )
}
