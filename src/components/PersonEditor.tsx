import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Gender, Person } from '../domain/types'
import { useDisplayName } from '../hooks/useDisplayName'
import { useFamilyStore } from '../store/useFamilyStore'
import { PhotoField } from './PhotoField'
import { useSelectionStore } from '../store/useSelectionStore'

/** Edit or delete the selected person. Remounted per person (see `key` in the parent). */
export function PersonEditor({ person }: { person: Person }) {
  const { t } = useTranslation()
  const nameOf = useDisplayName()
  const { updatePerson, removePerson } = useFamilyStore()
  const select = useSelectionStore((s) => s.select)
  const [name, setName] = useState(person.name)
  const [nameAlt, setNameAlt] = useState(person.nameAlt ?? '')
  const [gender, setGender] = useState<Gender>(person.gender)
  const [photo, setPhoto] = useState(person.photo)
  const [confirming, setConfirming] = useState(false)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    await updatePerson(person.id, { name, nameAlt, gender, photo })
  }

  const remove = async () => {
    select(null)
    await removePerson(person.id)
  }

  return (
    <form className="panel" onSubmit={save}>
      <h2>{t('person.editTitle', { name: nameOf(person) })}</h2>

      <label>
        {t('person.name')}
        <input value={name} onChange={(e) => setName(e.target.value)} required />
      </label>

      <label>
        {t('person.nameAlt')}
        <input value={nameAlt} onChange={(e) => setNameAlt(e.target.value)} aria-describedby="alt-hint" />
        <span id="alt-hint" className="note">{t('person.nameAltHint')}</span>
      </label>

      <PhotoField value={photo} onChange={setPhoto} />

      <fieldset>
        <legend>{t('person.gender')}</legend>
        {(['male', 'female'] as Gender[]).map((g) => (
          <label key={g} className="inline">
            <input type="radio" name="edit-gender" checked={gender === g} onChange={() => setGender(g)} />
            {t(`person.${g}`)}
          </label>
        ))}
      </fieldset>

      <div className="row">
        <button type="submit" className="primary">{t('person.save')}</button>
        {confirming ? (
          <>
            <button type="button" className="danger" onClick={remove}>{t('person.deleteYes')}</button>
            <button type="button" onClick={() => setConfirming(false)}>{t('common.cancel')}</button>
          </>
        ) : (
          <button type="button" onClick={() => setConfirming(true)}>{t('person.delete')}</button>
        )}
      </div>
      {confirming && <p className="note" role="alert">{t('person.deleteConfirm', { name: nameOf(person) })}</p>}
    </form>
  )
}
