// src/catalog/MyRequestsPage.jsx
// Route: /my-requests. Real-time list of the logged-in adopter's meeting requests from Firestore.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../shared/AuthContext'
import { subscribeToAdopterRequests } from '../shared/meetingRequests'
import './my-requests.css'

const STATUS_LABELS = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Declined',
  cancelled: 'Cancelled',
}

function formatCreatedDate(item) {
  if (typeof item.createdAt?.toDate === 'function') {
    return item.createdAt.toDate().toLocaleDateString()
  }
  return 'Just now'
}

export default function MyRequestsPage() {
  const { user, profile } = useAuth()

  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(Boolean(user?.uid))
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user?.uid) {
      setRequests([])
      setLoading(false)
      return
    }

    setLoading(true)
    setErrorMessage('')

    const unsubscribe = subscribeToAdopterRequests(user.uid, {
      onData: (items) => {
        setRequests(items)
        setErrorMessage('')
        setLoading(false)
      },
      onError: (err) => {
        setErrorMessage(err?.message || 'Unable to load meeting requests from Firestore.')
        setLoading(false)
      },
    })

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [user?.uid])

  if (!user) {
    return (
      <section className="requests-page">
        <div className="requests-empty">
          <h1>My meeting requests</h1>
          <p>Log in with your adopter account to view and track your scheduled pet meetings.</p>
          <div className="requests-empty-actions">
            <Link to="/login" className="btn">
              Log in
            </Link>
            <Link to="/pets" className="btn btn-secondary">
              Browse pets
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="requests-page">
      <div className="requests-header">
        <div>
          <h1>My meeting requests</h1>
          <p className="requests-subtitle">
            Tracking shelter visit requests for{' '}
            <strong>{profile?.fullName || user.email}</strong>.
          </p>
        </div>
        <Link to="/pets" className="btn">
          Browse more pets
        </Link>
      </div>

      {errorMessage && (
        <div className="requests-notice" role="alert">
          Could not load meeting requests from Firestore: {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="requests-empty">
          <p>Loading your meeting requests from Firestore...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="requests-empty">
          <h2>No meeting requests yet</h2>
          <p>
            Open any pet&apos;s profile to choose a date and request an in-person shelter visit.
          </p>
          <Link to="/pets" className="btn">
            Explore adoptable pets
          </Link>
        </div>
      ) : (
        <div className="requests-list">
          {requests.map((req) => {
            const statusKey = (req.status || 'pending').toLowerCase()
            const statusLabel = STATUS_LABELS[statusKey] || req.status || 'Pending'

            return (
              <article key={req.id} className="request-card">
                <div className="request-card-left">
                  {req.petImage && (
                    <Link to={`/pets/${req.petId}`} className="request-pet-thumb">
                      <img src={req.petImage} alt={req.petName} />
                    </Link>
                  )}

                  <div className="request-info">
                    <div className="request-title-row">
                      <h2>
                        <Link to={`/pets/${req.petId}`}>{req.petName}</Link>
                      </h2>
                      <span className={`request-status request-status-${statusKey}`}>
                        {statusLabel}
                      </span>
                    </div>

                    <p className="request-meta">
                      {req.petSpecies && <span className="capitalize">{req.petSpecies}</span>}
                      {req.petBreed ? ` · ${req.petBreed}` : ''}
                    </p>

                    <dl className="request-details">
                      <div>
                        <dt>Preferred date</dt>
                        <dd>{req.preferredDate || 'Not specified'}</dd>
                      </div>
                      <div>
                        <dt>Time slot</dt>
                        <dd>{req.preferredTimeSlot || 'Flexible'}</dd>
                      </div>
                      <div>
                        <dt>Submitted</dt>
                        <dd>{formatCreatedDate(req)}</dd>
                      </div>
                    </dl>

                    {req.notes && <p className="request-notes">“{req.notes}”</p>}
                  </div>
                </div>

                <div className="request-card-actions">
                  <Link to={`/pets/${req.petId}`} className="btn btn-secondary">
                    View pet
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}