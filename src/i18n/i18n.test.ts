import { describe, expect, it } from 'vitest'
import { isValidElement } from 'react'
import { rich, t } from '.'

describe('t', () => {
  it('fills placeholders in the Spanish text', () => {
    expect(t('Parciales cada {n} km', { n: 5 })).toBe('Parciales cada 5 km')
  })

  it('keeps unknown placeholders untouched', () => {
    expect(t('Hola {desconocido}', { otro: 1 })).toBe('Hola {desconocido}')
  })
})

describe('rich', () => {
  it('renders each tagged part with its function and keeps the rest as text', () => {
    const parts = rich(
      'Con el ajuste por desnivel irás entre <b>{min}</b> y <b>{max}</b> /km según la pendiente. La zona dura lo mismo que a {pace} constante.',
      { b: (chunk) => `[${chunk}]` },
      { min: '5:00', max: '6:00', pace: '5:30' },
    ) as unknown[]
    const text = parts
      .map((p) => (isValidElement(p) ? (p.props as { children: string }).children : p))
      .join('')
    expect(text).toBe(
      'Con el ajuste por desnivel irás entre [5:00] y [6:00] /km según la pendiente. La zona dura lo mismo que a 5:30 constante.',
    )
  })
})
