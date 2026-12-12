// src/shared/PetOptions.js
// Shared dropdown options, might be used by catalog and quiz
//[if not we will move this somewhere else]
//
// value = what is saved in Firestore (keep lowercase, no spaces). -> change to scientific name?
// label = what the admin sees in the dropdown.

export const SPECIES = [
  { value: 'other', label: 'Other' },
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'rabbit', label: 'Rabbit' },
  { value: 'bird', label: 'Bird' },
  { value: 'hamster', label: 'Hamster' },
  { value: 'horse', label: 'Horse' },
]


export const ACTIVITY_LEVELS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

// Scale for aggression, sociability, curiosity, and affection. All use the same scale.
const LEVELS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]
export const AGGRESSION_LEVELS = [...LEVELS]
export const SOCIABILITY_LEVELS = [...LEVELS]
export const CURIOSITY_LEVELS = [...LEVELS]
export const AFFECTION_LEVELS = [...LEVELS]


export const STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'processing', label: 'Processing' },
  { value: 'adopted', label: 'Adopted' },
]