import { create } from 'zustand'
import { familyRepository } from '../db/familyRepository'
import type { FamilySnapshot, Gender, Person, Relation, RelationType } from '../domain/types'

interface FamilyState {
  people: Person[]
  relations: Relation[]
  loaded: boolean
  load: () => Promise<void>
  addPerson: (name: string, gender: Gender) => Promise<Person>
  removePerson: (id: string) => Promise<void>
  addRelation: (type: RelationType, from: string, to: string) => Promise<void>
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
    addPerson: async (name, gender) => {
      const person = await familyRepository.addPerson(name, gender)
      await refresh()
      return person
    },
    removePerson: async (id) => {
      await familyRepository.removePerson(id)
      await refresh()
    },
    addRelation: async (type, from, to) => {
      const exists = get().relations.some(
        (r) =>
          r.type === type &&
          ((r.from === from && r.to === to) || (type === 'spouse' && r.from === to && r.to === from)),
      )
      if (from === to || exists) return
      await familyRepository.addRelation(type, from, to)
      await refresh()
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
