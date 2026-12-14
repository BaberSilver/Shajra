import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import type { RelationType } from '../domain/types'
import { useDisplayName } from '../hooks/useDisplayName'

export function RelationForm() {
  const { t } = useTranslation()
  const nameOf = useDisplayName()
  const { people, addRelation } = useFamilyStore()
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [type, setType] = useState<RelationType>('parent')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  if (people.length < 2) return <p className="note">{t('relation.needTwo')}</p>

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!first || !second) return
    const result = await addRelation(type, first, second)
    setError(result.ok ? '' : t(`relation.errors.${result.reason}`))
    const partner = (id: string) => nameOf(people.find((p) => p.id === id)!)
    setNotice(
      result.ok && result.coupled?.length
        ? result.coupled.map((other) => t('relation.coupled', { a: partner(first), b: partner(other) })).join(' ')
        : '',
    )
  }

  const options = (
    <>
      <option value="" />
      {people.map((p) => (
        <option key={p.id} value={p.id}>
          {nameOf(p)}
        </option>
      ))}
    </>
  )

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{t('relation.add')}</h2>
      <p className="note">{t('relation.intro')}</p>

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
          <option value="elder">{t('relation.types.elder')}</option>
        </select>
      </label>

      <label>
        {t('relation.of')}
        <select value={second} onChange={(e) => setSecond(e.target.value)} required>
          {options}
        </select>
      </label>

      <button type="submit" className="primary">
        {t('relation.submit')}
      </button>
      <p className="error" role="alert">
        {error}
      </p>
      <p className="note" role="status">
        {notice}
      </p>
    </form>
  )
}
