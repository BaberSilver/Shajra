import { db } from './db'
import type { FamilySnapshot, Gender, Person, Relation, RelationType } from '../domain/types'

/** The only place that talks to the database. Swap this to change storage. */
export const familyRepository = {
  async load(): Promise<FamilySnapshot> {
    const [people, relations] = await Promise.all([db.people.toArray(), db.relations.toArray()])
    return { version: 1, people, relations }
  },

  async addPerson(name: string, gender: Gender): Promise<Person> {
    const person: Person = { id: crypto.randomUUID(), name: name.trim(), gender, createdAt: Date.now() }
    await db.people.add(person)
    return person
  },

  async removePerson(id: string): Promise<void> {
    await db.transaction('rw', db.people, db.relations, async () => {
      await db.people.delete(id)
      await db.relations.where('from').equals(id).delete()
      await db.relations.where('to').equals(id).delete()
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

  /** Merge a shared snapshot: existing ids are kept, new ones are added. */
  async merge(snapshot: FamilySnapshot): Promise<void> {
    await db.transaction('rw', db.people, db.relations, async () => {
      await db.people.bulkPut(snapshot.people)
      await db.relations.bulkPut(snapshot.relations)
    })
  },
}
