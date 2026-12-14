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

/** Splits `text` around the first occurrence of `query` so the typed letters can be highlighted. */
export function splitMatch(text: string, query: string): { before: string; match: string; after: string } {
  const q = query.trim().toLowerCase()
  const at = q ? text.toLowerCase().indexOf(q) : -1
  if (at < 0) return { before: text, match: '', after: '' }
  return { before: text.slice(0, at), match: text.slice(at, at + q.length), after: text.slice(at + q.length) }
}
