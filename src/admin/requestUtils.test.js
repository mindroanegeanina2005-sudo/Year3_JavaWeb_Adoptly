import { describe, expect, it } from 'vitest'
import { filterRequests, newestFirst, petStatusOf, uniqueOptions } from './requestUtils'

const requests = [
  { id: '1', petId: 'Pet1', petName: 'Toby', adopterId: 'u1', status: 'pending', createdAt: { seconds: 1 } },
  { id: '2', petId: 'Pet2', petName: 'Pip', adopterId: 'u1', status: 'approved', createdAt: { seconds: 2 } },
  { id: '3', petId: 'Pet1', petName: 'Toby', adopterId: 'u2', createdAt: null },
]
const ids = (list) => list.map((r) => r.id)

describe('admin request helpers', () => {
  it('filters by pet, adopter and status together', () => {
    expect(ids(filterRequests(requests, {}))).toEqual(['1', '2', '3'])
    expect(ids(filterRequests(requests, { petId: 'Pet1' }))).toEqual(['1', '3'])
    expect(ids(filterRequests(requests, { adopterId: 'u1', status: 'approved' }))).toEqual(['2'])
    expect(ids(filterRequests(requests, { status: 'pending' }))).toEqual(['1', '3'])
  })

  it('sorts newest first', () => {
    expect(ids(newestFirst(requests))).toEqual(['2', '1', '3'])
  })

  it('lists each pet once', () => {
    expect(uniqueOptions(requests, 'petId', (r) => r.petName)).toEqual([
      { value: 'Pet2', label: 'Pip' },
      { value: 'Pet1', label: 'Toby' },
    ])
  })

  it('treats available or missing pet status as available', () => {
    expect(petStatusOf({ status: 'open' })).toBe('available')
    expect(petStatusOf({})).toBe('available')
    expect(petStatusOf({ status: 'adopted' })).toBe('adopted')
  })
})
