import { create } from 'zustand'

interface SelectionState {
  /** the person whose relation to "me" is being shown (search result or tapped node) */
  selectedId: string | null
  select: (id: string | null) => void
  /** "Select several" mode: tapping people marks them instead of showing their relation. */
  markMode: boolean
  /** People marked for moving or deleting together. */
  marked: string[]
  setMarkMode: (on: boolean) => void
  toggleMark: (id: string) => void
  setMarked: (ids: string[]) => void
  clearMarks: () => void
}

export const useSelectionStore = create<SelectionState>((set) => ({
  selectedId: null,
  select: (selectedId) => set({ selectedId }),
  markMode: false,
  marked: [],
  setMarkMode: (markMode) => set(markMode ? { markMode } : { markMode, marked: [] }),
  toggleMark: (id) =>
    set((s) => ({ marked: s.marked.includes(id) ? s.marked.filter((m) => m !== id) : [...s.marked, id] })),
  setMarked: (marked) => set({ marked }),
  clearMarks: () => set({ marked: [] }),
}))
