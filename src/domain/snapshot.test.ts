import { describe, expect, it } from 'vitest'
import { applyChanges, diffSnapshots, parseSnapshot, remapPeople, suggestMapping } from './snapshot'
import type { FamilySnapshot, Person, Relation } from './types'

const person = (id: string, name: string, gender: 'male' | 'female' = 'male'): Person => ({ id, name, gender, createdAt: 1 })
const parent = (from: string, to: string): Relation => ({ id: `r-${from}-${to}`, type: 'parent', from, to })
const snap = (people: Person[], relations: Relation[] = []): FamilySnapshot => ({ version: 1, people, relations })

describe('parseSnapshot', () => {
  it('accepts a valid file and drops unknown fields', () => {
    const result = parseSnapshot({
      version: 1,
      people: [{ id: 'a', name: ' Ali ', gender: 'male', createdAt: 5, evil: 'x' }],
      relations: [],
    })
    expect(result.people).toEqual([{ id: 'a', name: 'Ali', gender: 'male', createdAt: 5 }])
  })
  it.each([null, 'text', [], { version: 2, people: [], relations: [] }, { version: 1, people: {}, relations: [] }])(
    'throws for %j',
    (bad) => expect(() => parseSnapshot(bad)).toThrow(),
  )
  it('skips invalid people, duplicate ids and bad genders', () => {
    const result = parseSnapshot({
      version: 1,
      people: [
        { id: 'a', name: 'A', gender: 'male' },
        { id: 'a', name: 'Again', gender: 'male' },
        { id: 'b', name: '', gender: 'male' },
        { id: 'c', name: 'C', gender: 'other' },
        42,
      ],
      relations: [],
    })
    expect(result.people.map((p) => p.name)).toEqual(['A'])
  })
  it('removes dangling, self and malformed relations', () => {
    const result = parseSnapshot({
      version: 1,
      people: [
        { id: 'a', name: 'A', gender: 'male' },
        { id: 'b', name: 'B', gender: 'male' },
      ],
      relations: [
        { id: '1', type: 'parent', from: 'a', to: 'b' },
        { id: '2', type: 'parent', from: 'a', to: 'ghost' },
        { id: '3', type: 'spouse', from: 'a', to: 'a' },
        { id: '4', type: 'sibling', from: 'a', to: 'b' },
      ],
    })
    expect(result.relations.map((r) => r.id)).toEqual(['1'])
  })
})

describe('diffSnapshots', () => {
  const local = snap([person('a', 'Ali'), person('b', 'Bilal')], [parent('a', 'b')])

  it('finds nothing when the files match', () => {
    expect(diffSnapshots(local, local)).toEqual([])
  })
  it('proposes new people, edits and links - never deletions', () => {
    const incoming = snap(
      [person('a', 'Ali Khan'), person('c', 'Chand')],
      [parent('a', 'c')],
    )
    const kinds = diffSnapshots(local, incoming).map((c) => c.kind)
    expect([...kinds].sort()).toEqual(['addPerson', 'addRelation', 'editPerson'])
  })
  it('treats an existing link with another id as the same link', () => {
    const incoming = snap(local.people, [{ id: 'other-id', type: 'parent', from: 'a', to: 'b' }])
    expect(diffSnapshots(local, incoming)).toEqual([])
  })
  it('treats a spouse link in either direction as the same link', () => {
    const married = snap(local.people, [{ id: 's1', type: 'spouse', from: 'a', to: 'b' }])
    const flipped = snap(local.people, [{ id: 's2', type: 'spouse', from: 'b', to: 'a' }])
    expect(diffSnapshots(married, flipped)).toEqual([])
  })
  it('does not carry the sender\'s node positions', () => {
    const incoming = snap([{ ...person('z', 'Zed'), x: 10, y: 20 }])
    const [change] = diffSnapshots(snap([]), incoming)
    expect(change.kind === 'addPerson' && change.person.x).toBeUndefined()
  })
})

describe('mapping an incoming person to someone you already have', () => {
  const local = snap([person('me', 'Bilal')])
  const incoming = snap([person('theirs', 'bilal'), person('dad', 'Karim')], [parent('dad', 'theirs')])

  it('suggests people with the same name and gender', () => {
    expect(suggestMapping(local, incoming)).toEqual({ theirs: 'me' })
  })
  it('does not suggest a different gender', () => {
    expect(suggestMapping(snap([person('me', 'Bilal', 'female')]), incoming)).toEqual({})
  })
  it('rewires links so the shared tree attaches to your own entry', () => {
    const merged = remapPeople(incoming, { theirs: 'me' })
    const changes = diffSnapshots(local, merged)
    expect(changes.filter((c) => c.kind === 'addPerson')).toHaveLength(1)
    const link = changes.find((c) => c.kind === 'addRelation')
    expect(link?.kind === 'addRelation' && link.relation).toMatchObject({ from: 'dad', to: 'me' })
  })
})

describe('applyChanges', () => {
  const local = snap([person('a', 'Ali')])

  it('skips links whose person was not accepted', () => {
    const incoming = snap([person('a', 'Ali'), person('c', 'Chand')], [parent('a', 'c')])
    const link = diffSnapshots(local, incoming).filter((c) => c.kind === 'addRelation')
    const { snapshot, skipped } = applyChanges(local, link)
    expect(snapshot.relations).toEqual([])
    expect(skipped).toBe(1)
  })
  it('skips links that would create an ancestor cycle', () => {
    const tree = snap([person('a', 'A'), person('b', 'B')], [parent('a', 'b')])
    const back = snap(tree.people, [parent('b', 'a')])
    const { snapshot, skipped } = applyChanges(tree, diffSnapshots(tree, back))
    expect(snapshot.relations).toEqual([])
    expect(skipped).toBe(1)
  })
  it('keeps your own node position when a name is edited', () => {
    const placed = snap([{ ...person('a', 'Ali'), x: 5, y: 6 }])
    const [edit] = diffSnapshots(placed, snap([person('a', 'Ali Khan')]))
    const { snapshot } = applyChanges(placed, [edit])
    expect(snapshot.people[0]).toMatchObject({ name: 'Ali Khan', x: 5, y: 6 })
  })
})

describe('photos', () => {
  const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='

  it('keeps a valid photo and drops anything that is not a small image data URL', () => {
    const kept = parseSnapshot({ ...snap([{ ...person('a', 'Ali'), photo }]) })
    expect(kept.people[0].photo).toBe(photo)
    for (const bad of ['http://example.com/x.jpg', 'data:text/html;base64,PGI+', 'javascript:alert(1)', 'data:image/jpeg;base64,' + 'A'.repeat(100_001)]) {
      expect(parseSnapshot(snap([{ ...person('a', 'Ali'), photo: bad }])).people[0].photo).toBeUndefined()
    }
  })

  it('proposes a new photo as an edit, but a file without photos changes nothing', () => {
    const local = snap([person('a', 'Ali')])
    expect(diffSnapshots(local, snap([{ ...person('a', 'Ali'), photo }]))).toHaveLength(1)
    const withPhoto = snap([{ ...person('a', 'Ali'), photo }])
    expect(diffSnapshots(withPhoto, snap([person('a', 'Ali')]))).toHaveLength(0)
  })
})
