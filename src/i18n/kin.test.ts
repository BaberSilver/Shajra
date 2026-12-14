import i18next from 'i18next'
import { beforeAll, describe, expect, it } from 'vitest'
import type { KinDetail } from '../domain/relationEngine'
import en from './locales/en.json'
import ur from './locales/ur.json'
import { kinLabel } from './kin'

const t = i18next.createInstance()
beforeAll(async () => {
  await t.init({ lng: 'en', resources: { en: { translation: en }, ur: { translation: ur } }, interpolation: { escapeValue: false } })
})
const label = (d: KinDetail, lng?: string) => kinLabel(t.t, d, lng)

describe('kinLabel', () => {
  it('words far ancestors and descendants', () => {
    expect(label({ key: 'ancestorMale', up: 4 })).toBe('Great-great-grandfather')
    expect(label({ key: 'ancestorFemale', up: 5 })).toBe('Great-great-great-grandmother')
    expect(label({ key: 'descendantFemale', down: 4 })).toBe('Great-great-granddaughter')
  })
  it('nests a relative inside "spouse of" wording', () => {
    expect(label({ key: 'spousesRelative', of: { key: 'ancestorMale', up: 4 } })).toBe("Spouse's great-great-grandfather")
    expect(label({ key: 'relativesSpouse', of: { key: 'fathersBrother' } })).toBe('Spouse of paternal uncle')
  })
  it('words the same relation in Urdu', () => {
    expect(label({ key: 'ancestorMale', up: 4 }, 'ur')).toBe('4 پشت اوپر کے بزرگ (مرد)')
  })
})
