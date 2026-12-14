import { describe, expect, it } from 'vitest'
import { displayName, nameMatches, splitMatch } from './names'
import type { Person } from './types'

const person = (name: string, nameAlt?: string): Person => ({ id: 'a', name, nameAlt, gender: 'male', createdAt: 0 })

describe('displayName', () => {
  it('shows the spelling that matches the language', () => {
    const p = person('Bilal', 'بلال')
    expect(displayName(p, 'en')).toBe('Bilal')
    expect(displayName(p, 'ur')).toBe('بلال')
  })
  it('works whichever spelling was typed as the main name', () => {
    const p = person('بلال', 'Bilal')
    expect(displayName(p, 'en')).toBe('Bilal')
    expect(displayName(p, 'ur')).toBe('بلال')
  })
  it('falls back to the only name it has', () => {
    expect(displayName(person('Bilal'), 'ur')).toBe('Bilal')
  })
})

describe('nameMatches', () => {
  it('finds a person by either spelling', () => {
    const p = person('Bilal', 'بلال')
    expect(nameMatches(p, 'bil')).toBe(true)
    expect(nameMatches(p, 'بل')).toBe(true)
    expect(nameMatches(p, 'zzz')).toBe(false)
  })
  it('matches nothing for an empty query', () => {
    expect(nameMatches(person('Bilal'), '  ')).toBe(false)
  })
})

describe('splitMatch', () => {
  it('marks the typed letters, ignoring case', () => {
    expect(splitMatch('Abdullah', 'DUL')).toEqual({ before: 'Ab', match: 'dul', after: 'lah' })
  })

  it('returns the whole text when nothing matches', () => {
    expect(splitMatch('Zahra', 'xyz')).toEqual({ before: 'Zahra', match: '', after: '' })
    expect(splitMatch('Zahra', '  ')).toEqual({ before: 'Zahra', match: '', after: '' })
  })
})
