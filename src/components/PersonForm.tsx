import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSettingsStore } from '../store/useSettingsStore'
import type { Gender } from '../domain/types'
import { PhotoField } from './PhotoField'

export function PersonForm({ onConnect }: { onConnect: () => void }) {
  const { t } = useTranslation()
  const { addPerson, people } = useFamilyStore()
  const [added, setAdded] = useState('')
  const { meId, setMeId } = useSettingsStore()
  const [name, setName] = useState('')
  const [nameAlt, setNameAlt] = useState('')
  const [gender, setGender] = useState<Gender>('male')
  const [isMe, setIsMe] = useState(false)
  const [photo, setPhoto] = useState<string>()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const person = await addPerson(name, gender, nameAlt, photo)
    setAdded(person.name)
    if (isMe || !meId) setMeId(person.id)
    setName('')
    setNameAlt('')
    setPhoto(undefined)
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

      <label>
        {t('person.nameAlt')}
        <input value={nameAlt} onChange={(e) => setNameAlt(e.target.value)} aria-describedby="new-alt-hint" />
        <span id="new-alt-hint" className="note">{t('person.nameAltHint')}</span>
      </label>

      <PhotoField value={photo} onChange={setPhoto} />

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

      {added && (
        <div role="status" className="next-step">
          <p>{t('person.added', { name: added })}</p>
          {people.length > 1 && (
            <button type="button" onClick={onConnect}>
              {t('person.thenConnect')}
            </button>
          )}
        </div>
      )}
    </form>
  )
}
