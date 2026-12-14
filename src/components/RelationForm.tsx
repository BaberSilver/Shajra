import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import type { RelationType } from '../domain/types'

export function RelationForm() {
  const { t } = useTranslation()
  const { people, addRelation } = useFamilyStore()
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [type, setType] = useState<RelationType>('parent')

  if (people.length < 2) return null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!first || !second) return
    await addRelation(type, first, second)
  }

  const options = (
    <>
      <option value="" />
      {people.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </>
  )

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{t('relation.add')}</h2>

      <label>
        {t('relation.first')}
        <select value={first} onChange={(e) => setFirst(e.target.value)} required>
          {options}
        </select>
      </label>

      <label>
        {t('relation.second')}
        <select value={type} onChange={(e) => setType(e.target.value as RelationType)}>
          <option value="parent">{t('relation.types.parent')}</option>
          <option value="spouse">{t('relation.types.spouse')}</option>
        </select>
      </label>

      <label>
        <span className="visually-hidden">{t('relation.first')}</span>
        <select value={second} onChange={(e) => setSecond(e.target.value)} required>
          {options}
        </select>
      </label>

      <button type="submit" className="primary">
        {t('relation.submit')}
      </button>
    </form>
  )
}
