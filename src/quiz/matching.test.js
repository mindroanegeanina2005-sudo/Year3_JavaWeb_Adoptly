import { describe, expect, it } from 'vitest'
import { hexagonIoU, petTraits, primaryPersonality, rankPets } from './matching'

const flat = (v) => ({ energy: v, curiosity: v, independence: v, calmness: v, affection: v, sociability: v })

describe('hexagonIoU', () => {
  it('is 100 for identical shapes', () => {
    expect(hexagonIoU(flat(7), flat(7))).toBe(100)
  })

  it('matches the exact area ratio for regular hexagons (5/10 -> 25%)', () => {
    expect(hexagonIoU(flat(5), flat(10))).toBe(25)
  })

  it('handles an all-zero shape', () => {
    expect(hexagonIoU(flat(0), flat(0))).toBe(0)
  })
})

describe('primaryPersonality', () => {
  it('picks the side with the highest pair sum', () => {
    const scores = { ...flat(2), calmness: 9, affection: 8 }
    expect(primaryPersonality(scores).name).toBe('The Gentle Cuddler')
  })
})

describe('petTraits', () => {
  it('maps levels and treats missing ones as medium', () => {
    expect(petTraits({ activityLevel: 'High', affectionLevel: 'low' })).toEqual({
      energy: 8,
      curiosity: 5,
      independence: 8,
      calmness: 3.5,
      affection: 2,
      sociability: 5,
    })
  })
})

describe('rankPets', () => {
  const lazy = { id: 'a', activityLevel: 'low', aggressionLevel: 'low', affectionLevel: 'high' }
  const wild = { id: 'b', activityLevel: 'high', aggressionLevel: 'high', affectionLevel: 'low' }

  it('ranks the closest pet first and skips adopted ones', () => {
    const ranked = rankPets(petTraits(lazy), [wild, lazy, { ...lazy, id: 'c', status: 'adopted' }])
    expect(ranked.map((r) => r.pet.id)).toEqual(['a', 'b'])
  })
})
