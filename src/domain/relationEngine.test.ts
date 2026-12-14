import { describe, expect, it } from 'vitest'
import { describeKin, describeRelation, findPath } from './relationEngine'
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

  // Spouse's siblings, step and half relatives
  person('wifesBrother', 'male'); parent('fatherInLaw', 'wifesBrother')
  person('wifesSister', 'female'); parent('fatherInLaw', 'wifesSister')
  person('stepmother', 'female'); spouse('father', 'stepmother')
  person('halfBrother', 'male'); parent('father', 'halfBrother'); parent('stepmother', 'halfBrother')
  person('stepdaughter', 'female'); parent('wife', 'stepdaughter')

  // Further up and down the line
  person('ggf', 'male'); parent('ggf', 'pgf')
  person('pgfBrother', 'male'); parent('ggf', 'pgfBrother')
  person('pgfSister', 'female'); parent('ggf', 'pgfSister')
  person('mggm', 'female'); parent('mggm', 'mgm')
  person('greatGrandson', 'male'); parent('sonsSon', 'greatGrandson')
  person('greatGranddaughter', 'female'); parent('daughtersSon', 'greatGranddaughter')
  person('cousinsSon', 'male'); parent('chachaSon', 'cousinsSon')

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
    // spouse's siblings
    ['wifesBrother', 'wifesBrother'],
    ['wifesSister', 'wifesSister'],
    // step and half relatives
    ['stepmother', 'stepMother'],
    ['stepdaughter', 'stepDaughter'],
    ['halfBrother', 'halfBrother'],
    // great-grandparents and great-grandchildren
    ['ggf', 'paternalGreatGrandfather'],
    ['mggm', 'maternalGreatGrandmother'],
    ['greatGrandson', 'greatGrandsonViaSon'],
    ['greatGranddaughter', 'greatGranddaughterViaDaughter'],
    // grandparent's siblings
    ['pgfBrother', 'grandfathersBrother'],
    ['pgfSister', 'grandfathersSister'],
  ]

  it.each(cases)('%s is the %s of me', (target, expected) => {
    expect(relation('me', target)).toBe(expected)
  })

  it('keeps full siblings as brother/sister when a half-sibling exists', () => {
    expect(relation('me', 'brother')).toBe('brother')
    expect(relation('halfBrother', 'me')).toBe('halfBrother')
  })

  it('assumes full siblings when only one parent is recorded for one side', () => {
    const onlyFather: Relation[] = [
      { id: 'a', type: 'parent', from: 'f', to: 'x' },
      { id: 'b', type: 'parent', from: 'f', to: 'y' },
      { id: 'c', type: 'parent', from: 'm', to: 'y' },
    ]
    const two: Person[] = ['f', 'm', 'x', 'y'].map((id) => ({
      id, name: id, gender: id === 'm' ? 'female' : 'male', createdAt: 0,
    }))
    expect(describeRelation('x', 'y', two, onlyFather)).toBe('brother')
  })

  it('describes a spouse\'s sibling from the husband\'s side', () => {
    expect(relation('wife', 'brother')).toBe('husbandsBrother')
    expect(relation('wife', 'sister')).toBe('husbandsSister')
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

  it('describes a cousin\'s child as a cousin once removed instead of "relative"', () => {
    expect(describeKin('me', 'cousinsSon', people, relations)).toMatchObject({
      key: 'cousinRemoved',
      degree: 1,
      removed: 1,
    })
  })

  it('falls back to "relative" only when nothing fits', () => {
    // wife's brother's wife: a spouse of a spouse's relative, two marriages apart
    const extra: Person[] = [...people, { id: 'wbw', name: 'wbw', gender: 'female', createdAt: 0 }]
    const links: Relation[] = [...relations, { id: 's-wb', type: 'spouse', from: 'wifesBrother', to: 'wbw' }]
    expect(describeRelation('me', 'wbw', extra, links)).toBe('relative')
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

describe('relatives far up and down the tree', () => {
  // feroz -> naseer -> (muneer, tanveer); muneer -> (zaid, baber); tanveer -> abdullah; zaid -> zahra
  const names = ['feroz', 'naseer', 'muneer', 'tanveer', 'zaid', 'baber', 'abdullah', 'zahra']
  const tree: Person[] = names.map((id) => ({ id, name: id, gender: id === 'zahra' ? 'female' : 'male', createdAt: 0 }))
  const link = (from: string, to: string): Relation => ({ id: `${from}-${to}`, type: 'parent', from, to })
  const links = [
    link('feroz', 'naseer'), link('naseer', 'muneer'), link('naseer', 'tanveer'),
    link('muneer', 'zaid'), link('muneer', 'baber'), link('tanveer', 'abdullah'), link('zaid', 'zahra'),
  ]
  const kin = (to: string, from = 'zahra') => describeKin(from, to, tree, links)

  it('names a great-great-grandfather', () => {
    expect(kin('feroz')).toMatchObject({ key: 'ancestorMale', up: 4 })
  })
  it('names a father\'s first cousin, once removed', () => {
    expect(kin('abdullah')).toMatchObject({ key: 'cousinRemoved', degree: 1, removed: 1 })
  })
  it('still uses the named rules where they exist', () => {
    expect(kin('naseer')?.key).toBe('paternalGreatGrandfather')
    expect(kin('tanveer')?.key).toBe('grandfathersBrother')
    expect(kin('baber')?.key).toBe('fathersBrother')
  })
  it('reads the same tree from the other end', () => {
    expect(kin('zahra', 'feroz')).toMatchObject({ key: 'descendantFemale', down: 4 })
    expect(kin('zahra', 'abdullah')).toMatchObject({ key: 'cousinRemoved', degree: 1, removed: 1 })
  })
  it('names second cousins', () => {
    const more = [...tree, { id: 'x', name: 'x', gender: 'male' as const, createdAt: 0 }, { id: 'y', name: 'y', gender: 'male' as const, createdAt: 0 }]
    const moreLinks = [...links, link('abdullah', 'x'), link('zaid', 'y')]
    expect(describeKin('y', 'x', more, moreLinks)).toMatchObject({ key: 'cousinDegree', degree: 2, removed: 0 })
  })
  it('names a great-uncle and a great-nephew', () => {
    // feroz's other son is the brother of zahra's great-grandfather naseer
    const sibling = [...tree, { id: 'fb', name: 'fb', gender: 'male' as const, createdAt: 0 }]
    expect(describeKin('zahra', 'fb', sibling, [...links, link('feroz', 'fb')])).toMatchObject({
      key: 'distantUncleMale',
      up: 4,
    })
    const more = [...tree, { id: 'kid', name: 'kid', gender: 'male' as const, createdAt: 0 }]
    const moreLinks = [...links, link('zahra', 'kid')]
    expect(describeKin('baber', 'kid', more, moreLinks)).toMatchObject({ key: 'distantNephewMale' })
  })
  it('describes a spouse\'s distant relative and a relative\'s spouse', () => {
    const more = [...tree, { id: 'wife', name: 'wife', gender: 'female' as const, createdAt: 0 }]
    const married: Relation[] = [...links, { id: 'm', type: 'spouse', from: 'baber', to: 'wife' }]
    expect(describeKin('zahra', 'wife', more, married)).toMatchObject({ key: 'fathersBrothersWife' })
    const husband: Person[] = [...tree, { id: 'hub', name: 'hub', gender: 'male' as const, createdAt: 0 }]
    const wed: Relation[] = [...links, { id: 'm', type: 'spouse', from: 'zahra', to: 'hub' }]
    expect(describeKin('hub', 'feroz', husband, wed)).toMatchObject({ key: 'spousesRelative', of: { key: 'ancestorMale' } })
    expect(describeKin('zahra', 'hub', husband, wed)?.key).toBe('husband')
  })
})
