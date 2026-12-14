import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Language = 'en' | 'ur'
export type Theme = 'light' | 'dark'
export type Accent = 'green' | 'blue' | 'rose' | 'amber'
/** Fill colour choices for the person boxes (see `--tint-*` in index.css). */
export type Tint = 'blue' | 'green' | 'gold' | 'rose' | 'lilac'
export const TINTS: Tint[] = ['blue', 'green', 'gold', 'rose', 'lilac']

interface SettingsState {
  language: Language
  theme: Theme
  accent: Accent
  maleTint: Tint
  femaleTint: Tint
  /** the "search a name" tip has been seen or dismissed */
  tipSeen: boolean
  /** the person the user identifies as ("me") */
  meId: string | null
  setLanguage: (language: Language) => void
  setTheme: (theme: Theme) => void
  setAccent: (accent: Accent) => void
  setMaleTint: (tint: Tint) => void
  setFemaleTint: (tint: Tint) => void
  setMeId: (id: string | null) => void
  setTipSeen: (seen: boolean) => void
}

/** Preferences are kept in localStorage - also local to the device. */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      theme: 'light',
      accent: 'blue',
      maleTint: 'blue',
      femaleTint: 'rose',
      tipSeen: false,
      meId: null,
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      setMaleTint: (maleTint) => set({ maleTint }),
      setFemaleTint: (femaleTint) => set({ femaleTint }),
      setMeId: (meId) => set({ meId }),
      setTipSeen: (tipSeen) => set({ tipSeen }),
    }),
    { name: 'shajra-settings' },
  ),
)
