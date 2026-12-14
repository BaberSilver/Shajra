import type { Person } from './types'

export type NameLanguage = 'en' | 'ur'

const ARABIC_SCRIPT = /[؀-ۿݐ-ݿ]/

export const isUrduScript = (text: string) => ARABIC_SCRIPT.test(text)

/** The spelling that matches the interface language, falling back to `name`. */
export function displayName(person: Person, language: NameLanguage): string {
  const wantUrdu = language === 'ur'
  const spellings = [person.name, person.nameAlt].filter((n): n is string => Boolean(n))
  return spellings.find((n) => isUrduScript(n) === wantUrdu) ?? person.name
}

/** Search matches either spelling, ignoring case and surrounding spaces. */
export function nameMatches(person: Person, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return false
  return [person.name, person.nameAlt].some((n) => n?.toLowerCase().includes(q))
}
