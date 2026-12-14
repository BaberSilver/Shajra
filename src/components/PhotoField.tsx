import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { resizeToDataUrl } from '../services/photo'

interface PhotoFieldProps {
  value: string | undefined
  onChange: (photo: string | undefined) => void
}

/** Pick, replace or remove a person's photo. The picture is shrunk before it is kept. */
export function PhotoField({ value, onChange }: PhotoFieldProps) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  const errorId = useId()
  const [failed, setFailed] = useState(false)

  const pick = async (file: File | undefined) => {
    if (!file) return
    try {
      onChange(await resizeToDataUrl(file))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  return (
    <div className="photo-field">
      {value ? <img className="photo-preview" src={value} alt="" /> : <span className="photo-preview photo-empty" aria-hidden="true" />}
      <div className="photo-actions">
        <button type="button" onClick={() => input.current?.click()} aria-describedby={failed ? errorId : undefined}>
          {value ? t('photo.change') : t('photo.add')}
        </button>
        {value && (
          <button type="button" className="quiet" onClick={() => onChange(undefined)}>
            {t('photo.remove')}
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            void pick(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        {failed && <p id={errorId} className="note" role="alert">{t('photo.failed')}</p>}
      </div>
    </div>
  )
}
