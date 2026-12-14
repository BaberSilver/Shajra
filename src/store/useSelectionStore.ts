import { create } from 'zustand'

interface SelectionState {
  /** the person whose relation to "me" is being shown (search result or tapped node) */
  selectedId: string | null
  select: (id: string | null) => void
}

export const useSelectionStore = create<SelectionState>((set) => ({
  selectedId: null,
  select: (selectedId) => set({ selectedId }),
}))
