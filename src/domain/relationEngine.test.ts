import { describe, expect, it } from 'vitest'
import { describeRelation, findPath } from './relationEngine'
import type { Gender, KinKey, Person, Relation } from './types'

/** Small fluent builder so each test reads like a family tree. */
function buildFamily() {
  const people: Person[] = []
  const relations: Relation[] = []

  const person = (id: string, gender: Gender) => {
    people.push({ id, name: id, gender, createdAt: 0 })
  }
  const parent = (from: string, to: string) =>
    relations.push({ id: `p-${from}-${to}`, type: 'parent', from, to })
  const spouse = (from: string, to: string) =>
    relations.push({ id: `s-${from}-${to}`, type: 'spouse', from, to })

  // Paternal grandparents and their children
  person('pgf', 'male'); person('pgm', 'female'); spouse('pgf', 'pgm')
  person('father', 'male'); person('chacha', 'male'); person('phupho', 'female')
  for (const c of ['father', 'chacha', 'phupho']) { parent('pgf', c); parent('pgm', c) }
  person('chachi', 'female'); spouse('chacha', 'chachi')
  person('phupha', 'male'); spouse('phupho', 'phupha')
  person('chachaSon', 'male'); parent('chacha', 'chachaSon'); parent('chachi', 'chachaSon')

  // Maternal grandparents and their children
  person('mgf', 'male'); person('mgm', 'female'); spouse('mgf', 'mgm')
  person('mother', 'female'); person('mamu', 'male'); person('khala', 'female')
  for (const c of ['mother', 'mamu', 'khala']) { parent('mgf', c); parent('mgm', c) }
  person('mumani', 'female'); spouse('mamu', 'mumani')
  person('khalu', 'male'); spouse('khala', 'khalu')
  person('mamuDaughter', 'female'); parent('mamu', 'mamuDaughter'); parent('mumani', 'mamuDaughter')

  // Me and my siblings
  person('me', 'male'); person('brother', 'male'); person('sister', 'female')
  for (const c of ['me', 'brother', 'sister']) { parent('father', c); parent('mother', c) }
  spouse('father', 'mother')
  person('brotherWife', 'female'); spouse('brother', 'brotherWife')
  person('sisterHusband', 'male'); spouse('sister', 'sisterHusband')
  person('nephew', 'male'); parent('brother', 'nephew')
  person('niece', 'female'); parent('sister', 'niece')
  person('sistersSon', 'male'); parent('sister', 'sistersSon')

  // My spouse, in-laws and descendants
  person('wife', 'female'); spouse('me', 'wife')
  person('fatherInLaw', 'male'); parent('fatherInLaw', 'wife')
  person('motherInLaw', 'female'); parent('motherInLaw', 'wife')
  person('son', 'male'); parent('me', 'son')
  person('daughter', 'female'); parent('me', 'daughter')
  person('sonsWife', 'female'); spouse('son', 'sonsWife')
  person('daughtersHusband', 'male'); spouse('daughter', 'daughtersHusband')
  person('sonsSon', 'male'); parent('son', 'sonsSon')
  person('sonsDaughter', 'female'); parent('son', 'sonsDaughter')
  person('daughtersSon', 'male'); parent('daughter', 'daughtersSon')
  person('daughtersDaughter', 'female'); parent('daughter', 'daughtersDaughter')

  // Someone not connected to anyone
  person('stranger', 'male')

  return { people, relations }
}

const { people, relations } = buildFamily()
const relation = (from: string, to: string) => describeRelation(from, to, people, relations)

describe('describeRelation', () => {
  it('returns self for the same person', () => {
    expect(relation('me', 'me')).toBe('self')
  })

  const cases: [string, KinKey][] = [
    // direct line
    ['father', 'father'],
    ['mother', 'mother'],
    ['son', 'son'],
    ['daughter', 'daughter'],
    ['wife', 'wife'],
    ['brother', 'brother'],
    ['sister', 'sister'],
    // grandparents
    ['pgf', 'fathersFather'],
    ['pgm', 'fathersMother'],
    ['mgf', 'mothersFather'],
    ['mgm', 'mothersMother'],
    // grandchildren
    ['sonsSon', 'sonsSon'],
    ['sonsDaughter', 'sonsDaughter'],
    ['daughtersSon', 'daughtersSon'],
    ['daughtersDaughter', 'daughtersDaughter'],
    // uncles and aunts
    ['chacha', 'fathersBrother'],
    ['phupho', 'fathersSister'],
    ['mamu', 'mothersBrother'],
    ['khala', 'mothersSister'],
    // their spouses
    ['chachi', 'fathersBrothersWife'],
    ['phupha', 'fathersSistersHusband'],
    ['mumani', 'mothersBrothersWife'],
    ['khalu', 'mothersSistersHusband'],
    // nephews and nieces
    ['nephew', 'brothersSon'],
    ['sistersSon', 'sistersSon'],
    ['niece', 'sistersDaughter'],
    // cousins
    ['chachaSon', 'cousinMale'],
    ['mamuDaughter', 'cousinFemale'],
    // in-laws
    ['fatherInLaw', 'fatherInLaw'],
    ['motherInLaw', 'motherInLaw'],
    ['sonsWife', 'daughterInLaw'],
    ['daughtersHusband', 'sonInLaw'],
    ['brotherWife', 'brothersWife'],
    ['sisterHusband', 'sistersHusband'],
  ]

  it.each(cases)('%s is the %s of me', (target, expected) => {
    expect(relation('me', target)).toBe(expected)
  })

  it('returns null when two people are not connected', () => {
    expect(relation('me', 'stranger')).toBeNull()
  })

  it('returns null for unknown ids', () => {
    expect(relation('me', 'nobody')).toBeNull()
    expect(relation('nobody', 'me')).toBeNull()
  })

  it('is perspective-based: me is the son of my father', () => {
    expect(relation('father', 'me')).toBe('son')
    expect(relation('mother', 'me')).toBe('son')
    expect(relation('wife', 'me')).toBe('husband')
  })

  it('treats a spouse edge as symmetric', () => {
    const reversed = relations.map((r) =>
      r.type === 'spouse' ? { ...r, from: r.to, to: r.from } : r,
    )
    expect(describeRelation('me', 'wife', people, reversed)).toBe('wife')
    expect(describeRelation('me', 'mumani', people, reversed)).toBe('mothersBrothersWife')
  })

  it('falls back to "relative" for connected people without a specific rule', () => {
    // wife's father's... great-grandparent has no rule yet
    const extended: Person[] = [...people, { id: 'ggf', name: 'ggf', gender: 'male', createdAt: 0 }]
    const extendedRelations: Relation[] = [
      ...relations,
      { id: 'p-ggf-pgf', type: 'parent', from: 'ggf', to: 'pgf' },
    ]
    expect(describeRelation('me', 'ggf', extended, extendedRelations)).toBe('relative')
  })
})

describe('findPath', () => {
  it('returns an empty path for the same person', () => {
    expect(findPath('me', 'me', people, relations)).toEqual([])
  })

  it('encodes parent / child / spouse steps', () => {
    const steps = findPath('me', 'chachaSon', people, relations)?.map((h) => h.step)
    expect(steps).toEqual(['P', 'P', 'C', 'C'])
    expect(findPath('me', 'wife', people, relations)?.map((h) => h.step)).toEqual(['S'])
  })

  it('prefers the shortest path', () => {
    // brother is reachable via father (P,C) - never via a longer route
    expect(findPath('me', 'brother', people, relations)).toHaveLength(2)
  })

  it('ignores edges pointing to people that no longer exist', () => {
    const dangling: Relation[] = [
      ...relations,
      { id: 'x', type: 'parent', from: 'me', to: 'ghost' },
    ]
    expect(findPath('me', 'ghost', people, dangling)).toBeNull()
    expect(describeRelation('me', 'father', people, dangling)).toBe('father')
  })

  it('terminates on cyclic data', () => {
    const cyclic: Relation[] = [
      ...relations,
      { id: 'loop', type: 'parent', from: 'me', to: 'pgf' },
    ]
    expect(() => describeRelation('me', 'stranger', people, cyclic)).not.toThrow()
  })
})
