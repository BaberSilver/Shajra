import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Answer } from './components/Answer'
import { AppearancePanel } from './components/AppearancePanel'
import { DataPanel } from './components/DataPanel'
import { Drawer } from './components/Drawer'
import { FamilyGraph } from './components/FamilyGraph'
import { Header } from './components/Header'
import { IdentityPrompt } from './components/IdentityPrompt'
import { PersonEditor } from './components/PersonEditor'
import { PersonForm } from './components/PersonForm'
import { RelationForm } from './components/RelationForm'
import { SearchPanel } from './components/SearchPanel'
import { useFamilyStore } from './store/useFamilyStore'
import { useSelectionStore } from './store/useSelectionStore'
import { useSettingsStore } from './store/useSettingsStore'

export default function App() {
  const { t } = useTranslation()
  const { load, people, loaded } = useFamilyStore()
  const { theme, accent, meId, setMeId } = useSettingsStore()
  const selectedId = useSelectionStore((s) => s.selectedId)
  const selected = people.find((p) => p.id === selectedId)
  const meExists = people.some((p) => p.id === meId)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  useEffect(() => {
    void load()
  }, [load])

  // "Me" must be someone in the tree: forget it if that person was deleted or never imported.
  useEffect(() => {
    if (loaded && meId && !meExists) setMeId(null)
  }, [loaded, meId, meExists, setMeId])

  // Theme and accent are plain data attributes -> CSS variables (see index.css).
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.accent = accent
    // Colours the phone's status bar / installed-app title bar.
    const surface = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', surface)
  }, [theme, accent])

  return (
    <div className="app">
      <Header menuOpen={drawerOpen} onMenu={() => setDrawerOpen((open) => !open)} />
      <main className="stage">
        <FamilyGraph />
        <SearchPanel />
        <Answer onEdit={() => setDrawerOpen(true)} />

        {loaded && people.length === 0 && !drawerOpen && (
          <div className="empty">
            <p>{t('person.empty')}</p>
            <button type="button" className="primary" onClick={() => setDrawerOpen(true)}>
              {t('person.emptyAction')}
            </button>
          </div>
        )}

        {loaded && people.length > 0 && !meExists && !drawerOpen && (
          <IdentityPrompt onAddMe={() => setDrawerOpen(true)} />
        )}

        <Drawer open={drawerOpen} onClose={closeDrawer}>
          {selected && <PersonEditor key={selected.id} person={selected} />}
          <PersonForm />
          <RelationForm />
          <DataPanel />
          <AppearancePanel />
        </Drawer>
      </main>
    </div>
  )
}
