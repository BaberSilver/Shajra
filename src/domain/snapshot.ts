import { checkNewRelation } from './relationRules'
import type { FamilySnapshot, Gender, Person, Relation, RelationType } from './types'

const MAX_PEOPLE = 5000
const MAX_NAME_LENGTH = 200
const MAX_PHOTO_LENGTH = 100_000
const PHOTO_PATTERN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0

function parsePerson(raw: unknown): Person | null {
  if (!isRecord(raw)) return null
  const { id, name, nameAlt, gender, createdAt, photo } = raw
  if (!isText(id) || !isText(name) || name.length > MAX_NAME_LENGTH) return null
  if (gender !== 'male' && gender !== 'female') return null
  const alt = typeof nameAlt === 'string' ? nameAlt.trim().slice(0, MAX_NAME_LENGTH) : ''
  return {
    id,
    name: name.trim(),
    ...(alt && { nameAlt: alt }),
    ...(typeof photo === 'string' && photo.length <= MAX_PHOTO_LENGTH && PHOTO_PATTERN.test(photo) && { photo }),
    gender: gender as Gender,
    createdAt: typeof createdAt === 'number' && Number.isFinite(createdAt) ? createdAt : 0,
  }
}

function parseRelation(raw: unknown): Relation | null {
  if (!isRecord(raw)) return null
  const { id, type, from, to } = raw
  if (!isText(id) || !isText(from) || !isText(to) || from === to) return null
  if (type !== 'parent' && type !== 'spouse' && type !== 'elder') return null
  return { id, type: type as RelationType, from, to }
}

/**
 * Validates a shared file. Throws when the file is not a Shajra snapshot at
 * all; otherwise returns a clean copy: unknown fields are dropped, invalid or
 * duplicate entries are skipped, and links to people who are not in the file
 * are removed.
 */
export function parseSnapshot(data: unknown): FamilySnapshot {
  if (!isRecord(data) || data.version !== 1 || !Array.isArray(data.people) || !Array.isArray(data.relations)) {
    throw new Error('Not a Shajra file')
  }
  if (data.people.length > MAX_PEOPLE) throw new Error('Too many people')

  const people = new Map<string, Person>()
  for (const raw of data.people) {
    const person = parsePerson(raw)
    if (person && !people.has(person.id)) people.set(person.id, person)
  }

  const relations: Relation[] = []
  const ids = new Set<string>()
  for (const raw of data.relations) {
    const relation = parseRelation(raw)
    if (!relation || ids.has(relation.id) || !people.has(relation.from) || !people.has(relation.to)) continue
    ids.add(relation.id)
    relations.push(relation)
  }
  return { version: 1, people: [...people.values()], relations }
}

export type Change =
  | { key: string; kind: 'addPerson'; person: Person }
  | { key: string; kind: 'editPerson'; before: Person; after: Person }
  | { key: string; kind: 'addRelation'; relation: Relation }

/** Says "this incoming person is really that local person" (maps incoming id -> local id). */
export type PersonMapping = Record<string, string>

/** Suggests mappings for incoming people who match someone you already have (same name and gender). */
export function suggestMapping(local: FamilySnapshot, incoming: FamilySnapshot): PersonMapping {
  const localIds = new Set(local.people.map((p) => p.id))
  const taken = new Set<string>()
  const mapping: PersonMapping = {}
  for (const person of incoming.people) {
    if (localIds.has(person.id)) continue
    const twin = local.people.find(
      (p) =>
        !taken.has(p.id) &&
        !incoming.people.some((i) => i.id === p.id) &&
        p.gender === person.gender &&
        p.name.toLowerCase() === person.name.toLowerCase(),
    )
    if (twin) {
      mapping[person.id] = twin.id
      taken.add(twin.id)
    }
  }
  return mapping
}

export function remapPeople(incoming: FamilySnapshot, mapping: PersonMapping): FamilySnapshot {
  const to = (id: string) => mapping[id] ?? id
  const seen = new Set<string>()
  const people: Person[] = []
  for (const p of incoming.people) {
    const id = to(p.id)
    if (seen.has(id)) continue
    seen.add(id)
    people.push({ ...p, id })
  }
  const relations = incoming.relations
    .map((r) => ({ ...r, from: to(r.from), to: to(r.to) }))
    .filter((r) => r.from !== r.to)
  return { version: 1, people, relations }
}

/** A file without a photo never counts as a change: imports add or edit, they do not remove. */
const sameName = (existing: Person, incoming: Person) =>
  existing.name === incoming.name &&
  (existing.nameAlt ?? '') === (incoming.nameAlt ?? '') &&
  existing.gender === incoming.gender &&
  (!incoming.photo || incoming.photo === existing.photo)

const relationKey = (r: Pick<Relation, 'type' | 'from' | 'to'>) =>
  r.type === 'spouse' ? `spouse:${[r.from, r.to].sort().join('|')}` : `${r.type}:${r.from}>${r.to}`

/**
 * What would importing `incoming` change in `local`? Only additions and edits
 * are proposed - a file that lacks someone never deletes them from your tree.
 */
export function diffSnapshots(local: FamilySnapshot, incoming: FamilySnapshot): Change[] {
  const localById = new Map(local.people.map((p) => [p.id, p]))
  const changes: Change[] = []

  for (const person of incoming.people) {
    const existing = localById.get(person.id)
    if (!existing) {
      // Hand-placed positions belong to the sender's screen, not yours.
      changes.push({ key: `p:${person.id}`, kind: 'addPerson', person: { ...person, x: undefined, y: undefined } })
    } else if (!sameName(existing, person)) {
      const after: Person = {
        ...existing,
        name: person.name,
        nameAlt: person.nameAlt,
        gender: person.gender,
        photo: person.photo ?? existing.photo,
      }
      changes.push({ key: `e:${person.id}`, kind: 'editPerson', before: existing, after })
    }
  }

  const known = new Set(local.relations.map(relationKey))
  for (const relation of incoming.relations) {
    const key = relationKey(relation)
    if (known.has(key)) continue
    known.add(key)
    const id = local.relations.some((r) => r.id === relation.id) ? crypto.randomUUID() : relation.id
    changes.push({ key: `r:${relation.id}`, kind: 'addRelation', relation: { ...relation, id } })
  }
  return changes
}

/**
 * Turns the changes the user accepted into data to store. A link is skipped
 * when one of its people was not accepted or when it would break the tree.
 */
export function applyChanges(
  local: FamilySnapshot,
  changes: Change[],
): { snapshot: FamilySnapshot; skipped: number } {
  const people: Person[] = []
  const known = new Set(local.people.map((p) => p.id))
  for (const change of changes) {
    if (change.kind === 'addPerson') {
      people.push(change.person)
      known.add(change.person.id)
    } else if (change.kind === 'editPerson') {
      people.push(change.after)
    }
  }

  const relations: Relation[] = []
  let skipped = 0
  let current = local.relations
  for (const change of changes) {
    if (change.kind !== 'addRelation') continue
    const { type, from, to } = change.relation
    if (!known.has(from) || !known.has(to) || !checkNewRelation(current, type, from, to).ok) {
      skipped++
      continue
    }
    relations.push(change.relation)
    current = [...current, change.relation]
  }
  return { snapshot: { version: 1, people, relations }, skipped }
}
