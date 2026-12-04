import { describe, expect, it } from 'vitest'
import { isValidElement } from 'react'
import { rich, t, translate } from '.'
import { pickLocale } from './locale'

describe('pickLocale', () => {
  it('uses the language picked by hand first', () => {
    expect(pickLocale({ stored: 'en', timeZone: 'Europe/Madrid' })).toBe('en')
    expect(pickLocale({ stored: 'es', timeZone: 'America/New_York' })).toBe('es')
  })

  it('speaks Spanish where Spanish is spoken', () => {
    for (const timeZone of [
      'Europe/Madrid',
      'Atlantic/Canary',
      'America/Mexico_City',
      'America/Argentina/Salta',
    ])
      expect(pickLocale({ timeZone, languages: ['en-US'] })).toBe('es')
  })

  it('speaks English everywhere else, whatever the browser language', () => {
    for (const timeZone of ['Europe/London', 'Europe/Berlin', 'America/New_York', 'Asia/Tokyo'])
      expect(pickLocale({ timeZone, languages: ['es-ES'] })).toBe('en')
  })

  it('falls back to the browser language when the time zone names no place', () => {
    expect(pickLocale({ timeZone: 'UTC', languages: ['es-ES'] })).toBe('es')
    expect(pickLocale({ timeZone: 'Etc/GMT', languages: ['fr-FR'] })).toBe('en')
    expect(pickLocale({ languages: [] })).toBe('en')
  })

  it('ignores a stored value that is not a language', () => {
    expect(pickLocale({ stored: 'fr', timeZone: 'Europe/Madrid' })).toBe('es')
  })
})

describe('t', () => {
  it('returns the Spanish source outside a browser, with placeholders filled', () => {
    expect(t('Parciales cada {n} km', { n: 5 })).toBe('Parciales cada 5 km')
  })

  it('looks up English', () => {
    expect(translate('Cambiar ruta', 'en')).toBe('Change route')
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
