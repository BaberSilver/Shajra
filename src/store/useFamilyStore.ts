import { create } from 'zustand'
import { familyRepository } from '../db/familyRepository'
import { checkNewRelation, type RelationCheck } from '../domain/relationRules'
import type { FamilySnapshot, Gender, Person, Relation, RelationType } from '../domain/types'

interface FamilyState {
  people: Person[]
  relations: Relation[]
  loaded: boolean
  load: () => Promise<void>
  addPerson: (name: string, gender: Gender, nameAlt?: string) => Promise<Person>
  updatePerson: (id: string, changes: Pick<Partial<Person>, 'name' | 'nameAlt' | 'gender'>) => Promise<void>
  movePerson: (id: string, x: number, y: number) => Promise<void>
  resetPositions: () => Promise<void>
  removePerson: (id: string) => Promise<void>
  /** Adds the link unless it would be invalid; the result says why not. */
  addRelation: (type: RelationType, from: string, to: string) => Promise<RelationCheck>
  removeRelation: (id: string) => Promise<void>
  mergeSnapshot: (snapshot: FamilySnapshot) => Promise<void>
}

export const useFamilyStore = create<FamilyState>((set, get) => {
  const refresh = async () => {
    const { people, relations } = await familyRepository.load()
    set({ people, relations, loaded: true })
  }

  return {
    people: [],
    relations: [],
    loaded: false,
    load: refresh,
    addPerson: async (name, gender, nameAlt) => {
      const person = await familyRepository.addPerson(name, gender, nameAlt)
      await refresh()
      return person
    },
    updatePerson: async (id, changes) => {
      await familyRepository.updatePerson(id, {
        ...changes,
        ...(changes.name !== undefined && { name: changes.name.trim() }),
        ...(changes.nameAlt !== undefined && { nameAlt: changes.nameAlt.trim() || undefined }),
      })
      await refresh()
    },
    movePerson: async (id, x, y) => {
      await familyRepository.updatePerson(id, { x, y })
      await refresh()
    },
    resetPositions: async () => {
      await familyRepository.clearPositions()
      await refresh()
    },
    removePerson: async (id) => {
      await familyRepository.removePerson(id)
      await refresh()
    },
    addRelation: async (type, from, to) => {
      const check = checkNewRelation(get().relations, type, from, to)
      if (!check.ok) return check
      await familyRepository.addRelation(type, from, to)
      await refresh()
      return check
    },
    removeRelation: async (id) => {
      await familyRepository.removeRelation(id)
      await refresh()
    },
    mergeSnapshot: async (snapshot) => {
      await familyRepository.merge(snapshot)
      await refresh()
    },
  }
})
