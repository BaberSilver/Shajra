import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { MOD_LABEL, SHORTCUTS } from '../shortcuts'

/** A list of the keyboard shortcuts. Closes on Escape, the button, or a click outside. */
export function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => closeButton.current?.focus(), [])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="shortcuts-title">{t('shortcuts.title')}</h2>
        <dl className="shortcut-list">
          {SHORTCUTS.map((s) => (
            <div key={s.id}>
              <dt>
                <kbd>{s.mod ? `${MOD_LABEL} + ${s.label}` : s.label}</kbd>
              </dt>
              <dd>{t(`shortcuts.${s.id}`)}</dd>
            </div>
          ))}
          <div>
            <dt><kbd>Shift</kbd> + {t('shortcuts.drag')}</dt>
            <dd>{t('shortcuts.box')}</dd>
          </div>
        </dl>
        <button ref={closeButton} type="button" className="primary" onClick={onClose}>
          {t('nav.close')}
        </button>
      </section>
    </div>
  )
}
