// src/admin/petOptions.js
// Dropdown infro for adding a pet to admin. made to be edited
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


export const STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'processing', label: 'Processing' },
  { value: 'adopted', label: 'Adopted' },
]