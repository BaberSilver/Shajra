import { describe, expect, it } from 'vitest'
import { matchShortcut } from './shortcuts'

const press = (key: string, extra: Partial<KeyboardEvent> = {}) =>
  matchShortcut({ key, ctrlKey: false, metaKey: false, altKey: false, target: null, ...extra } as KeyboardEvent)

describe('matchShortcut', () => {
  it('maps plain keys and is not case sensitive', () => {
    expect(press('n')).toBe('add')
    expect(press('N')).toBe('add')
    expect(press('?')).toBe('help')
    expect(press('x')).toBeNull()
  })

  it('needs Ctrl or Cmd for undo and select all, and not for the plain letter', () => {
    expect(press('z', { ctrlKey: true })).toBe('undo')
    expect(press('z', { metaKey: true })).toBe('undo')
    expect(press('z')).toBeNull()
    expect(press('a', { ctrlKey: true })).toBe('selectAll')
    expect(press('n', { ctrlKey: true })).toBeNull()
  })

  it('ignores Alt combinations', () => {
    expect(press('n', { altKey: true })).toBeNull()
  })
})
