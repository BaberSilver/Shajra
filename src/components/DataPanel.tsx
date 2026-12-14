import { useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { FamilySnapshot } from '../domain/types'
import { exportSnapshot, readSnapshot } from '../services/exportImport'
import { useFamilyStore } from '../store/useFamilyStore'
import { ImportReview } from './ImportReview'

export function DataPanel() {
  const { t } = useTranslation()
  const { people, relations, mergeSnapshot } = useFamilyStore()
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<FamilySnapshot | null>(null)
  const [message, setMessage] = useState('')

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setPending(await readSnapshot(file))
      setMessage('')
    } catch {
      setPending(null)
      setMessage(t('data.importFailed'))
    }
  }

  const onApply = async (snapshot: FamilySnapshot, skipped: number) => {
    await mergeSnapshot(snapshot)
    setPending(null)
    const added = snapshot.people.length + snapshot.relations.length
    setMessage([t('data.imported', { count: added }), skipped > 0 && t('review.skipped', { count: skipped })].filter(Boolean).join(' '))
  }

  return (
    <section className="panel">
      <h2>{t('data.title')}</h2>
      <p className="note">{t('data.hint')}</p>
      <div className="row">
        <button type="button" onClick={() => void exportSnapshot({ version: 1, people, relations })}>
          {t('data.export')}
        </button>
        <button type="button" onClick={() => fileInput.current?.click()}>
          {t('data.import')}
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={onPick} />
      </div>
      <p className="note" role="status">
        {message}
      </p>
      {pending && (
        <ImportReview
          local={{ version: 1, people, relations }}
          incoming={pending}
          onApply={onApply}
          onCancel={() => setPending(null)}
        />
      )}
    </section>
  )
}
