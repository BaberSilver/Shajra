import { describe, expect, it } from 'vitest'
import { checkNewRelation } from './relationRules'
import type { Relation } from './types'

const parent = (from: string, to: string): Relation => ({ id: `${from}-${to}`, type: 'parent', from, to })
const family = [parent('grandpa', 'dad'), parent('dad', 'me')]

describe('checkNewRelation', () => {
  it('accepts a normal link', () => {
    expect(checkNewRelation(family, 'parent', 'me', 'kid')).toEqual({ ok: true })
  })
  it('rejects linking someone to themselves', () => {
    expect(checkNewRelation(family, 'spouse', 'me', 'me')).toEqual({ ok: false, reason: 'self' })
  })
  it('rejects duplicates, and spouse links in either direction', () => {
    expect(checkNewRelation(family, 'parent', 'dad', 'me')).toEqual({ ok: false, reason: 'duplicate' })
    const married: Relation[] = [{ id: 's', type: 'spouse', from: 'a', to: 'b' }]
    expect(checkNewRelation(married, 'spouse', 'b', 'a')).toEqual({ ok: false, reason: 'duplicate' })
  })
  it('rejects making someone their own ancestor', () => {
    expect(checkNewRelation(family, 'parent', 'me', 'grandpa')).toEqual({ ok: false, reason: 'cycle' })
    expect(checkNewRelation(family, 'parent', 'me', 'dad')).toEqual({ ok: false, reason: 'cycle' })
  })
})
