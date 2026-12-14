import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import ur from './locales/ur.json'
import { useSettingsStore, type Language } from '../store/useSettingsStore'

export const RTL_LANGUAGES: Language[] = ['ur']

/** Keeps <html lang/dir> in sync so Urdu renders right-to-left. */
export function applyDocumentLanguage(language: Language): void {
  document.documentElement.lang = language
  document.documentElement.dir = RTL_LANGUAGES.includes(language) ? 'rtl' : 'ltr'
}

const initial = useSettingsStore.getState().language

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ur: { translation: ur } },
  lng: initial,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

applyDocumentLanguage(initial)

useSettingsStore.subscribe((state, prev) => {
  if (state.language === prev.language) return
  void i18n.changeLanguage(state.language)
  applyDocumentLanguage(state.language)
})

export default i18n
