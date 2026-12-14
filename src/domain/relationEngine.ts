import { isOlder } from './relationRules'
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
  // A grandparent's brother or sister is called grandfather / grandmother too.
  PPPC: ({ via, target }) =>
    isMale(via[0])
      ? pick(target, 'fathersFather', 'fathersMother')
      : pick(target, 'mothersFather', 'mothersMother'),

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
  // First cousins are named by the parent they come through: chacha zaad, phupho zaad, mamu zaad, khala zaad.
  PPCC: ({ via, target }) => {
    const sides: Record<string, [KinKey, KinKey]> = {
      'male-male': ['fathersBrothersSon', 'fathersBrothersDaughter'],
      'male-female': ['fathersSistersSon', 'fathersSistersDaughter'],
      'female-male': ['mothersBrothersSon', 'mothersBrothersDaughter'],
      'female-female': ['mothersSistersSon', 'mothersSistersDaughter'],
    }
    const [son, daughter] = sides[`${via[0].gender}-${via[2].gender}`]
    return pick(target, son, daughter)
  },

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
    } else if (r.type === 'spouse') {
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

/**
 * A kin key plus the numbers needed to word it, for relatives too far out to
 * have a name of their own ("great-great-grandfather").
 */
export interface KinDetail {
  key: KinKey
  /** generations from me up to the shared ancestor */
  up?: number
  /** generations from the shared ancestor down to the target */
  down?: number
  /** for "spouse's X" and "X's spouse": the description of X */
  of?: KinDetail
}

/** Blood relatives are always "up some parents, then down some children". */
const BLOOD_PATH = /^P*C*$/

/**
 * Everyday naming for blood relatives that have no rule of their own. People
 * are named by generation, not by how the family branches: a cousin of your
 * father is a chacha, a brother of your grandfather is a dada, and a cousin's
 * child is a nephew or niece.
 */
function describeBlood(up: number, down: number, via: Person[], target: Person): KinKey | KinDetail | null {
  const gap = up - down // positive: older than me, negative: younger
  const paternal = isMale(via[0])
  const ancestorOrDescendant = (key: [KinKey, KinKey], n: { up: number } | { down: number }): KinDetail => ({
    key: pick(target, key[0], key[1]),
    ...n,
  })

  if (gap === 0) return up >= 2 ? pick(target, 'cousinMale', 'cousinFemale') : null
  if (gap === 1) return paternal ? pick(target, 'fathersBrother', 'fathersSister') : pick(target, 'mothersBrother', 'mothersSister')
  if (gap === 2) return paternal ? pick(target, 'fathersFather', 'fathersMother') : pick(target, 'mothersFather', 'mothersMother')
  if (gap === 3) {
    return paternal
      ? pick(target, 'paternalGreatGrandfather', 'paternalGreatGrandmother')
      : pick(target, 'maternalGreatGrandfather', 'maternalGreatGrandmother')
  }
  if (gap > 3) return ancestorOrDescendant(['ancestorMale', 'ancestorFemale'], { up: gap })

  // Younger than me. `sameLevel` is the person on the other branch at my own
  // generation (my sibling or cousin); `child` is the one a generation below.
  const sameLevel = via[2 * up - 1]
  const child = via[2 * up]
  if (up === 0) return down >= 4 ? ancestorOrDescendant(['descendantMale', 'descendantFemale'], { down }) : null
  if (gap === -1) {
    return isMale(sameLevel) ? pick(target, 'brothersSon', 'brothersDaughter') : pick(target, 'sistersSon', 'sistersDaughter')
  }
  if (gap === -2) {
    return isMale(child) ? pick(target, 'sonsSon', 'sonsDaughter') : pick(target, 'daughtersSon', 'daughtersDaughter')
  }
  if (gap === -3) {
    return isMale(child)
      ? pick(target, 'greatGrandsonViaSon', 'greatGranddaughterViaSon')
      : pick(target, 'greatGrandsonViaDaughter', 'greatGranddaughterViaDaughter')
  }
  return ancestorOrDescendant(['descendantMale', 'descendantFemale'], { down: -gap })
}

const isUsefulKin = (d: KinDetail | null): d is KinDetail => d !== null && d.key !== 'relative' && d.key !== 'self'

/** Keys that split in two once we know who is older: [target is older, target is younger]. */
const BY_AGE: Partial<Record<KinKey, [KinKey, KinKey]>> = {
  brother: ['elderBrother', 'youngerBrother'],
  sister: ['elderSister', 'youngerSister'],
  fathersBrother: ['fathersElderBrother', 'fathersYoungerBrother'],
}

/** Uses "older than" links, when someone has added them, to pick the more exact word. */
function byAge(key: KinKey, referenceId: string, target: Person, relations: Relation[]): KinKey {
  const split = BY_AGE[key]
  if (!split) return key
  if (isOlder(target.id, referenceId, relations)) return split[0]
  if (isOlder(referenceId, target.id, relations)) return split[1]
  return key
}

/** What is `targetId` to `meId`? Includes the numbers for far-out relatives. */
export function describeKin(
  meId: string,
  targetId: string,
  people: Person[],
  relations: Relation[],
): KinDetail | null {
  if (meId === targetId) return { key: 'self' }
  const hops = findPath(meId, targetId, people, relations)
  return hops && describePath(hops, meId, people, relations)
}

/** Words one particular path from `meId` to its last person. */
function describePath(hops: Hop[], meId: string, people: Person[], relations: Relation[]): KinDetail {
  const targetId = hops[hops.length - 1].person.id
  const signature = hops.map((h) => h.step).join('')
  const via = hops.map((h) => h.person)
  const target = via[via.length - 1]

  const rule = RULES[signature]
  // Age is compared with me (siblings) or with my father (his brothers: taya is older, chacha younger).
  const refine = (key: KinKey) => byAge(key, signature === 'PPC' ? via[0].id : meId, target, relations)
  if (rule) return { key: refine(rule({ via, target, meId, relations })) }

  if (BLOOD_PATH.test(signature)) {
    const up = signature.indexOf('C') === -1 ? signature.length : signature.indexOf('C')
    const blood = describeBlood(up, signature.length - up, via, target)
    if (blood) return typeof blood === 'string' ? { key: refine(blood) } : blood
  }

  // A spouse's relative: describe them from the spouse's point of view.
  if (signature.startsWith('S') && !signature.slice(1).includes('S')) {
    const of = describeKin(via[0].id, targetId, people, relations)
    if (isUsefulKin(of)) return { key: 'spousesRelative', of }
  }
  // A relative's spouse: describe the relative, then add "spouse of".
  if (signature.endsWith('S') && !signature.slice(0, -1).includes('S') && via.length >= 2) {
    const of = describeKin(meId, via[via.length - 2].id, people, relations)
    if (isUsefulKin(of)) return { key: 'relativesSpouse', of }
  }

  return { key: 'relative' }
}

/** Longest chain of links walked when looking for further ways two people are related. */
const MAX_EXTRA_HOPS = 6
/** Stops a huge, tangled family from making the search slow. */
const MAX_STEPS = 20000
/**
 * Step relatives are an artefact of taking a longer way round (my mother's husband is my
 * father, not my stepfather), and "relative" says nothing; neither is shown as an extra.
 */
const NOT_AN_EXTRA = new Set<KinKey>(['relative', 'self', 'stepFather', 'stepMother', 'stepSon', 'stepDaughter'])

/** Every simple path from `fromId` to `toId` of at most `MAX_EXTRA_HOPS` links, shortest first. */
function findPaths(fromId: string, toId: string, people: Person[], relations: Relation[]): Hop[][] {
  const byId = new Map(people.map((p) => [p.id, p]))
  const found: Hop[][] = []
  const visited = new Set([fromId])
  let steps = 0

  const walk = (current: string, trail: Hop[]) => {
    if (steps++ > MAX_STEPS) return
    if (current === toId) {
      found.push(trail)
      return
    }
    if (trail.length >= MAX_EXTRA_HOPS) return
    for (const next of neighbours(current, relations)) {
      const person = byId.get(next.id)
      if (!person || visited.has(next.id)) continue
      visited.add(next.id)
      walk(next.id, [...trail, { step: next.step, person }])
      visited.delete(next.id)
    }
  }
  walk(fromId, [])
  return found.sort((a, b) => a.length - b.length)
}

/**
 * Every different way `targetId` is related to `meId`, closest first. Usually one,
 * but someone can be both your grandson and the husband of your granddaughter.
 */
export function describeAllKin(
  meId: string,
  targetId: string,
  people: Person[],
  relations: Relation[],
  limit = 3,
): KinDetail[] {
  const first = describeKin(meId, targetId, people, relations)
  if (!first) return []
  const result = [first]
  const seen = new Set([kinId(first)])
  if (meId === targetId) return result

  for (const hops of findPaths(meId, targetId, people, relations)) {
    if (result.length >= limit) break
    const detail = describePath(hops, meId, people, relations)
    if (NOT_AN_EXTRA.has(detail.key) || seen.has(kinId(detail))) continue
    seen.add(kinId(detail))
    result.push(detail)
  }
  return result
}

/** Two details that read the same count as one. */
const kinId = (d: KinDetail): string => `${d.key}:${d.up ?? ''}:${d.down ?? ''}:${d.of ? kinId(d.of) : ''}`

/** What is `targetId` to `meId`? Returns a KinKey, or null when not connected. */
export function describeRelation(
  meId: string,
  targetId: string,
  people: Person[],
  relations: Relation[],
): KinKey | null {
  return describeKin(meId, targetId, people, relations)?.key ?? null
}
