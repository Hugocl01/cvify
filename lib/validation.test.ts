import { describe, it, expect } from 'vitest'
import { emailError, urlError, dateRangeError } from './validation'

describe('emailError', () => {
  it('accepts an empty value (a blank field is not an error state)', () => {
    expect(emailError('')).toBeNull()
    expect(emailError('   ')).toBeNull()
  })

  it('accepts a well-formed email', () => {
    expect(emailError('juan@ejemplo.com')).toBeNull()
    expect(emailError('  juan@ejemplo.com  ')).toBeNull()
  })

  it('rejects a value with no @ or no domain', () => {
    expect(emailError('no-es-un-email')).not.toBeNull()
    expect(emailError('juan@')).not.toBeNull()
    expect(emailError('juan@ejemplo')).not.toBeNull()
  })
})

describe('urlError', () => {
  it('accepts an empty value', () => {
    expect(urlError('')).toBeNull()
  })

  it('accepts a full URL and a bare domain', () => {
    expect(urlError('https://miportfolio.com')).toBeNull()
    expect(urlError('miportfolio.com')).toBeNull()
    expect(urlError('sub.miportfolio.com/path')).toBeNull()
  })

  it('rejects a value with no domain', () => {
    expect(urlError('no es una url')).not.toBeNull()
    expect(urlError('miportfolio')).not.toBeNull()
  })
})

describe('dateRangeError', () => {
  it('accepts an incomplete range (still being filled in)', () => {
    expect(dateRangeError('', '')).toBeNull()
    expect(dateRangeError('2020-01', '')).toBeNull()
    expect(dateRangeError('', '2020-01')).toBeNull()
  })

  it('accepts end on/after start', () => {
    expect(dateRangeError('2020-01', '2020-01')).toBeNull()
    expect(dateRangeError('2020-01', '2021-06')).toBeNull()
  })

  it('flags end before start, including across a year boundary', () => {
    expect(dateRangeError('2021-06', '2020-01')).not.toBeNull()
    expect(dateRangeError('2020-12', '2020-01')).not.toBeNull()
  })
})
