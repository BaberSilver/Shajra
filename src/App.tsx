import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Answer } from './components/Answer'
import { AppearancePanel } from './components/AppearancePanel'
import { DataPanel } from './components/DataPanel'
import { Drawer } from './components/Drawer'
import { FamilyGraph } from './components/FamilyGraph'
import { Header } from './components/Header'
import { PersonForm } from './components/PersonForm'
import { RelationForm } from './components/RelationForm'
import { SearchPanel } from './components/SearchPanel'
import { useFamilyStore } from './store/useFamilyStore'
import { useSettingsStore } from './store/useSettingsStore'

export default function App() {
  const { t } = useTranslation()
  const { load, people, loaded } = useFamilyStore()
  const { theme, accent } = useSettingsStore()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  useEffect(() => {
    void load()
  }, [load])

  // Theme and accent are plain data attributes -> CSS variables (see index.css).
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.accent = accent
  }, [theme, accent])

  return (
    <div className="app">
      <Header menuOpen={drawerOpen} onMenu={() => setDrawerOpen((open) => !open)} />
      <main className="stage">
        <FamilyGraph />
        <SearchPanel />
        <Answer />

        {loaded && people.length === 0 && !drawerOpen && (
          <div className="empty">
            <p>{t('person.empty')}</p>
            <button type="button" className="primary" onClick={() => setDrawerOpen(true)}>
              {t('person.emptyAction')}
            </button>
          </div>
        )}

        <Drawer open={drawerOpen} onClose={closeDrawer}>
          <PersonForm />
          <RelationForm />
          <DataPanel />
          <AppearancePanel />
        </Drawer>
      </main>
    </div>
  )
}
