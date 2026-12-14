import type { Relation, RelationType } from './types'

export type RelationCheck = { ok: true } | { ok: false; reason: 'self' | 'duplicate' | 'cycle' }

/** True when `ancestorId` is an ancestor of `personId` (following parent edges up). */
function isAncestor(ancestorId: string, personId: string, relations: Relation[]): boolean {
  const parentsOf = new Map<string, string[]>()
  for (const r of relations) {
    if (r.type === 'parent') parentsOf.set(r.to, [...(parentsOf.get(r.to) ?? []), r.from])
  }
  const seen = new Set<string>()
  const stack = [personId]
  while (stack.length > 0) {
    const current = stack.pop()!
    for (const parent of parentsOf.get(current) ?? []) {
      if (parent === ancestorId) return true
      if (!seen.has(parent)) {
        seen.add(parent)
        stack.push(parent)
      }
    }
  }
  return false
}

/** Decides whether a new edge keeps the family data consistent. */
export function checkNewRelation(
  relations: Relation[],
  type: RelationType,
  from: string,
  to: string,
): RelationCheck {
  if (from === to) return { ok: false, reason: 'self' }
  const duplicate = relations.some(
    (r) =>
      r.type === type &&
      ((r.from === from && r.to === to) || (type === 'spouse' && r.from === to && r.to === from)),
  )
  if (duplicate) return { ok: false, reason: 'duplicate' }
  // `from` becomes a parent of `to`: invalid if `to` already is an ancestor of `from`.
  if (type === 'parent' && isAncestor(to, from, relations)) return { ok: false, reason: 'cycle' }
  return { ok: true }
}
