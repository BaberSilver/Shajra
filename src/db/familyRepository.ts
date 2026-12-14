import { db } from './db'
import type { FamilySnapshot, Gender, Person, Relation, RelationType } from '../domain/types'

/** The only place that talks to the database. Swap this to change storage. */
export const familyRepository = {
  async load(): Promise<FamilySnapshot> {
    const [people, relations] = await Promise.all([db.people.toArray(), db.relations.toArray()])
    return { version: 1, people, relations }
  },

  /** Replaces everything stored with the snapshot (used by undo and "remove the tree"). */
  async replaceAll(snapshot: FamilySnapshot): Promise<void> {
    await db.transaction('rw', db.people, db.relations, async () => {
      await db.people.clear()
      await db.relations.clear()
      await db.people.bulkAdd(snapshot.people)
      await db.relations.bulkAdd(snapshot.relations)
    })
  },

  async addPerson(name: string, gender: Gender, nameAlt?: string, photo?: string): Promise<Person> {
    const alt = nameAlt?.trim()
    const person: Person = {
      id: crypto.randomUUID(),
      name: name.trim(),
      ...(alt && { nameAlt: alt }),
      ...(photo && { photo }),
      gender,
      createdAt: Date.now(),
    }
    await db.people.add(person)
    return person
  },

  async updatePerson(id: string, changes: Partial<Omit<Person, 'id' | 'createdAt'>>): Promise<void> {
    await db.people.update(id, changes)
  },

  /** Saved positions are optional; clearing them returns to the automatic layout. */
  async clearPositions(): Promise<void> {
    await db.people.toCollection().modify((person) => {
      delete person.x
      delete person.y
    })
  },

  async removePerson(id: string): Promise<void> {
    await db.transaction('rw', db.people, db.relations, async () => {
      await db.people.delete(id)
      await db.relations.where('from').equals(id).delete()
      await db.relations.where('to').equals(id).delete()
    })
  },

  async removePeople(ids: string[]): Promise<void> {
    await db.transaction('rw', db.people, db.relations, async () => {
      await db.people.bulkDelete(ids)
      await db.relations.where('from').anyOf(ids).delete()
      await db.relations.where('to').anyOf(ids).delete()
    })
  },

  /** Saves the positions of several nodes at once (a group drag). */
  async movePeople(moves: { id: string; x: number; y: number }[]): Promise<void> {
    await db.transaction('rw', db.people, async () => {
      await Promise.all(moves.map(({ id, x, y }) => db.people.update(id, { x, y })))
    })
  },

  async addRelation(type: RelationType, from: string, to: string): Promise<Relation> {
    const relation: Relation = { id: crypto.randomUUID(), type, from, to }
    await db.relations.add(relation)
    return relation
  },

  async removeRelation(id: string): Promise<void> {
    await db.relations.delete(id)
  },

  /** Store reviewed changes: new records are added, edited ones are replaced by id. */
  async merge(snapshot: FamilySnapshot): Promise<void> {
    await db.transaction('rw', db.people, db.relations, async () => {
      await db.people.bulkPut(snapshot.people)
      await db.relations.bulkPut(snapshot.relations)
    })
  },
}
