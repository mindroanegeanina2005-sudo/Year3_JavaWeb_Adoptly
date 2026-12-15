import { describe, expect, it, vi } from 'vitest'
import { friendlyAuthError } from './authErrors'

describe('friendlyAuthError', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})

  it('maps known codes', () => {
    expect(friendlyAuthError({ code: 'auth/invalid-credential' })).toBe('Email or password is incorrect.')
    expect(friendlyAuthError({ code: 'permission-denied' })).toMatch(/refused/)
  })

  it('falls back for unknown codes and non-Firebase errors', () => {
    const fallback = 'Something went wrong. Please try again.'
    expect(friendlyAuthError({ code: 'auth/whatever' })).toBe(fallback)
    expect(friendlyAuthError(new Error('boom'))).toBe(fallback)
    expect(friendlyAuthError(undefined)).toBe(fallback)
  })
})
