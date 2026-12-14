import { useCallback } from 'react'
import { displayName } from '../domain/names'
import type { Person } from '../domain/types'
import { useSettingsStore } from '../store/useSettingsStore'

/** Returns a function that spells a person's name in the current interface language. */
export function useDisplayName() {
  const language = useSettingsStore((s) => s.language)
  return useCallback((person: Person) => displayName(person, language), [language])
}
