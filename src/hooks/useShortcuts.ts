import { useEffect, useEffectEvent } from 'react'
import { matchShortcut, type ShortcutId } from '../shortcuts'

export type ShortcutHandlers = Partial<Record<ShortcutId, () => void>>

/** Runs the handler of whichever shortcut the key press matches (and stops the browser's own action). */
export function useShortcuts(handlers: ShortcutHandlers) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const id = matchShortcut(event)
    const handler = id && handlers[id]
    if (!handler) return
    event.preventDefault()
    handler()
  })
  useEffect(() => {
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
}
