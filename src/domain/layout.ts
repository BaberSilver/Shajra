import type { Person, Relation } from './types'

export interface NodePosition {
  id: string
  x: number
  y: number
}

const X_GAP = 190
const Y_GAP = 130

/**
 * Simple generational layout: parents sit one row above their children,
 * spouses share a row. Good enough to start; replace with dagre/elk later
 * without touching the rest of the app.
 */
export function layoutFamily(people: Person[], relations: Relation[]): NodePosition[] {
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

  const rows = new Map<number, Person[]>()
  for (const p of people) {
    const level = generation.get(p.id) ?? 0
    rows.set(level, [...(rows.get(level) ?? []), p])
  }

  const positions: NodePosition[] = []
  for (const [level, row] of rows) {
    row.forEach((p, index) => {
      positions.push({ id: p.id, x: (index - (row.length - 1) / 2) * X_GAP, y: level * Y_GAP })
    })
  }
  return positions
}
