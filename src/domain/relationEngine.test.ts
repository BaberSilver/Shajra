import { describe, expect, it } from 'vitest'
import { describeAllKin, describeKin, describeRelation, findPath } from './relationEngine'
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
    ['chachaSon', 'fathersBrothersSon'],
    ['mamuDaughter', 'mothersBrothersDaughter'],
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
    // a grandparent's brother or sister is called grandfather / grandmother
    ['pgfBrother', 'fathersFather'],
    ['pgfSister', 'fathersMother'],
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

  it("calls a cousin's child a nephew, like a sibling's child", () => {
    expect(relation('me', 'cousinsSon')).toBe('brothersSon')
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
  const person = (id: string, gender: 'male' | 'female' = 'male'): Person => ({ id, name: id, gender, createdAt: 0 })
  const tree: Person[] = names.map((id) => person(id, id === 'zahra' ? 'female' : 'male'))
  const link = (from: string, to: string): Relation => ({ id: `${from}-${to}`, type: 'parent', from, to })
  const links = [
    link('feroz', 'naseer'), link('naseer', 'muneer'), link('naseer', 'tanveer'),
    link('muneer', 'zaid'), link('muneer', 'baber'), link('tanveer', 'abdullah'), link('zaid', 'zahra'),
  ]
  const kin = (to: string, from = 'zahra') => describeKin(from, to, tree, links)?.key

  it('names a great-great-grandfather', () => {
    expect(describeKin('zahra', 'feroz', tree, links)).toMatchObject({ key: 'ancestorMale', up: 4 })
  })
  it("calls her father's cousin a chacha, not a cousin removed", () => {
    expect(kin('abdullah')).toBe('fathersBrother')
  })
  it("calls her grandfather's brother a dada", () => {
    expect(kin('tanveer')).toBe('fathersFather')
  })
  it('still uses the named rules where they exist', () => {
    expect(kin('naseer')).toBe('paternalGreatGrandfather')
    expect(kin('baber')).toBe('fathersBrother')
  })
  it('reads the same tree from the other end', () => {
    expect(describeKin('feroz', 'zahra', tree, links)).toMatchObject({ key: 'descendantFemale', down: 4 })
    // a cousin's daughter is a niece
    expect(kin('zahra', 'abdullah')).toBe('brothersDaughter')
  })
  it('calls cousins of any degree just cousins', () => {
    const more = [...tree, person('x'), person('y')]
    const moreLinks = [...links, link('abdullah', 'x'), link('zaid', 'y')]
    expect(describeKin('y', 'x', more, moreLinks)?.key).toBe('cousinMale')
  })
  it("calls a great-grandfather's brother a great-grandfather", () => {
    const more = [...tree, person('fb')]
    expect(describeKin('zahra', 'fb', more, [...links, link('feroz', 'fb')])?.key).toBe('paternalGreatGrandfather')
  })
  it("calls a brother's grandchild a grandchild", () => {
    const more = [...tree, person('kid')]
    // zahra's child is the grandchild of baber's brother zaid
    expect(describeKin('baber', 'kid', more, [...links, link('zahra', 'kid')])?.key).toBe('daughtersSon')
  })
  it("describes a spouse's distant relative and a relative's spouse", () => {
    const more = [...tree, person('wife', 'female')]
    const married: Relation[] = [...links, { id: 'm', type: 'spouse', from: 'baber', to: 'wife' }]
    expect(describeKin('zahra', 'wife', more, married)?.key).toBe('fathersBrothersWife')
    const husband = [...tree, person('hub')]
    const wed: Relation[] = [...links, { id: 'm', type: 'spouse', from: 'zahra', to: 'hub' }]
    expect(describeKin('hub', 'feroz', husband, wed)).toMatchObject({ key: 'spousesRelative', of: { key: 'ancestorMale' } })
    expect(describeKin('zahra', 'hub', husband, wed)?.key).toBe('husband')
  })
})

describe('older and younger', () => {
  // father -> me, sister, uncle(brother of father); grandfather -> father, uncle
  const people: Person[] = [
    { id: 'gf', name: 'Gf', gender: 'male', createdAt: 0 },
    { id: 'f', name: 'F', gender: 'male', createdAt: 0 },
    { id: 'u', name: 'U', gender: 'male', createdAt: 0 },
    { id: 'me', name: 'Me', gender: 'male', createdAt: 0 },
    { id: 'sis', name: 'Sis', gender: 'female', createdAt: 0 },
    { id: 'bro', name: 'Bro', gender: 'male', createdAt: 0 },
  ]
  const link = (type: Relation['type'], from: string, to: string): Relation => ({ id: `${type}${from}${to}`, type, from, to })
  const family = [
    link('parent', 'gf', 'f'), link('parent', 'gf', 'u'),
    link('parent', 'f', 'me'), link('parent', 'f', 'sis'), link('parent', 'f', 'bro'),
  ]
  const kin = (target: string, extra: Relation[] = []) => describeRelation('me', target, people, [...family, ...extra])

  it('keeps the plain word until someone says who is older', () => {
    expect(kin('bro')).toBe('brother')
    expect(kin('u')).toBe('fathersBrother')
  })

  it('splits siblings into elder and younger', () => {
    expect(kin('bro', [link('elder', 'bro', 'me')])).toBe('elderBrother')
    expect(kin('bro', [link('elder', 'me', 'bro')])).toBe('youngerBrother')
    expect(kin('sis', [link('elder', 'sis', 'me')])).toBe('elderSister')
  })

  it("tells the father's elder brother (taya) from the younger (chacha)", () => {
    expect(kin('u', [link('elder', 'u', 'f')])).toBe('fathersElderBrother')
    expect(kin('u', [link('elder', 'f', 'u')])).toBe('fathersYoungerBrother')
  })

  it('follows chains: A older than B older than me means A is older than me', () => {
    expect(kin('bro', [link('elder', 'bro', 'sis'), link('elder', 'sis', 'me')])).toBe('elderBrother')
  })
})

describe('first cousins by side', () => {
  const g = (id: string, gender: Gender): Person => ({ id, name: id, gender, createdAt: 0 })
  const rel = (from: string, to: string): Relation => ({ id: `${from}-${to}`, type: 'parent', from, to })
  // grandparent -> [parent, uncleOrAunt]; parent -> me; uncleOrAunt -> cousin
  const cousin = (parent: Gender, uncle: Gender, cousinGender: Gender) =>
    describeKin(
      'me',
      'c',
      [g('gp', 'male'), g('p', parent), g('u', uncle), g('me', 'male'), g('c', cousinGender)],
      [rel('gp', 'p'), rel('gp', 'u'), rel('p', 'me'), rel('u', 'c')],
    )?.key

  it('names each of the four sides, for sons and daughters', () => {
    expect(cousin('male', 'male', 'male')).toBe('fathersBrothersSon')
    expect(cousin('male', 'female', 'female')).toBe('fathersSistersDaughter')
    expect(cousin('female', 'male', 'female')).toBe('mothersBrothersDaughter')
    expect(cousin('female', 'female', 'male')).toBe('mothersSistersSon')
  })
})

describe('more than one relation', () => {
  const person = (id: string, gender: Gender): Person => ({ id, name: id, gender, createdAt: 0 })
  const link = (type: Relation['type'], from: string, to: string): Relation => ({ id: `${type}-${from}-${to}`, type, from, to })

  it('shows grandson and also husband of the granddaughter', () => {
    // me -> son -> grandson t; me -> daughter -> granddaughter g; t is married to g
    const people = ['me', 'son', 'dau'].map((id) => person(id, id === 'dau' ? 'female' : 'male')).concat([person('t', 'male'), person('g', 'female')])
    const relations = [
      link('parent', 'me', 'son'), link('parent', 'me', 'dau'),
      link('parent', 'son', 't'), link('parent', 'dau', 'g'), link('spouse', 't', 'g'),
    ]
    const all = describeAllKin('me', 't', people, relations)
    expect(all.map((d) => d.key)).toEqual(['sonsSon', 'relativesSpouse'])
    expect(all[1].of?.key).toBe('daughtersDaughter')
  })

  it('does not call a real parent a stepparent just because the parents are married', () => {
    const people = [person('me', 'male'), person('f', 'male'), person('m', 'female')]
    const relations = [link('parent', 'f', 'me'), link('parent', 'm', 'me'), link('spouse', 'f', 'm')]
    expect(describeAllKin('me', 'f', people, relations).map((d) => d.key)).toEqual(['father'])
    expect(describeAllKin('me', 'm', people, relations).map((d) => d.key)).toEqual(['mother'])
  })

  it('lists one entry when there is only one way, and none when not connected', () => {
    const people = [person('a', 'male'), person('b', 'male'), person('z', 'male')]
    expect(describeAllKin('a', 'b', people, [link('parent', 'a', 'b')]).map((d) => d.key)).toEqual(['son'])
    expect(describeAllKin('a', 'z', people, [link('parent', 'a', 'b')])).toEqual([])
  })
})
