import type { KinKey, Person, Relation } from './types'

/**
 * Relation engine.
 *
 * 1. Find the shortest path between two people over the stored edges.
 * 2. Describe the path as steps: P (to a parent), C (to a child), S (to a spouse).
 * 3. Look the step signature up in RULES to get a language-neutral KinKey.
 *
 * Translating a KinKey into English / Urdu is the job of the i18n layer, so
 * adding a language never touches this file.
 */

type Step = 'P' | 'C' | 'S'

interface Hop {
  step: Step
  person: Person
}

interface RuleContext {
  /** people along the path; via[via.length - 1] is the target */
  via: Person[]
  target: Person
  meId: string
  relations: Relation[]
}

const isMale = (p: Person) => p.gender === 'male'
const pick = (p: Person, male: KinKey, female: KinKey): KinKey => (isMale(p) ? male : female)

const parentIds = (id: string, relations: Relation[]) =>
  new Set(relations.filter((r) => r.type === 'parent' && r.to === id).map((r) => r.from))

/**
 * Half-siblings share some, but not all, known parents. If either side has
 * no recorded extra parent we cannot tell, so we assume full siblings.
 */
function isHalfSibling(meId: string, targetId: string, relations: Relation[]): boolean {
  const mine = parentIds(meId, relations)
  const theirs = parentIds(targetId, relations)
  return [...mine].some((id) => !theirs.has(id)) && [...theirs].some((id) => !mine.has(id))
}

const RULES: Record<string, (c: RuleContext) => KinKey> = {
  P: ({ target }) => pick(target, 'father', 'mother'),
  C: ({ target }) => pick(target, 'son', 'daughter'),
  S: ({ target }) => pick(target, 'husband', 'wife'),
  PC: ({ target, meId, relations }) =>
    isHalfSibling(meId, target.id, relations)
      ? pick(target, 'halfBrother', 'halfSister')
      : pick(target, 'brother', 'sister'),

  // Step relatives: a parent's other spouse, a spouse's other child.
  PS: ({ target }) => pick(target, 'stepFather', 'stepMother'),
  SC: ({ target }) => pick(target, 'stepSon', 'stepDaughter'),

  // A spouse's siblings
  SPC: ({ via, target }) =>
    isMale(via[0])
      ? pick(target, 'husbandsBrother', 'husbandsSister')
      : pick(target, 'wifesBrother', 'wifesSister'),

  // One generation further up and down
  PPP: ({ via, target }) =>
    isMale(via[0])
      ? pick(target, 'paternalGreatGrandfather', 'paternalGreatGrandmother')
      : pick(target, 'maternalGreatGrandfather', 'maternalGreatGrandmother'),
  CCC: ({ via, target }) =>
    isMale(via[0])
      ? pick(target, 'greatGrandsonViaSon', 'greatGranddaughterViaSon')
      : pick(target, 'greatGrandsonViaDaughter', 'greatGranddaughterViaDaughter'),
  PPPC: ({ via, target }) =>
    isMale(via[1])
      ? pick(target, 'grandfathersBrother', 'grandfathersSister')
      : pick(target, 'grandmothersBrother', 'grandmothersSister'),

  PP: ({ via, target }) =>
    isMale(via[0])
      ? pick(target, 'fathersFather', 'fathersMother')
      : pick(target, 'mothersFather', 'mothersMother'),
  CC: ({ via, target }) =>
    isMale(via[0])
      ? pick(target, 'sonsSon', 'sonsDaughter')
      : pick(target, 'daughtersSon', 'daughtersDaughter'),

  PPC: ({ via, target }) =>
    isMale(via[0])
      ? pick(target, 'fathersBrother', 'fathersSister')
      : pick(target, 'mothersBrother', 'mothersSister'),
  PPCS: ({ via }) => {
    const paternal = isMale(via[0])
    const uncleOrAunt = via[2]
    if (isMale(uncleOrAunt)) return paternal ? 'fathersBrothersWife' : 'mothersBrothersWife'
    return paternal ? 'fathersSistersHusband' : 'mothersSistersHusband'
  },
  PPCC: ({ target }) => pick(target, 'cousinMale', 'cousinFemale'),

  PCC: ({ via, target }) =>
    isMale(via[1])
      ? pick(target, 'brothersSon', 'brothersDaughter')
      : pick(target, 'sistersSon', 'sistersDaughter'),
  PCS: ({ via }) => (isMale(via[1]) ? 'brothersWife' : 'sistersHusband'),

  SP: ({ target }) => pick(target, 'fatherInLaw', 'motherInLaw'),
  CS: ({ target }) => pick(target, 'sonInLaw', 'daughterInLaw'),
}

function neighbours(personId: string, relations: Relation[]): { id: string; step: Step }[] {
  const result: { id: string; step: Step }[] = []
  for (const r of relations) {
    if (r.type === 'parent') {
      if (r.to === personId) result.push({ id: r.from, step: 'P' })
      if (r.from === personId) result.push({ id: r.to, step: 'C' })
    } else {
      if (r.from === personId) result.push({ id: r.to, step: 'S' })
      if (r.to === personId) result.push({ id: r.from, step: 'S' })
    }
  }
  return result
}

/** Breadth-first search: shortest path, so the closest relation wins. */
export function findPath(
  fromId: string,
  toId: string,
  people: Person[],
  relations: Relation[],
): Hop[] | null {
  const byId = new Map(people.map((p) => [p.id, p]))
  if (!byId.has(fromId) || !byId.has(toId)) return null

  const previous = new Map<string, { id: string; step: Step } | null>([[fromId, null]])
  const queue = [fromId]

  while (queue.length > 0) {
    const current = queue.shift()!
    if (current === toId) break
    for (const next of neighbours(current, relations)) {
      if (previous.has(next.id) || !byId.has(next.id)) continue
      previous.set(next.id, { id: current, step: next.step })
      queue.push(next.id)
    }
  }

  if (!previous.has(toId)) return null

  const hops: Hop[] = []
  let cursor = toId
  while (cursor !== fromId) {
    const link = previous.get(cursor)!
    hops.unshift({ step: link.step, person: byId.get(cursor)! })
    cursor = link.id
  }
  return hops
}

/** What is `targetId` to `meId`? Returns a KinKey, or null when not connected. */
export function describeRelation(
  meId: string,
  targetId: string,
  people: Person[],
  relations: Relation[],
): KinKey | null {
  if (meId === targetId) return 'self'
  const hops = findPath(meId, targetId, people, relations)
  if (!hops) return null

  const signature = hops.map((h) => h.step).join('')
  const rule = RULES[signature]
  if (!rule) return 'relative'

  const via = hops.map((h) => h.person)
  return rule({ via, target: via[via.length - 1], meId, relations })
}
