import Dexie, { type EntityTable } from 'dexie'
import type { Person, Relation } from '../domain/types'

/** Local-only storage (IndexedDB). Nothing leaves the device. */
class ShajraDatabase extends Dexie {
  people!: EntityTable<Person, 'id'>
  relations!: EntityTable<Relation, 'id'>

  constructor() {
    super('shajra')
    // Add a new version() block here when the schema changes (e.g. photos).
    this.version(1).stores({
      people: 'id, name',
      relations: 'id, from, to, type',
    })
    // v2: people may carry `nameAlt` and a saved position (`x`, `y`). None of
    // them is indexed, so the stores are unchanged and old records keep working.
    this.version(2).stores({
      people: 'id, name',
      relations: 'id, from, to, type',
    })
    // v3: people may carry `photo` (a small data URL). Not indexed, so the stores are unchanged.
    this.version(3).stores({
      people: 'id, name',
      relations: 'id, from, to, type',
    })
  }
}

export const db = new ShajraDatabase()
