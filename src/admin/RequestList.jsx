// src/admin/RequestList.jsx
// Route: /admin/requests. All adopters' meeting requests, live from Firestore.
// The admin filters them by pet / adopter / status and sets a decision with an optional reason.
// A decision writes `status`, `adminReason` and `reviewedAt` on the meetingRequests document.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { MEETING_REQUESTS_COLLECTION } from '../shared/meetingRequests'
import { STATUSES } from '../shared/PetOptions'
import {
  REQUEST_STATUSES,
  filterRequests,
  newestFirst,
  petStatusOf,
  uniqueOptions,
} from './requestUtils'
import './RequestList.css'

const labelOf = (list, value) => list.find((o) => o.value === value)?.label ?? value
const formatDate = (timestamp) => timestamp?.toDate?.().toLocaleString() ?? 'Just now'
const noFilters = { petId: '', adopterId: '', status: '' }

// Live copy of a collection. data stays null until the first answer arrives.
function useCollection(name) {
  const [state, setState] = useState({ data: null, error: '' })

  useEffect(
    () =>
      onSnapshot(
        collection(db, name),
        (snapshot) =>
          setState({ data: snapshot.docs.map((d) => ({ id: d.id, ...d.data() })), error: '' }),
        (err) => setState({ data: null, error: err.message }),
      ),
    [name],
  )

  return state
}

function PetAvailability({ pets, pet }) {
  if (!pets) return <span className="status-badge availability-unknown">Checking availability…</span>
  if (!pet) return <span className="status-badge availability-unknown">Listing removed</span>
  const status = petStatusOf(pet)
  return (
    <span className={`status-badge status-${status}`}>Pet: {labelOf(STATUSES, status)}</span>
  )
}

function RequestCard({ request, pets, pet, onError }) {
  const savedStatus = request.status || 'pending'
  const savedReason = request.adminReason || ''

  // null = the admin hasn't touched the field, so it follows what is saved in Firestore.
  const [statusDraft, setStatusDraft] = useState(null)
  const [reasonDraft, setReasonDraft] = useState(null)
  const [saving, setSaving] = useState(false)

  const status = statusDraft ?? savedStatus
  // A saved reason belongs to the saved status, so a different status starts with an empty box.
  const reason = reasonDraft ?? (status === savedStatus ? savedReason : '')
  const changed = status !== savedStatus || reason.trim() !== savedReason

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    onError('')
    try {
      await updateDoc(doc(db, MEETING_REQUESTS_COLLECTION, request.id), {
        status,
        adminReason: reason.trim(), // '' when the admin gives no reason
        reviewedAt: serverTimestamp(),
      })
      setStatusDraft(null)
      setReasonDraft(null)
    } catch (err) {
      onError(`Could not save the decision for ${request.petName}: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className={`admin-request admin-request-${savedStatus}`}>
      <div className="admin-request-info">
        {request.petImage ? (
          <img className="pet-row-img" src={request.petImage} alt={request.petName} />
        ) : (
          <div className="pet-row-img pet-row-noimg">No photo</div>
        )}

        <div className="admin-request-body">
          <div className="admin-request-title">
            <h3>
              <Link to={`/pets/${request.petId}`}>{request.petName}</Link>
            </h3>
            <span className={`status-badge request-badge-${savedStatus}`}>
              {labelOf(REQUEST_STATUSES, savedStatus)}
            </span>
            <PetAvailability pets={pets} pet={pet} />
          </div>

          <p className="admin-request-adopter">
            <strong>{request.adopterName}</strong>
            <a href={`mailto:${request.adopterEmail}`}>{request.adopterEmail}</a>
            <span>{request.phone}</span>
          </p>

          <dl className="admin-request-details">
            <div>
              <dt>Preferred date</dt>
              <dd>{request.preferredDate || 'Not specified'}</dd>
            </div>
            <div>
              <dt>Time slot</dt>
              <dd>{request.preferredTimeSlot || 'Flexible'}</dd>
            </div>
            <div>
              <dt>Submitted</dt>
              <dd>{formatDate(request.createdAt)}</dd>
            </div>
          </dl>

          {request.notes && <p className="admin-request-notes">Adopter’s note: “{request.notes}”</p>}
        </div>
      </div>

      <form className="admin-decision" onSubmit={handleSubmit}>
        <label>
          Status
          <select
            value={status}
            onChange={(e) => {
              setStatusDraft(e.target.value)
              setReasonDraft(null)
            }}
          >
            {REQUEST_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label className="admin-decision-reason">
          Reason for the adopter (optional)
          <textarea rows={2} value={reason} onChange={(e) => setReasonDraft(e.target.value)} />
        </label>

        <button type="submit" className="btn" disabled={!changed || saving}>
          {saving ? 'Saving…' : 'Save decision'}
        </button>
      </form>
    </li>
  )
}

export default function RequestList() {
  const requests = useCollection(MEETING_REQUESTS_COLLECTION)
  const pets = useCollection('pets')
  const [filters, setFilters] = useState(noFilters)
  const [saveError, setSaveError] = useState('')

  if (requests.error) {
    return <p className="form-error">Could not load meeting requests: {requests.error}</p>
  }
  if (!requests.data) return <p>Loading meeting requests...</p>
  if (requests.data.length === 0) return <p>No meeting requests yet.</p>

  const all = newestFirst(requests.data)
  const shown = filterRequests(all, filters)
  const petsById = pets.data && new Map(pets.data.map((p) => [p.id, p]))

  const petOptions = uniqueOptions(all, 'petId', (r) => `${r.petName} (${r.petId})`)
  const adopterOptions = uniqueOptions(all, 'adopterId', (r) => `${r.adopterName} (${r.adopterEmail})`)

  const countOf = (status) => filterRequests(all, { ...filters, status }).length
  const setFilter = (name) => (e) => setFilters({ ...filters, [name]: e.target.value })

  return (
    <>
      <h2>Meeting requests</h2>

      <div className="request-filters">
        <label>
          Pet
          <select value={filters.petId} onChange={setFilter('petId')}>
            <option value="">All pets</option>
            {petOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Adopter
          <select value={filters.adopterId} onChange={setFilter('adopterId')}>
            <option value="">All adopters</option>
            {adopterOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Status
          <select value={filters.status} onChange={setFilter('status')}>
            <option value="">All statuses ({countOf('')})</option>
            {REQUEST_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label} ({countOf(s.value)})
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="row-btn"
          onClick={() => setFilters(noFilters)}
          disabled={!filters.petId && !filters.adopterId && !filters.status}
        >
          Clear filters
        </button>
      </div>

      {pets.error && <p className="form-error">Could not load pet availability: {pets.error}</p>}
      {saveError && (
        <p className="form-error" role="alert">
          {saveError}
        </p>
      )}

      {shown.length === 0 ? (
        <p>No requests match these filters.</p>
      ) : (
        <ul className="pet-list">
          {shown.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              pets={petsById}
              pet={petsById?.get(request.petId)}
              onError={setSaveError}
            />
          ))}
        </ul>
      )}
    </>
  )
}
