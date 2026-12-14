import type { Relation, RelationType } from './types'

export type RelationCheck = { ok: true } | { ok: false; reason: 'self' | 'duplicate' | 'cycle' | 'age' }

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

/** True when `olderId` is known to be older than `youngerId` (elder links chain: A > B > C means A > C). */
export function isOlder(olderId: string, youngerId: string, relations: Relation[]): boolean {
  const seen = new Set<string>()
  const stack = [olderId]
  while (stack.length > 0) {
    const current = stack.pop()!
    for (const r of relations) {
      if (r.type !== 'elder' || r.from !== current || seen.has(r.to)) continue
      if (r.to === youngerId) return true
      seen.add(r.to)
      stack.push(r.to)
    }
  }
  return false
}

/**
 * When `parentId` becomes a parent of `childId`, who else is already a parent of that child
 * but not yet linked to `parentId`? Two parents of one child are, by default, a couple.
 */
export function unlinkedCoParents(relations: Relation[], parentId: string, childId: string): string[] {
  const coupled = (a: string, b: string) =>
    relations.some((r) => r.type === 'spouse' && ((r.from === a && r.to === b) || (r.from === b && r.to === a)))
  return [
    ...new Set(
      relations
        .filter((r) => r.type === 'parent' && r.to === childId && r.from !== parentId)
        .map((r) => r.from),
    ),
  ].filter((other) => !coupled(parentId, other))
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
  // Nobody is older than someone who is (directly or through others) older than them.
  if (type === 'elder' && (isOlder(to, from, relations) || isOlder(from, to, relations))) {
    return { ok: false, reason: isOlder(from, to, relations) ? 'duplicate' : 'age' }
  }
  return { ok: true }
}
