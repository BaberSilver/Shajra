import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { applyChanges, diffSnapshots, remapPeople, suggestMapping, type Change, type PersonMapping } from '../domain/snapshot'
import type { FamilySnapshot, Person } from '../domain/types'
import { useDisplayName } from '../hooks/useDisplayName'

interface ImportReviewProps {
  local: FamilySnapshot
  incoming: FamilySnapshot
  onApply: (snapshot: FamilySnapshot, skipped: number) => void
  onCancel: () => void
}

/**
 * Lists what a shared file would change and lets the user accept or reject
 * each item. A new person can be marked as "same as" someone already in the
 * tree, so a shared tree that includes you attaches to your own entry.
 */
export function ImportReview({ local, incoming, onApply, onCancel }: ImportReviewProps) {
  const { t } = useTranslation()
  const nameOf = useDisplayName()
  const section = useRef<HTMLElement>(null)
  const [mapping, setMapping] = useState<PersonMapping>(() => suggestMapping(local, incoming))
  const [rejected, setRejected] = useState<Set<string>>(new Set())

  // The drawer is long: bring the review into view when a file is opened.
  useEffect(() => {
    section.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  const remapped = useMemo(() => remapPeople(incoming, mapping), [incoming, mapping])
  const changes = useMemo(() => diffSnapshots(local, remapped), [local, remapped])
  const accepted = changes.filter((c) => !rejected.has(c.key))

  const people = useMemo(() => {
    const byId = new Map<string, Person>(remapped.people.map((p) => [p.id, p]))
    local.people.forEach((p) => byId.set(p.id, p))
    return byId
  }, [local, remapped])
  const who = (id: string) => {
    const p = people.get(id)
    return p ? nameOf(p) : '?'
  }

  const toggle = (key: string) =>
    setRejected((current) => {
      const next = new Set(current)
      if (!next.delete(key)) next.add(key)
      return next
    })

  const describe = (change: Change) => {
    if (change.kind === 'addPerson') return t('review.addPerson', { name: nameOf(change.person) })
    if (change.kind === 'editPerson') {
      return t('review.editPerson', { before: nameOf(change.before), after: nameOf(change.after) })
    }
    const { type, from, to } = change.relation
    const key = { parent: 'review.addParent', spouse: 'review.addSpouse', elder: 'review.addElder' }[type]
    return t(key, { from: who(from), to: who(to) })
  }

  const apply = () => {
    const { snapshot, skipped } = applyChanges(local, accepted)
    onApply(snapshot, skipped)
  }

  return (
    <section ref={section} className="review" aria-labelledby="review-title">
      <h3 id="review-title">{t('review.title')}</h3>

      {changes.length === 0 ? (
        <p className="note">{t('review.empty')}</p>
      ) : (
        <ul className="review-list">
          {changes.map((change) => (
            <li key={change.key}>
              <label className="inline">
                <input type="checkbox" checked={!rejected.has(change.key)} onChange={() => toggle(change.key)} />
                <span>{describe(change)}</span>
              </label>

              {change.kind === 'addPerson' && (
                <label className="review-same">
                  <span>{t('review.sameAs')}</span>
                  <select
                    value={mapping[change.person.id] ?? ''}
                    onChange={(e) =>
                      setMapping((m) => {
                        const next = { ...m }
                        if (e.target.value) next[change.person.id] = e.target.value
                        else delete next[change.person.id]
                        return next
                      })
                    }
                  >
                    <option value="">{t('review.newPerson')}</option>
                    {local.people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {nameOf(p)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="row">
        <button type="button" className="primary" disabled={accepted.length === 0} onClick={apply}>
          {t('review.apply', { count: accepted.length })}
        </button>
        <button type="button" onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
    </section>
  )
}
