import { useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import { exportSnapshot, readSnapshot } from '../services/exportImport'

export function DataPanel() {
  const { t } = useTranslation()
  const { people, relations, mergeSnapshot } = useFamilyStore()
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      await mergeSnapshot(await readSnapshot(file))
      setMessage(t('data.imported'))
    } catch {
      setMessage(t('data.importFailed'))
    }
  }

  return (
    <section className="card">
      <h2>{t('data.title')}</h2>
      <div className="row">
        <button type="button" onClick={() => exportSnapshot({ version: 1, people, relations })}>
          {t('data.export')}
        </button>
        <button type="button" onClick={() => fileInput.current?.click()}>
          {t('data.import')}
        </button>
        <input ref={fileInput} type="file" accept="application/json" hidden onChange={onImport} />
      </div>
      <p className="muted" role="status">
        {message}
      </p>
    </section>
  )
}
