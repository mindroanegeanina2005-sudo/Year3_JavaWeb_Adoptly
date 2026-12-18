// src/admin/requestUtils.js
// Small pure helpers for the admin meeting requests page 
//tested in requestUtils.test.js

export const REQUEST_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'on_hold', label: 'On hold' },
]

// A missing status, or an old "open" one, counts as available.
export function petStatusOf(pet) {
  return !pet.status || pet.status === 'open' ? 'available' : pet.status
}

export function newestFirst(requests) {
  return [...requests].sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0))
}

export function filterRequests(requests, { petId, adopterId, status }) {
  return requests.filter(
    (r) =>
      (!petId || r.petId === petId) &&
      (!adopterId || r.adopterId === adopterId) &&
      (!status || (r.status || 'pending') === status),
  )
}

export function uniqueOptions(requests, idKey, labelOf) {
  const byId = new Map()
  for (const r of requests) {
    if (r[idKey] && !byId.has(r[idKey])) byId.set(r[idKey], labelOf(r))
  }
  return [...byId]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label))
}
