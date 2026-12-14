export type Gender = 'male' | 'female'

/**
 * A person in the registry.
 * To add new data later (e.g. a photo), add an optional field here and bump
 * the Dexie schema version in db/db.ts - existing records keep working.
 */
export interface Person {
  id: string
  name: string
  /** The same name in the other script (Urdu or English); search matches both. */
  nameAlt?: string
  gender: Gender
  createdAt: number
  /** Small square picture as a data URL (see services/photo.ts); kept as text so it travels in the share file. */
  photo?: string
  /** Position saved after the user moved the node by hand; absent = automatic layout. */
  x?: number
  y?: number
}

/**
 * Only two base edge types are stored. Every other relation
 * (uncle, khala, cousin...) is derived from paths over these edges.
 *  - parent: `from` is the parent of `to`
 *  - spouse: `from` and `to` are married (symmetric)
 *  - elder: `from` is older than `to` (never walked as a path; it only picks
 *    the wording, e.g. elder vs younger brother, taya vs chacha)
 */
export type RelationType = 'parent' | 'spouse' | 'elder'

export interface Relation {
  id: string
  type: RelationType
  from: string
  to: string
}

/** A full snapshot used for export/import (sharing) */
export interface FamilySnapshot {
  version: 1
  people: Person[]
  relations: Relation[]
}

export const KIN_KEYS = [
  'self',
  'father',
  'mother',
  'son',
  'daughter',
  'husband',
  'wife',
  'brother',
  'sister',
  'elderBrother',
  'youngerBrother',
  'elderSister',
  'youngerSister',
  'fathersElderBrother',
  'fathersYoungerBrother',
  'fathersFather',
  'fathersMother',
  'mothersFather',
  'mothersMother',
  'sonsSon',
  'sonsDaughter',
  'daughtersSon',
  'daughtersDaughter',
  'fathersBrother',
  'fathersSister',
  'mothersBrother',
  'mothersSister',
  'fathersBrothersWife',
  'mothersBrothersWife',
  'fathersSistersHusband',
  'mothersSistersHusband',
  'brothersSon',
  'brothersDaughter',
  'sistersSon',
  'sistersDaughter',
  'fathersBrothersSon',
  'fathersBrothersDaughter',
  'fathersSistersSon',
  'fathersSistersDaughter',
  'mothersBrothersSon',
  'mothersBrothersDaughter',
  'mothersSistersSon',
  'mothersSistersDaughter',
  // any other cousin (second cousins and further out)
  'cousinMale',
  'cousinFemale',
  'fatherInLaw',
  'motherInLaw',
  'sonInLaw',
  'daughterInLaw',
  'brothersWife',
  'sistersHusband',
  'wifesBrother',
  'wifesSister',
  'husbandsBrother',
  'husbandsSister',
  'stepFather',
  'stepMother',
  'stepSon',
  'stepDaughter',
  'halfBrother',
  'halfSister',
  'paternalGreatGrandfather',
  'paternalGreatGrandmother',
  'maternalGreatGrandfather',
  'maternalGreatGrandmother',
  'greatGrandsonViaSon',
  'greatGranddaughterViaSon',
  'greatGrandsonViaDaughter',
  'greatGranddaughterViaDaughter',
  // Generic rules for relatives further out than the named ones above
  'ancestorMale',
  'ancestorFemale',
  'descendantMale',
  'descendantFemale',
  'spousesRelative',
  'relativesSpouse',
  'relative',
] as const

export type KinKey = (typeof KIN_KEYS)[number]
