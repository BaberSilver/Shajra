import { describe, expect, it } from 'vitest'
import { checkNewRelation, unlinkedCoParents } from './relationRules'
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

describe('elder links', () => {
  const elder = (from: string, to: string) => ({ id: `${from}>${to}`, type: 'elder' as const, from, to })
  it('refuses a loop and a repeat', () => {
    const rels = [elder('a', 'b'), elder('b', 'c')]
    expect(checkNewRelation(rels, 'elder', 'c', 'a')).toEqual({ ok: false, reason: 'age' })
    expect(checkNewRelation(rels, 'elder', 'a', 'c')).toEqual({ ok: false, reason: 'duplicate' })
    expect(checkNewRelation(rels, 'elder', 'a', 'd')).toEqual({ ok: true })
  })
})

describe('unlinkedCoParents', () => {
  const spouse = (a: string, b: string): Relation => ({ id: `s-${a}-${b}`, type: 'spouse', from: a, to: b })
  it('finds the child’s other parent when the two are not linked yet', () => {
    expect(unlinkedCoParents([parent('mum', 'kid')], 'dad', 'kid')).toEqual(['mum'])
  })
  it('ignores a parent who is already married to the new one, and a child with no other parent', () => {
    expect(unlinkedCoParents([parent('mum', 'kid'), spouse('mum', 'dad')], 'dad', 'kid')).toEqual([])
    expect(unlinkedCoParents([], 'dad', 'kid')).toEqual([])
  })
})
