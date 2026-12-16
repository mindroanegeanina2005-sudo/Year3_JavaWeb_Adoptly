// src/auth/ConfirmEmailChangePage.jsx
// Opened by the "Continue" button on Firebase's verification page, after the user opened the approval
// link sent to their CURRENT email. Works on any device: the user enters their password to finish.

import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../shared/AuthContext'
import FormField from './FormField'
import { validateEmail } from './validation'

export default function ConfirmEmailChangePage() {
  const { confirmEmailChange } = useAuth()
  const [params] = useSearchParams()
  const currentEmail = (params.get('email') ?? '').trim().toLowerCase()
  const newEmail = (params.get('newEmail') ?? '').trim().toLowerCase()
  const linkOk = !validateEmail(currentEmail) && !validateEmail(newEmail)

  const [status, setStatus] = useState('password') // password | done | error
  const [error, setError] = useState('')
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (!password) {
      setPasswordError('Please enter your password.')
      return
    }
    setBusy(true)
    try {
      await confirmEmailChange(currentEmail, newEmail, password)
      setStatus('done')
    } catch (err) {
      if (err.wrongPassword) {
        setPasswordError(err.message)
      } else {
        setError(err.message)
        setStatus('error')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <h1>Change email</h1>
      {!linkOk && (
        <p className="form-error" role="alert">
          This link is invalid. Go to your <Link to="/profile">profile</Link> to try again.
        </p>
      )}
      {linkOk && status === 'password' && (
        <form className="form" onSubmit={handleSubmit} noValidate>
          <p>
            Enter the password of <strong>{currentEmail}</strong> to finish changing your email to{' '}
            <strong>{newEmail}</strong>.
          </p>
          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            error={passwordError}
            onChange={(event) => {
              setPassword(event.target.value)
              setPasswordError('')
            }}
          />
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Changing…' : 'Change email'}
          </button>
        </form>
      )}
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
