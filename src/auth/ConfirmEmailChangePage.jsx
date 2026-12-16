// src/auth/ConfirmEmailChangePage.jsx
// Opened by the "Continue" button on Firebase's verification page, after the user opened the approval
// link sent to their CURRENT email. Finishes the change right away.

import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../shared/AuthContext'
import { validateEmail } from './validation'

export default function ConfirmEmailChangePage() {
  const { loading, confirmEmailChange } = useAuth()
  const [params] = useSearchParams()
  const newEmail = (params.get('newEmail') ?? '').trim().toLowerCase()

  const [status, setStatus] = useState('working') // working | done | error
  const [error, setError] = useState('')
  const started = useRef(false) // React StrictMode runs effects twice; change the email only once

  useEffect(() => {
    if (loading || started.current) return // wait until we know who is logged in
    started.current = true

    if (validateEmail(newEmail)) {
      setError('This link is invalid.')
      setStatus('error')
      return
    }
    confirmEmailChange(newEmail)
      .then(() => setStatus('done'))
      .catch((err) => {
        setError(err.message)
        setStatus('error')
      })
  }, [loading, confirmEmailChange, newEmail])

  return (
    <section>
      <h1>Change email</h1>
      {status === 'working' && <p className="loading">Changing your email…</p>}
      {status === 'done' && (
        <p role="status">
          Your email is now <strong>{newEmail}</strong>. Use it next time you log in, with the same password.
        </p>
      )}
      {status === 'error' && (
        <p className="form-error" role="alert">
          {error} Go to your <Link to="/profile">profile</Link> to try again.
        </p>
      )}
    </section>
  )
}
