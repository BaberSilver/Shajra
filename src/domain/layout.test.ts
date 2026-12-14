import { describe, expect, it } from 'vitest'
import { layoutFamily } from './layout'
import type { Person, Relation } from './types'

const person = (id: string, gender: 'male' | 'female'): Person => ({ id, name: id, gender, createdAt: 0 })
const parent = (from: string, to: string): Relation => ({ id: `p-${from}-${to}`, type: 'parent', from, to })
const spouse = (from: string, to: string): Relation => ({ id: `s-${from}-${to}`, type: 'spouse', from, to })

// Grandparents -> Karim (+ wife Amina) and Jamil; Karim's kids; Jamil's kid.
const people = [
  person('gf', 'male'), person('gm', 'female'),
  person('karim', 'male'), person('jamil', 'male'), person('amina', 'female'),
  person('bilal', 'male'), person('hamza', 'male'), person('sana', 'female'),
]
const relations = [
  spouse('gf', 'gm'), spouse('karim', 'amina'),
  parent('gf', 'karim'), parent('gm', 'karim'), parent('gf', 'jamil'), parent('gm', 'jamil'),
  parent('karim', 'bilal'), parent('amina', 'bilal'), parent('karim', 'sana'), parent('amina', 'sana'),
  parent('jamil', 'hamza'),
]

describe('layoutFamily', () => {
  const at = new Map(layoutFamily(people, relations).map((p) => [p.id, p]))

  it('puts parents one row above their children and spouses on the same row', () => {
    expect(at.get('karim')!.y).toBeGreaterThan(at.get('gf')!.y)
    expect(at.get('bilal')!.y).toBeGreaterThan(at.get('karim')!.y)
    expect(at.get('amina')!.y).toBe(at.get('karim')!.y)
  })

  it('keeps a couple side by side with nobody in between', () => {
    const row = [...at.values()].filter((p) => p.y === at.get('karim')!.y).sort((a, b) => a.x - b.x)
    const [first, second] = [row.findIndex((p) => p.id === 'karim'), row.findIndex((p) => p.id === 'amina')]
    expect(Math.abs(first - second)).toBe(1)
  })

  it('groups children under their own parents', () => {
    const row = [...at.values()].filter((p) => p.y === at.get('bilal')!.y).sort((a, b) => a.x - b.x)
    expect(row.map((p) => p.id).slice(-1)).toEqual(['hamza'])
  })

  it('never places two people on the same spot', () => {
    const spots = new Set([...at.values()].map((p) => `${p.x},${p.y}`))
    expect(spots.size).toBe(people.length)
  })

  it('terminates on cyclic data', () => {
    const cyclic = [...relations, parent('bilal', 'gf')]
    expect(layoutFamily(people, cyclic)).toHaveLength(people.length)
  })
})
