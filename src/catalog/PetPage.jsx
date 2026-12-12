// src/catalog/PetPage.jsx
// Route: /pets/:petId. Shows full pet profile, gallery with zoom lightbox, and meeting request form.

import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { useAuth } from '../shared/AuthContext'
import { SAMPLE_PETS } from '../shared/samplePets'
import { SPECIES } from '../shared/speciesInfo'
import { createMeetingRequest, isDummyFirebaseConfig } from '../shared/meetingRequests'
import './pet-profile.css'

const ACTIVITY_LABELS = {
  low: 'Low energy',
  medium: 'Moderate energy',
  high: 'High energy',
}

const TIME_SLOTS = [
  'Morning (10:00 – 12:00)',
  'Afternoon (13:00 – 16:00)',
  'Late afternoon (16:00 – 18:30)',
]

function getDocWithTimeout(petRef, timeoutMs = 1200) {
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

export default function PetPage() {
  const { petId } = useParams()
  const { user, profile, role } = useAuth()

  const fallbackPet = useMemo(
    () => SAMPLE_PETS.find((item) => item.id === petId) || null,
    [petId],
  )

  const [pet, setPet] = useState(() => (isDummyFirebaseConfig() ? fallbackPet : null))
  const [loading, setLoading] = useState(() => !isDummyFirebaseConfig())
  const [usingFallback, setUsingFallback] = useState(() => isDummyFirebaseConfig())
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
      if (isDummyFirebaseConfig()) {
        if (!active) return
        setPet(fallbackPet)
        setUsingFallback(true)
        setSelectedImageIndex(0)
        setLoading(false)
        return
      }

      setLoading(true)
      setSelectedImageIndex(0)

      try {
        const snap = await getDocWithTimeout(doc(db, 'pets', petId), 1200)
        if (!active) return

        if (snap.exists()) {
          setPet({ id: snap.id, ...snap.data() })
          setUsingFallback(false)
        } else {
          setPet(fallbackPet)
          setUsingFallback(Boolean(fallbackPet))
        }
      } catch {
        if (!active) return
        setPet(fallbackPet)
        setUsingFallback(Boolean(fallbackPet))
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPet()
    return () => {
      active = false
    }
  }, [petId, fallbackPet])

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
    } catch {
      setFormError('Could not submit your meeting request. Please try again.')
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
          <p>Loading pet profile...</p>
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
          <h1>Pet not found</h1>
          <p>
            We could not find a pet matching ID <code>{petId}</code>. It may have been adopted or
            removed.
          </p>
          <Link to="/pets" className="btn">
            Browse available pets
          </Link>
        </div>
      </section>
    )
  }

  const images = Array.isArray(pet.images) && pet.images.length > 0 ? pet.images : []
  const activeImage = images[selectedImageIndex] || images[0] || null
  const speciesKey = (pet.species || '').toLowerCase()
  const speciesMeta = SPECIES.find((s) => s.id === speciesKey)
  const speciesLabel = speciesMeta ? speciesMeta.label : pet.species || 'Pet'
  const activityLabel =
    ACTIVITY_LABELS[(pet.activityLevel || '').toLowerCase()] || pet.activityLevel || 'Not specified'

  const formattedAge =
    pet.ageYears === undefined || pet.ageYears === null
      ? 'Not specified'
      : Number(pet.ageYears) < 1
        ? `${Math.round(Number(pet.ageYears) * 12)} months`
        : `${pet.ageYears} ${Number(pet.ageYears) === 1 ? 'year' : 'years'}`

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

      {usingFallback && (
        <div className="pet-profile-notice" role="status">
          Showing local sample profile data while Firestore is unconfigured or offline.
        </div>
      )}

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
                  key={`${imgSrc}-${index}`}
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
              <dt>Activity level</dt>
              <dd>{activityLabel}</dd>
            </div>
            <div className="pet-spec-item">
              <dt>Location</dt>
              <dd>{pet.location || 'Shelter'}</dd>
            </div>
            <div className="pet-spec-item">
              <dt>Species</dt>
              <dd>{speciesLabel}</dd>
            </div>
          </dl>

          {Array.isArray(pet.temperament) && pet.temperament.length > 0 && (
            <div className="pet-profile-section">
              <h2>Temperament</h2>
              <div className="pet-profile-traits">
                {pet.temperament.map((trait) => (
                  <span key={trait} className="pet-profile-trait">
                    {trait}
                  </span>
                ))}
              </div>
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