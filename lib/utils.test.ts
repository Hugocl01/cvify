import { describe, it, expect } from 'vitest'
import { moveItem, cn } from './utils'

describe('moveItem', () => {
  it('moves an item forward without mutating the original array', () => {
    const list = ['a', 'b', 'c', 'd']
    const result = moveItem(list, 0, 2)
    expect(result).toEqual(['b', 'c', 'a', 'd'])
    expect(list).toEqual(['a', 'b', 'c', 'd']) // unchanged
  })

  it('moves an item backward', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c'])
  })

  it('is a no-op when the target index is out of bounds', () => {
    const list = ['a', 'b', 'c']
    expect(moveItem(list, 0, -1)).toBe(list)
    expect(moveItem(list, 0, 3)).toBe(list)
  })

  it('is a no-op when moving an item to its own position', () => {
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'b', 'c'])
  })
})

describe('cn', () => {
  it('merges class names and resolves Tailwind conflicts (last wins)', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4')
  })

  it('drops falsy values', () => {
    expect(cn('a', false, null, undefined, 'b')).toBe('a b')
  })
})
