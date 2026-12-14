import { create } from 'zustand'
import { familyRepository } from '../db/familyRepository'
import { checkNewRelation, unlinkedCoParents, type RelationCheck } from '../domain/relationRules'
import type { FamilySnapshot, Gender, Person, Relation, RelationType } from '../domain/types'

/** How many steps back undo can go. */
const MAX_HISTORY = 30

interface FamilyState {
  people: Person[]
  relations: Relation[]
  loaded: boolean
  /** Earlier states of the tree, newest last; undo pops the last one. */
  history: FamilySnapshot[]
  load: () => Promise<void>
  addPerson: (name: string, gender: Gender, nameAlt?: string, photo?: string) => Promise<Person>
  updatePerson: (id: string, changes: Pick<Partial<Person>, 'name' | 'nameAlt' | 'gender' | 'photo'>) => Promise<void>
  movePeople: (moves: { id: string; x: number; y: number }[]) => Promise<void>
  resetPositions: () => Promise<void>
  removePerson: (id: string) => Promise<void>
  /** Deletes several people (and their links) as one undoable step. */
  removePeople: (ids: string[]) => Promise<void>
  /**
   * Adds the link unless it would be invalid; the result says why not. A new parent is also
   * linked as spouse to the child's other parent(s), and `coupled` lists those people.
   */
  addRelation: (type: RelationType, from: string, to: string) => Promise<RelationCheck & { coupled?: string[] }>
  removeRelation: (id: string) => Promise<void>
  mergeSnapshot: (snapshot: FamilySnapshot) => Promise<void>
  /** Removes every person and link (undo brings them back). */
  resetTree: () => Promise<void>
  /** Puts the tree back the way it was before the last change. */
  undo: () => Promise<void>
}

export const useFamilyStore = create<FamilyState>((set, get) => {
  const refresh = async () => {
    const { people, relations } = await familyRepository.load()
    set({ people, relations, loaded: true })
  }

  /** Remember the current tree so the change about to be made can be undone. */
  const remember = () => {
    const { people, relations, history } = get()
    set({ history: [...history, { version: 1 as const, people, relations }].slice(-MAX_HISTORY) })
  }

  return {
    people: [],
    relations: [],
    loaded: false,
    history: [],
    load: refresh,
    addPerson: async (name, gender, nameAlt, photo) => {
      remember()
      const person = await familyRepository.addPerson(name, gender, nameAlt, photo)
      await refresh()
      return person
    },
    updatePerson: async (id, changes) => {
      remember()
      await familyRepository.updatePerson(id, {
        ...changes,
        ...(changes.name !== undefined && { name: changes.name.trim() }),
        ...(changes.nameAlt !== undefined && { nameAlt: changes.nameAlt.trim() || undefined }),
      })
      await refresh()
    },
    movePeople: async (moves) => {
      await familyRepository.movePeople(moves)
      await refresh()
    },
    resetPositions: async () => {
      remember()
      await familyRepository.clearPositions()
      await refresh()
    },
    removePerson: async (id) => {
      remember()
      await familyRepository.removePerson(id)
      await refresh()
    },
    removePeople: async (ids) => {
      remember()
      await familyRepository.removePeople(ids)
      await refresh()
    },
    addRelation: async (type, from, to) => {
      const check = checkNewRelation(get().relations, type, from, to)
      if (!check.ok) return check
      remember()
      await familyRepository.addRelation(type, from, to)
      // Two parents of the same child are a couple, (Undo takes back both links).
      const coupled = type === 'parent' ? unlinkedCoParents(get().relations, from, to) : []
      for (const other of coupled) await familyRepository.addRelation('spouse', from, other)
      await refresh()
      return { ...check, coupled }
    },
    removeRelation: async (id) => {
      remember()
      await familyRepository.removeRelation(id)
      await refresh()
    },
    mergeSnapshot: async (snapshot) => {
      remember()
      await familyRepository.merge(snapshot)
      await refresh()
    },
    resetTree: async () => {
      remember()
      await familyRepository.replaceAll({ version: 1, people: [], relations: [] })
      await refresh()
    },
    undo: async () => {
      const { history } = get()
      const previous = history.at(-1)
      if (!previous) return
      set({ history: history.slice(0, -1) })
      await familyRepository.replaceAll(previous)
      await refresh()
    },
  }
})
