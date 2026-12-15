import { describe, expect, it } from 'vitest'
import {
  normalizeRegisterForm,
  validateLoginForm,
  validatePhone,
  validateRegisterForm,
} from './validation'

const valid = {
  fullName: 'Ana Popescu',
  email: 'ana@example.com',
  password: 'secret1',
  address: 'Str. Lalelelor 12, Cluj',
  phone: '+40 712-345-678',
}

describe('validateRegisterForm', () => {
  it('accepts a valid form', () => {
    expect(validateRegisterForm(valid)).toEqual({})
  })

  it.each([
    ['fullName', 'A'],
    ['email', 'not-an-email'],
    ['password', '12345'],
    ['address', 'abc'],
    ['phone', '123'],
  ])('flags only %s when it is invalid', (field, bad) => {
    const errors = validateRegisterForm({ ...valid, [field]: bad })
    expect(Object.keys(errors)).toEqual([field])
  })

  it('rejects spaces-only name and address', () => {
    const errors = validateRegisterForm({ ...valid, fullName: '   ', address: '      ' })
    expect(Object.keys(errors).sort()).toEqual(['address', 'fullName'])
  })
})

describe('validatePhone', () => {
  it('rejects letters', () => {
    expect(validatePhone('0712abc456')).not.toBe('')
  })

  it('needs at least 7 digits, not just 7 characters', () => {
    expect(validatePhone('+1- - -2')).not.toBe('')
  })
})

describe('validateLoginForm', () => {
  it('accepts valid input and flags empty password', () => {
    expect(validateLoginForm({ email: 'a@b.co', password: 'x' })).toEqual({})
    expect(Object.keys(validateLoginForm({ email: 'a@b.co', password: '' }))).toEqual(['password'])
  })
})

describe('normalizeRegisterForm', () => {
  it('trims fields, lowercases email, collapses phone spaces, keeps password', () => {
    const out = normalizeRegisterForm({
      ...valid,
      fullName: '  Ana Popescu ',
      email: '  Ana@Example.COM ',
      phone: ' +40  712   345 678 ',
      password: ' pass word ',
    })
    expect(out).toEqual({
      ...valid,
      fullName: 'Ana Popescu',
      email: 'ana@example.com',
      phone: '+40 712 345 678',
      password: ' pass word ',
    })
  })
})
