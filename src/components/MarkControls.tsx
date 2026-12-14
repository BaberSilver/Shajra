import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSelectionStore } from '../store/useSelectionStore'

/** "Select several": mark people on the tree, then move them together (drag) or delete them. */
export function MarkControls() {
  const { t } = useTranslation()
  const { people, removePeople } = useFamilyStore()
  const { markMode, marked, setMarkMode, clearMarks, select, selectedId } = useSelectionStore()
  const [confirming, setConfirming] = useState(false)
  // Ignore anyone who was deleted by other means since being marked.
  const ids = marked.filter((id) => people.some((p) => p.id === id))

  const remove = async () => {
    if (selectedId && ids.includes(selectedId)) select(null)
    setConfirming(false)
    clearMarks()
    await removePeople(ids)
  }

  return (
    <div className="marks">
      <button
        type="button"
        aria-pressed={markMode}
        onClick={() => {
          setConfirming(false)
          setMarkMode(!markMode)
        }}
      >
        {t('marks.toggle')}
      </button>

      {(markMode || ids.length > 0) && (
        <p className="note" role="status">
          {ids.length > 0 ? t('marks.count', { count: ids.length }) : t('marks.hint')}
        </p>
      )}

      {ids.length > 0 &&
        (confirming ? (
          <>
            <button type="button" className="danger" onClick={remove}>
              {t('marks.deleteYes', { count: ids.length })}
            </button>
            <button type="button" onClick={() => setConfirming(false)}>{t('common.cancel')}</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setConfirming(true)}>{t('marks.delete')}</button>
            <button type="button" onClick={clearMarks}>{t('marks.clear')}</button>
          </>
        ))}
    </div>
  )
}
