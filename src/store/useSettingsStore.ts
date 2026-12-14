import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Language = 'en' | 'ur'
export type Theme = 'light' | 'dark'
export type Accent = 'green' | 'blue' | 'rose' | 'amber'

interface SettingsState {
  language: Language
  theme: Theme
  accent: Accent
  /** the person the user identifies as ("me") */
  meId: string | null
  setLanguage: (language: Language) => void
  setTheme: (theme: Theme) => void
  setAccent: (accent: Accent) => void
  setMeId: (id: string | null) => void
}

/** Preferences are kept in localStorage - also local to the device. */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      theme: 'light',
      accent: 'green',
      meId: null,
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      setMeId: (meId) => set({ meId }),
    }),
    { name: 'shajra-settings' },
  ),
)
