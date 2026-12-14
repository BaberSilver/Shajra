import type { Person, Relation } from './types'

export interface NodePosition {
  id: string
  x: number
  y: number
}

const X_GAP = 190
const Y_GAP = 130

/** Assign each person a generation (row): children below parents, spouses level. */
function assignGenerations(people: Person[], relations: Relation[]): Map<string, number> {
  const generation = new Map(people.map((p) => [p.id, 0]))

  // Relax constraints until stable (bounded, so cycles in bad data cannot hang).
  for (let pass = 0; pass < people.length + 1; pass++) {
    let changed = false
    for (const r of relations) {
      const from = generation.get(r.from)
      const to = generation.get(r.to)
      if (from === undefined || to === undefined) continue
      if (r.type === 'parent' && to < from + 1) {
        generation.set(r.to, from + 1)
        changed = true
      } else if (r.type === 'spouse' && from !== to) {
        const level = Math.max(from, to)
        generation.set(r.from, level)
        generation.set(r.to, level)
        changed = true
      }
    }
    if (!changed) break
  }
  return generation
}

/** Groups of people joined by spouse edges. A couple is one unit and stays side by side. */
function buildUnits(people: Person[], relations: Relation[]): Person[][] {
  const byId = new Map(people.map((p) => [p.id, p]))
  const partners = new Map<string, string[]>()
  for (const r of relations) {
    if (r.type !== 'spouse' || !byId.has(r.from) || !byId.has(r.to)) continue
    partners.set(r.from, [...(partners.get(r.from) ?? []), r.to])
    partners.set(r.to, [...(partners.get(r.to) ?? []), r.from])
  }

  const seen = new Set<string>()
  const units: Person[][] = []
  for (const person of people) {
    if (seen.has(person.id)) continue
    const unit: Person[] = []
    const queue = [person.id]
    seen.add(person.id)
    while (queue.length > 0) {
      const id = queue.shift()!
      unit.push(byId.get(id)!)
      for (const next of partners.get(id) ?? []) {
        if (!seen.has(next)) {
          seen.add(next)
          queue.push(next)
        }
      }
    }
    units.push(unit)
  }
  return units
}

/**
 * Generational layout. Each row is ordered so that couples sit together and
 * children stand under their parents (average position of the parents above),
 * which keeps spouse and parent lines from running behind other people.
 * Replace with dagre/elk later without touching the rest of the app.
 */
export function layoutFamily(people: Person[], relations: Relation[]): NodePosition[] {
  const generation = assignGenerations(people, relations)

  const parentsOf = new Map<string, string[]>()
  for (const r of relations) {
    if (r.type === 'parent') parentsOf.set(r.to, [...(parentsOf.get(r.to) ?? []), r.from])
  }

  const rows = new Map<number, Person[][]>()
  for (const unit of buildUnits(people, relations)) {
    const level = generation.get(unit[0].id) ?? 0
    rows.set(level, [...(rows.get(level) ?? []), unit])
  }

  /** x index of everyone placed so far, so the next row can sit under them */
  const placed = new Map<string, number>()
  const positions: NodePosition[] = []

  for (const level of [...rows.keys()].sort((a, b) => a - b)) {
    const units = rows.get(level)!

    const anchor = (unit: Person[], fallback: number) => {
      const xs = unit.flatMap((p) => parentsOf.get(p.id) ?? []).flatMap((id) => placed.get(id) ?? [])
      return xs.length > 0 ? xs.reduce((a, b) => a + b, 0) / xs.length : fallback
    }
    // Stable sort: units without placed parents keep their original order.
    const ordered = units
      .map((unit, index) => ({ unit, key: anchor(unit, index) }))
      .sort((a, b) => a.key - b.key)
      .flatMap(({ unit }) => unit)

    ordered.forEach((p, index) => {
      const x = (index - (ordered.length - 1) / 2) * X_GAP
      placed.set(p.id, x)
      positions.push({ id: p.id, x, y: level * Y_GAP })
    })
  }
  return positions
}
