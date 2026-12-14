import { useEffect } from 'react'
import { DataPanel } from './components/DataPanel'
import { FamilyGraph } from './components/FamilyGraph'
import { Header } from './components/Header'
import { PersonForm } from './components/PersonForm'
import { RelationForm } from './components/RelationForm'
import { SearchPanel } from './components/SearchPanel'
import { useFamilyStore } from './store/useFamilyStore'
import { useSettingsStore } from './store/useSettingsStore'

export default function App() {
  const load = useFamilyStore((s) => s.load)
  const { theme, accent } = useSettingsStore()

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
      <Header />
      <main className="layout">
        <aside className="sidebar">
          <PersonForm />
          <RelationForm />
          <SearchPanel />
          <DataPanel />
        </aside>
        <FamilyGraph />
      </main>
    </div>
  )
}
