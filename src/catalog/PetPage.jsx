// src/catalog/PetPage.jsx
// Route: /pets/:petId. Shows full pet profile from Firestore, gallery with zoom lightbox, and meeting form.

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { useAuth } from '../shared/AuthContext'
import { SPECIES } from '../shared/speciesInfo'
import { createMeetingRequest } from '../shared/meetingRequests'
import './pet-profile.css'

const LEVEL_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

const TIME_SLOTS = [
  'Morning (10:00 – 12:00)',
  'Afternoon (13:00 – 16:00)',
  'Late afternoon (16:00 – 18:30)',
]

function getDocWithTimeout(petRef, timeoutMs = 5000) {
  return Promise.race([
    getDoc(petRef),
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Firestore lookup timed out')), timeoutMs)
    }),
  ])
}

function getTomorrowDateInput() {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
  return tomorrow.toISOString().split('T')[0]
}

function getPetImages(pet) {
  if (Array.isArray(pet.imageUrls) && pet.imageUrls.length > 0) {
    return pet.imageUrls
  }
  if (Array.isArray(pet.images) && pet.images.length > 0) {
    return pet.images
  }
  return []
}

function getPetAgeValue(pet) {
  if (pet.age !== undefined && pet.age !== null && pet.age !== '') {
    return pet.age
  }
  return pet.ageYears
}

function formatLevel(value) {
  if (!value) return null
  const key = String(value).trim().toLowerCase()
  return LEVEL_LABELS[key] || String(value)
}

function formatGender(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

function formatKidsFriendly(value) {
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (normalized === 'true' || normalized === 'yes') return 'Yes'
    if (normalized === 'false' || normalized === 'no') return 'No'
  }
  return null
}

export default function PetPage() {
  const { petId } = useParams()
  const { user, profile, role } = useAuth()

  const [pet, setPet] = useState(null)
  const [loading, setLoading] = useState(true)
  const [firestoreError, setFirestoreError] = useState('')
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(1)

  // Meeting request form state
  const [preferredDate, setPreferredDate] = useState(getTomorrowDateInput)
  const [preferredTimeSlot, setPreferredTimeSlot] = useState(TIME_SLOTS[0])
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [submittedRequest, setSubmittedRequest] = useState(null)

  useEffect(() => {
    let active = true

    async function loadPet() {
      setLoading(true)
      setFirestoreError('')
      setSelectedImageIndex(0)

      if (!petId) {
        if (active) {
          setPet(null)
          setLoading(false)
        }
        return
      }

      try {
        const snap = await getDocWithTimeout(doc(db, 'pets', petId), 5000)
        if (!active) return

        if (snap.exists()) {
          setPet({ id: snap.id, ...snap.data() })
        } else {
          setPet(null)
        }
      } catch (err) {
        if (!active) return
        setPet(null)
        setFirestoreError(err?.message || 'Unable to load pet profile from Firestore.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPet()
    return () => {
      active = false
    }
  }, [petId])

  useEffect(() => {
    if (!isLightboxOpen) return

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsLightboxOpen(false)
        setZoomLevel(1)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isLightboxOpen])

  async function handleMeetingSubmit(event) {
    event.preventDefault()
    setFormError('')

    if (!user || role !== 'adopter') {
      setFormError('Please sign in with an adopter account to submit a meeting request.')
      return
    }

    if (!preferredDate) {
      setFormError('Please select a preferred visit date.')
      return
    }

    const effectivePhone = (phone || profile?.phone || '').trim()
    if (!effectivePhone) {
      setFormError('Please provide a phone number so the shelter can confirm your visit.')
      return
    }

    setSubmitting(true)
    try {
      const result = await createMeetingRequest({
        pet,
        user,
        profile,
        preferredDate,
        preferredTimeSlot,
        phone: effectivePhone,
        notes,
      })
      setSubmittedRequest({
        id: result.id,
        preferredDate,
        preferredTimeSlot,
      })
      setNotes('')
    } catch (err) {
      setFormError(err?.message || 'Could not submit your meeting request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <section className="pet-profile-page">
        <p className="pet-back-row">
          <Link to="/pets" className="pet-back-link">
            ← Back to all pets
          </Link>
        </p>
        <div className="pet-profile-card pet-profile-state">
          <p>Loading pet profile from Firestore...</p>
        </div>
      </section>
    )
  }

  if (!pet) {
    return (
      <section className="pet-profile-page">
        <p className="pet-back-row">
          <Link to="/pets" className="pet-back-link">
            ← Back to all pets
          </Link>
        </p>
        <div className="pet-profile-card pet-profile-state">
          <h1>{firestoreError ? 'Unable to load pet profile' : 'Pet not found'}</h1>
          <p>
            {firestoreError
              ? `Could not load pet ${petId} from Firestore: ${firestoreError}`
              : `We could not find a pet matching ID ${petId} in Firestore. It may have been adopted or removed.`}
          </p>
          <Link to="/pets" className="btn">
            Browse available pets
          </Link>
        </div>
      </section>
    )
  }

  const images = getPetImages(pet)
  const activeImage = images[selectedImageIndex] || images[0] || null
  const speciesKey = (pet.species || '').toLowerCase()
  const speciesMeta = SPECIES.find((s) => s.id === speciesKey)
  const speciesLabel = speciesMeta ? speciesMeta.label : pet.species || 'Pet'

  const rawAge = getPetAgeValue(pet)
  const numericAge = Number(rawAge)
  const formattedAge =
    rawAge === undefined || rawAge === null || rawAge === '' || !Number.isFinite(numericAge)
      ? 'Not specified'
      : numericAge < 1
        ? `${Math.round(numericAge * 12)} months`
        : `${rawAge} ${numericAge === 1 ? 'year' : 'years'}`

  const formattedGender = formatGender(pet.gender)
  const formattedKidsFriendly = formatKidsFriendly(pet.kidsFriendly)
  const adminPetId = pet.petId || pet.id

  const personalityAndEnergyItems = [
    { label: 'Activity level', value: formatLevel(pet.activityLevel) },
    { label: 'Affection level', value: formatLevel(pet.affectionLevel) },
    { label: 'Aggression level', value: formatLevel(pet.aggressionLevel) },
    { label: 'Curiosity level', value: formatLevel(pet.curiosityLevel) },
    { label: 'Sociability level', value: formatLevel(pet.sociabilityLevel) },
    ...(formattedKidsFriendly ? [{ label: 'Safe for kids', value: formattedKidsFriendly }] : []),
  ].filter((item) => Boolean(item.value))

  const isAvailable = (pet.status || 'available').toLowerCase() === 'available'

  return (
    <section className="pet-profile-page">
      <div className="pet-profile-topbar">
        <Link to="/pets" className="pet-back-link">
          ← Back to all pets
        </Link>
        {speciesMeta && (
          <Link to={`/species#${speciesMeta.id}`} className="pet-species-link">
            {speciesLabel} care guide →
          </Link>
        )}
      </div>

      <div className="pet-profile-card pet-profile-main">
        <div className="pet-gallery">
          <div
            className="pet-gallery-stage"
            role={activeImage ? 'button' : undefined}
            tabIndex={activeImage ? 0 : undefined}
            onClick={() => {
              if (activeImage) {
                setZoomLevel(1)
                setIsLightboxOpen(true)
              }
            }}
            onKeyDown={(e) => {
              if (activeImage && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault()
                setZoomLevel(1)
                setIsLightboxOpen(true)
              }
            }}
            aria-label={activeImage ? `Open larger photo of ${pet.name}` : undefined}
          >
            {activeImage ? (
              <>
                <img
                  src={activeImage}
                  alt={`${pet.name} (${speciesLabel})`}
                  className="pet-gallery-main-img"
                />
                <span className="pet-gallery-hint">Click to enlarge &amp; zoom</span>
              </>
            ) : (
              <div className="pet-gallery-placeholder">No photo available for {pet.name}</div>
            )}
          </div>

          {images.length > 1 && (
            <div className="pet-gallery-thumbs" role="group" aria-label="Pet photo gallery">
              {images.map((imgSrc, index) => (
                <button
                  key={`${index}`}
                  type="button"
                  onClick={() => setSelectedImageIndex(index)}
                  className={`pet-thumb-btn ${index === selectedImageIndex ? 'active' : ''}`}
                  aria-label={`View photo ${index + 1} of ${pet.name}`}
                >
                  <img src={imgSrc} alt={`${pet.name} thumbnail ${index + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pet-profile-details">
          <div className="pet-profile-heading">
            <div>
              <p className="pet-profile-species">
                {speciesLabel}
                {pet.breed ? ` · ${pet.breed}` : ''}
              </p>
              <h1>{pet.name}</h1>
            </div>
            <span className="pet-profile-status">{pet.status || 'available'}</span>
          </div>

          {pet.summary && <p className="pet-profile-summary">{pet.summary}</p>}

          <dl className="pet-specs-grid">
            <div className="pet-spec-item">
              <dt>Age</dt>
              <dd>{formattedAge}</dd>
            </div>
            <div className="pet-spec-item">
              <dt>Species</dt>
              <dd>{speciesLabel}</dd>
            </div>
            {pet.breed && (
              <div className="pet-spec-item">
                <dt>Breed</dt>
                <dd>{pet.breed}</dd>
              </div>
            )}
            {formattedGender && (
              <div className="pet-spec-item">
                <dt>Gender</dt>
                <dd>{formattedGender}</dd>
              </div>
            )}
            {role === 'admin' && adminPetId && (
              <div className="pet-spec-item">
                <dt>Pet ID</dt>
                <dd>{adminPetId}</dd>
              </div>
            )}
          </dl>

          {personalityAndEnergyItems.length > 0 && (
            <div className="pet-profile-section">
              <h2>Personality &amp; energy levels</h2>
              <dl className="pet-levels-grid">
                {personalityAndEnergyItems.map((item) => (
                  <div key={item.label} className="pet-level-card">
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {pet.specialNeeds && (
            <div className="pet-profile-section">
              <h2>Special needs</h2>
              <p className="pet-profile-description">{pet.specialNeeds}</p>
            </div>
          )}

          {pet.description && (
            <div className="pet-profile-section">
              <h2>About {pet.name}</h2>
              <p className="pet-profile-description">{pet.description}</p>
            </div>
          )}

          <div className="pet-meeting-box" id="request-meeting">
            <h2>Request a meeting with {pet.name}</h2>

            {!isAvailable ? (
              <p className="pet-meeting-note">
                {pet.name} is currently marked as <strong>{pet.status}</strong> and is not
                accepting new meeting requests.
              </p>
            ) : role === 'adopter' && user ? (
              submittedRequest ? (
                <div className="pet-meeting-success" role="status">
                  <p>
                    Your meeting request for <strong>{pet.name}</strong> on{' '}
                    <strong>{submittedRequest.preferredDate}</strong> (
                    {submittedRequest.preferredTimeSlot}) has been submitted with status{' '}
                    <strong>pending</strong>.
                  </p>
                  <div className="pet-meeting-actions">
                    <Link to="/my-requests" className="btn">
                      View my requests
                    </Link>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setSubmittedRequest(null)}
                    >
                      Send another request
                    </button>
                  </div>
                </div>
              ) : (
                <form className="pet-meeting-form" onSubmit={handleMeetingSubmit}>
                  <p className="pet-meeting-note">
                    Requesting as <strong>{profile?.fullName || user.email}</strong> ({user.email}).
                  </p>

                  <div className="pet-meeting-grid">
                    <label className="pet-meeting-field">
                      <span>Preferred date</span>
                      <input
                        type="date"
                        value={preferredDate}
                        min={getTomorrowDateInput()}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        required
                      />
                    </label>

                    <label className="pet-meeting-field">
                      <span>Preferred time</span>
                      <select
                        value={preferredTimeSlot}
                        onChange={(e) => setPreferredTimeSlot(e.target.value)}
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="pet-meeting-field">
                    <span>Contact phone</span>
                    <input
                      type="tel"
                      value={phone || profile?.phone || ''}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+40 700 000 000"
                      required
                    />
                  </label>

                  <label className="pet-meeting-field">
                    <span>Message for the shelter (optional)</span>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={`Tell us about your home, schedule, or questions about ${pet.name}...`}
                    />
                  </label>

                  {formError && (
                    <p className="pet-meeting-error" role="alert">
                      {formError}
                    </p>
                  )}

                  <div className="pet-meeting-actions">
                    <button type="submit" className="btn" disabled={submitting}>
                      {submitting ? 'Sending request...' : `Request meeting with ${pet.name}`}
                    </button>
                    <Link to="/my-requests" className="btn btn-secondary">
                      My requests
                    </Link>
                  </div>
                </form>
              )
            ) : role === 'admin' ? (
              <p className="pet-meeting-note">
                You are currently viewing as <strong>admin</strong>. Switch to the{' '}
                <strong>adopter</strong> role in the footer (or sign in as an adopter) to request a
                meeting.
              </p>
            ) : (
              <div className="pet-meeting-guest">
                <p className="pet-meeting-note">
                  Log in or register an adopter account to schedule a meeting with {pet.name}.
                </p>
                <div className="pet-meeting-actions">
                  <Link to="/login" className="btn">
                    Log in to request a meeting
                  </Link>
                  <Link to="/register" className="btn btn-secondary">
                    Create account
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {isLightboxOpen && activeImage && (
        <div
          className="pet-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Enlarged photo of ${pet.name}`}
          onClick={() => {
            setIsLightboxOpen(false)
            setZoomLevel(1)
          }}
        >
          <div className="pet-lightbox-panel" onClick={(e) => e.stopPropagation()}>
            <div className="pet-lightbox-toolbar">
              <span className="pet-lightbox-title">
                {pet.name} · {Math.round(zoomLevel * 100)}%
              </span>
              <div className="pet-lightbox-controls">
                <button
                  type="button"
                  className="pet-lightbox-btn"
                  onClick={() => setZoomLevel((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                  disabled={zoomLevel <= 1}
                >
                  − Zoom out
                </button>
                <button
                  type="button"
                  className="pet-lightbox-btn"
                  onClick={() => setZoomLevel((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  disabled={zoomLevel >= 2.5}
                >
                  + Zoom in
                </button>
                <button
                  type="button"
                  className="pet-lightbox-btn"
                  onClick={() => setZoomLevel(1)}
                  disabled={zoomLevel === 1}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="pet-lightbox-btn pet-lightbox-close"
                  onClick={() => {
                    setIsLightboxOpen(false)
                    setZoomLevel(1)
                  }}
                  aria-label="Close photo viewer"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="pet-lightbox-viewport">
              <img
                src={activeImage}
                alt={`${pet.name} enlarged`}
                className="pet-lightbox-img"
                style={{ transform: `scale(${zoomLevel})` }}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}