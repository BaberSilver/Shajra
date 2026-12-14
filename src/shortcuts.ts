/**
 * Keyboard shortcuts, in one table: the hook that listens and the help dialog
 * that lists them both read it. `mod` means Ctrl (Cmd on a Mac).
 */
export type ShortcutId =
  | 'search'
  | 'undo'
  | 'add'
  | 'connect'
  | 'share'
  | 'edit'
  | 'selectMode'
  | 'selectAll'
  | 'zoomIn'
  | 'zoomOut'
  | 'fit'
  | 'escape'
  | 'help'

export interface Shortcut {
  id: ShortcutId
  /** `KeyboardEvent.key`, compared in lower case */
  keys: string[]
  mod?: boolean
  /** label shown in the help dialog */
  label: string
}

export const SHORTCUTS: Shortcut[] = [
  { id: 'search', keys: ['/'], label: '/' },
  { id: 'undo', keys: ['z'], mod: true, label: 'Z' },
  { id: 'add', keys: ['n'], label: 'N' },
  { id: 'connect', keys: ['c'], label: 'C' },
  { id: 'share', keys: ['s'], label: 'S' },
  { id: 'edit', keys: ['e'], label: 'E' },
  { id: 'selectMode', keys: ['m'], label: 'M' },
  { id: 'selectAll', keys: ['a'], mod: true, label: 'A' },
  { id: 'zoomIn', keys: ['+', '='], label: '+' },
  { id: 'zoomOut', keys: ['-', '_'], label: '−' },
  { id: 'fit', keys: ['0'], label: '0' },
  { id: 'escape', keys: ['escape'], label: 'Esc' },
  { id: 'help', keys: ['?'], label: '?' },
]

const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform)
export const MOD_LABEL = isMac ? '⌘' : 'Ctrl'

/** Which shortcut does this key press trigger? Plain letters are ignored while typing. */
export function matchShortcut(event: KeyboardEvent): ShortcutId | null {
  const target = event.target
  const typing =
    typeof HTMLElement !== 'undefined' &&
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  const mod = event.ctrlKey || event.metaKey
  if (event.altKey) return null
  const key = event.key.toLowerCase()
  const found = SHORTCUTS.find((s) => s.keys.includes(key) && Boolean(s.mod) === mod)
  if (!found) return null
  // While typing, only Escape works; Ctrl+Z / Ctrl+A belong to the text field.
  if (typing && found.id !== 'escape') return null
  return found.id
}
