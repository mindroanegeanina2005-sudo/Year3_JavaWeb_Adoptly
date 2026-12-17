// src/quiz/matching.js: personality types and species matching for the quiz result.

import { TRAITS } from './questions'

// Each side of the hexagon = two neighbouring traits (same order as TRAITS).
export const PERSONALITIES = [
  { traits: ['energy', 'curiosity'], name: 'The Explorer', blurb: 'Always on the move and eager to discover something new.' },
  { traits: ['curiosity', 'independence'], name: 'The Free Spirit', blurb: 'Inquisitive and self-directed, you follow your own path.' },
  { traits: ['independence', 'calmness'], name: 'The Low-Maintenance Zen', blurb: 'Relaxed and self-sufficient, you enjoy peaceful, easy-going days.' },
  { traits: ['calmness', 'affection'], name: 'The Gentle Cuddler', blurb: 'Warm and serene, your ideal evening is a cosy one together.' },
  { traits: ['affection', 'sociability'], name: 'The Loyal Companion', blurb: 'Devoted and people-loving, you give your heart fully.' },
  { traits: ['sociability', 'energy'], name: 'The Party Animal', blurb: 'Lively and outgoing, the more the merrier.' },
]

const LEVEL_SCORE = { low: 2, medium: 5, high: 8 }
const level = (value) => LEVEL_SCORE[(value || '').toLowerCase()] ?? 5 // missing level counts as medium

// Pets store low/medium/high levels; map them onto the 6 traits (0-10).
// shortcut: pets have no calmness/independence fields, so they are estimated from the others; add admin fields if matches feel off.
export function petTraits(pet) {
  const energy = level(pet.activityLevel)
  const affection = level(pet.affectionLevel)
  return {
    energy,
    curiosity: level(pet.curiosityLevel),
    independence: 10 - affection,
    calmness: 10 - (energy + level(pet.aggressionLevel)) / 2,
    affection,
    sociability: level(pet.sociabilityLevel),
  }
}

export function primaryPersonality(scores) {
  return PERSONALITIES.reduce((best, p) => {
    const sum = scores[p.traits[0]] + scores[p.traits[1]]
    return sum > best.sum ? { ...p, sum } : best
  }, { sum: -1 })
}

// Radius of a radar polygon at angle t (radians from axis 0). Between two axes
// 60° apart with radii a and b, the edge is a straight line: r = ab·sin60 / (a·sinφ + b·sin(60°−φ)).
function radiusAt(values, t) {
  const sector = Math.PI / 3
  const k = Math.min(Math.floor(t / sector), 5)
  const phi = t - k * sector
  const a = values[k]
  const b = values[(k + 1) % 6]
  const denom = a * Math.sin(phi) + b * Math.sin(sector - phi)
  return denom === 0 ? 0 : (a * b * Math.sin(sector)) / denom
}

// Overlap of the two hexagons: area(intersection) / area(union), as a 0-100 %.
// Both shapes are star-shaped around the centre, so intersection = min radius, union = max radius.
export function hexagonIoU(scoresA, scoresB) {
  const a = TRAITS.map((t) => scoresA[t])
  const b = TRAITS.map((t) => scoresB[t])
  const steps = 720
  let inter = 0
  let union = 0
  for (let i = 0; i < steps; i++) {
    const t = ((i + 0.5) / steps) * 2 * Math.PI
    const ra = radiusAt(a, t)
    const rb = radiusAt(b, t)
    inter += Math.min(ra, rb) ** 2
    union += Math.max(ra, rb) ** 2
  }
  return union === 0 ? 0 : Math.round((inter / union) * 100)
}

// Available shelter pets, best match first.
export function rankPets(scores, pets) {
  return pets
    .filter((pet) => (pet.status || 'available').toLowerCase() === 'available')
    .map((pet) => {
      const traits = petTraits(pet)
      return { pet, traits, match: hexagonIoU(scores, traits) }
    })
    .sort((x, y) => y.match - x.match)
}
