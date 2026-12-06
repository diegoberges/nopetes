import { describe, expect, it } from 'vitest'
import { isOutsideRect } from './dialog'

const rect = { top: 100, left: 50, width: 200, height: 300 }

describe('isOutsideRect', () => {
  it('is false for points inside or on the edge', () => {
    expect(isOutsideRect(rect, 150, 250)).toBe(false)
    expect(isOutsideRect(rect, 50, 100)).toBe(false)
    expect(isOutsideRect(rect, 250, 400)).toBe(false)
  })

  it('is true for points beyond any side', () => {
    expect(isOutsideRect(rect, 150, 99)).toBe(true)
    expect(isOutsideRect(rect, 150, 401)).toBe(true)
    expect(isOutsideRect(rect, 49, 250)).toBe(true)
    expect(isOutsideRect(rect, 251, 250)).toBe(true)
  })
})
