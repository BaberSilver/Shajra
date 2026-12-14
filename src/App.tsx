import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Answer } from './components/Answer'
import { DataPanel } from './components/DataPanel'
import { Drawer } from './components/Drawer'
import { FamilyGraph } from './components/FamilyGraph'
import { Header } from './components/Header'
import { IdentityPrompt } from './components/IdentityPrompt'
import { PersonEditor } from './components/PersonEditor'
import { PersonForm } from './components/PersonForm'
import { RelationForm } from './components/RelationForm'
import { SearchPanel } from './components/SearchPanel'
import { ShortcutsHelp } from './components/ShortcutsHelp'
import { useShortcuts } from './hooks/useShortcuts'
import { useFamilyStore } from './store/useFamilyStore'
import { useSelectionStore } from './store/useSelectionStore'
import { useSettingsStore } from './store/useSettingsStore'

type DrawerTabId = 'edit' | 'add' | 'connect' | 'share'

export default function App() {
  const { t } = useTranslation()
  const { load, people, loaded, undo } = useFamilyStore()
  const { theme, accent, maleTint, femaleTint, meId, setMeId } = useSettingsStore()
  const { selectedId, select, markMode, marked, setMarkMode, setMarked, clearMarks } = useSelectionStore()
  const selected = people.find((p) => p.id === selectedId)
  const meExists = people.some((p) => p.id === meId)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  const [tab, setTab] = useState<DrawerTabId>('add')
  // Edit only exists while someone is selected; fall back to Add when the selection clears.
  const activeTab: DrawerTabId = tab === 'edit' && !selected ? 'add' : tab
  const tabs: { id: DrawerTabId; label: string }[] = [
    ...(selected ? [{ id: 'edit' as const, label: t('tabs.edit') }] : []),
    { id: 'add', label: t('tabs.add') },
    { id: 'connect', label: t('tabs.connect') },
    { id: 'share', label: t('tabs.share') },
  ]
  const openDrawer = (id: DrawerTabId) => {
    setTab(id)
    setDrawerOpen(true)
  }

  const [helpOpen, setHelpOpen] = useState(false)
  useShortcuts({
    search: () => document.getElementById('search-input')?.focus(),
    undo: () => void undo(),
    add: () => openDrawer('add'),
    connect: () => openDrawer('connect'),
    share: () => openDrawer('share'),
    edit: () => selected && openDrawer('edit'),
    selectMode: () => setMarkMode(!markMode),
    selectAll: () => {
      setMarkMode(true)
      setMarked(people.map((p) => p.id))
    },
    help: () => setHelpOpen((open) => !open),
    // One Escape peels off one layer: help, then marks, then the selected person (the drawer closes itself).
    escape: () => {
      if (helpOpen) setHelpOpen(false)
      else if (drawerOpen) return
      else if (markMode || marked.length > 0) {
        clearMarks()
        setMarkMode(false)
      } else select(null)
    },
  })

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

  // Box colours per gender: point --male / --female at the chosen tint (which follows the theme).
  useEffect(() => {
    document.documentElement.style.setProperty('--male', `var(--tint-${maleTint})`)
    document.documentElement.style.setProperty('--female', `var(--tint-${femaleTint})`)
  }, [maleTint, femaleTint])

  return (
    <div className="app">
      <Header menuOpen={drawerOpen} onMenu={() => setDrawerOpen((open) => !open)} onHelp={() => setHelpOpen(true)} />
      <main className="stage">
        <FamilyGraph />
        <SearchPanel />
        <Answer onEdit={() => openDrawer('edit')} />

        {loaded && people.length === 0 && !drawerOpen && (
          <div className="empty">
            <p>{t('person.empty')}</p>
            <button type="button" className="primary" onClick={() => openDrawer('add')}>
              {t('person.emptyAction')}
            </button>
          </div>
        )}

        {loaded && people.length > 0 && !meExists && !drawerOpen && (
          <IdentityPrompt onAddMe={() => openDrawer('add')} />
        )}

        <Drawer open={drawerOpen} onClose={closeDrawer} tabs={tabs} active={activeTab} onTab={setTab}>
          {activeTab === 'edit' && selected && <PersonEditor key={selected.id} person={selected} />}
          {activeTab === 'add' && <PersonForm />}
          {activeTab === 'connect' && <RelationForm />}
          {activeTab === 'share' && <DataPanel />}
        </Drawer>

        {helpOpen && <ShortcutsHelp onClose={() => setHelpOpen(false)} />}
      </main>
    </div>
  )
}
