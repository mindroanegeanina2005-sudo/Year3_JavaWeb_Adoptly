// src/auth/ChangePasswordPage.jsx
// Opened by the "Continue" button on Firebase's verification page, after the user opened the link sent
// to their email from the profile page. Works on any device: asks for the old and the new password.

import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../shared/AuthContext'
import FormField from './FormField'
import { validateEmail, validatePasswordChangeForm } from './validation'

const EMPTY_FORM = { oldPassword: '', newPassword: '' }

export default function ChangePasswordPage() {
  const { changePassword } = useAuth()
  const [params] = useSearchParams()
  const email = (params.get('email') ?? '').trim().toLowerCase()

  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('form') // form | done | error
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function field(name) {
    return {
      id: name,
      value: form[name],
      error: errors[name],
      onChange: (event) => {
        const { value } = event.target
        setForm((current) => ({ ...current, [name]: value }))
        setErrors((current) => ({ ...current, [name]: '' }))
      },
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = validatePasswordChangeForm(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setBusy(true)
    try {
      await changePassword(email, form.oldPassword, form.newPassword)
      setStatus('done')
    } catch (err) {
      if (err.wrongPassword) {
        setErrors({ oldPassword: err.message })
      } else {
        setError(err.message)
        setStatus('error')
      }
    } finally {
      setBusy(false)
    }
  }

  if (validateEmail(email)) {
    return (
      <section>
        <h1>Change password</h1>
        <p className="form-error" role="alert">
          This link is invalid. Go to your <Link to="/profile">profile</Link> to try again.
        </p>
      </section>
    )
  }

  return (
    <section>
      <h1>Change password</h1>
      {status === 'form' && (
        <form className="form" onSubmit={handleSubmit} noValidate>
          <p>
            Changing the password of <strong>{email}</strong>.
          </p>
          <FormField label="Old password" type="password" autoComplete="current-password" {...field('oldPassword')} />
          <FormField
            label="New password"
            type="password"
            autoComplete="new-password"
            hint="At least 6 characters"
            {...field('newPassword')}
          />
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Changing…' : 'Change password'}
          </button>
        </form>
      )}
      {status === 'done' && <p role="status">Your password has been changed. Use the new one next time you log in.</p>}
      {status === 'error' && (
        <p className="form-error" role="alert">
          {error} Go to your <Link to="/profile">profile</Link> to try again.
        </p>
      )}
    </section>
  )
}
