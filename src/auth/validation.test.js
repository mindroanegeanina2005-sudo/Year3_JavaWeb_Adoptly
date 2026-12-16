import { describe, expect, it } from 'vitest'
import {
  normalizeProfileForm,
  normalizeRegisterForm,
  validateLoginForm,
  validateEmailChangeForm,
  validatePasswordChangeForm,
  validatePhone,
  validateProfileForm,
  validateRegisterForm,
} from './validation'

const valid = {
  fullName: 'Ana Popescu',
  email: 'ana@example.com',
  password: 'secret1',
  address: 'Str. Lalelelor 12, Cluj',
  phone: '0712345678',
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

  it('accepts names with diacritics, "-" and "."', () => {
    expect(validateRegisterForm({ ...valid, fullName: 'Ș. Ionescu-Pop' })).toEqual({})
  })

  it.each(['.', '-.-', 'Ana2', 'Ana_Pop'])('rejects name %j', (fullName) => {
    expect(Object.keys(validateRegisterForm({ ...valid, fullName }))).toEqual(['fullName'])
  })

  it.each(['.....', '12345'])('rejects address without a letter: %j', (address) => {
    expect(Object.keys(validateRegisterForm({ ...valid, address }))).toEqual(['address'])
  })

  it('rejects spaces-only name and address', () => {
    const errors = validateRegisterForm({ ...valid, fullName: '   ', address: '      ' })
    expect(Object.keys(errors).sort()).toEqual(['address', 'fullName'])
  })
})

describe('validatePhone', () => {
  it.each(['ddd', '0712abc456', '+40712345678', '0712 345 678', '0712-345-678', '123456'])(
    'rejects %j',
    (phone) => expect(validatePhone(phone)).not.toBe(''),
  )

  it('accepts digits only, trimmed', () => {
    expect(validatePhone(' 0712345678 ')).toBe('')
  })
})

describe('validateLoginForm', () => {
  it('accepts valid input and flags empty password', () => {
    expect(validateLoginForm({ email: 'a@b.co', password: 'x' })).toEqual({})
    expect(Object.keys(validateLoginForm({ email: 'a@b.co', password: '' }))).toEqual(['password'])
  })
})

describe('normalizeRegisterForm', () => {
  it('trims fields, lowercases email, keeps password', () => {
    const out = normalizeRegisterForm({
      ...valid,
      fullName: '  Ana Popescu ',
      email: '  Ana@Example.COM ',
      phone: ' 0712345678 ',
      password: ' pass word ',
    })
    expect(out).toEqual({
      ...valid,
      fullName: 'Ana Popescu',
      email: 'ana@example.com',
      password: ' pass word ',
    })
  })
})

describe('validateProfileForm', () => {
  it('accepts a valid profile and ignores email/password', () => {
    expect(validateProfileForm({ fullName: valid.fullName, address: valid.address, phone: valid.phone })).toEqual({})
  })

  it('flags bad fields', () => {
    expect(Object.keys(validateProfileForm({ fullName: 'A', address: 'abc', phone: '12' }))).toEqual([
      'fullName',
      'address',
      'phone',
    ])
  })

  it('normalizes to trimmed name, address and phone only', () => {
    expect(normalizeProfileForm({ ...valid, fullName: '  Ana  ', phone: ' 0712345678 ' })).toEqual({
      fullName: 'Ana',
      address: valid.address,
      phone: '0712345678',
    })
  })
})

describe('validateEmailChangeForm', () => {
  it('accepts a new email', () => {
    expect(validateEmailChangeForm({ newEmail: 'new@example.com' }, 'ana@example.com')).toEqual({})
  })

  it('rejects the current email (any case) and a bad email', () => {
    expect(Object.keys(validateEmailChangeForm({ newEmail: ' ANA@example.com ' }, 'ana@example.com'))).toEqual(['newEmail'])
    expect(Object.keys(validateEmailChangeForm({ newEmail: 'nope' }, 'ana@example.com'))).toEqual(['newEmail'])
  })
})

describe('validatePasswordChangeForm', () => {
  it('accepts an old password and a different valid new one', () => {
    expect(validatePasswordChangeForm({ oldPassword: 'secret1', newPassword: 'secret2' })).toEqual({})
  })

  it('flags a missing old password, a short new one, and an unchanged one', () => {
    expect(Object.keys(validatePasswordChangeForm({ oldPassword: '', newPassword: '123' }))).toEqual([
      'oldPassword',
      'newPassword',
    ])
    expect(Object.keys(validatePasswordChangeForm({ oldPassword: 'secret1', newPassword: 'secret1' }))).toEqual([
      'newPassword',
    ])
  })
})
