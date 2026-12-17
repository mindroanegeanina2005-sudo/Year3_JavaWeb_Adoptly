// src/auth/ProfilePage.jsx
// Shows the profile from useAuth(), lets the user edit name, address and phone, and change their email.

import { useState } from 'react'
import { useAuth } from '../shared/AuthContext'
import FormField from './FormField'
import SavedQuizResults from '../quiz/SavedQuizResults'
import { normalizeProfileForm, validateEmailChangeForm, validateProfileForm } from './validation'

export default function ProfilePage() {
  // RequireAuth in App.jsx guarantees a logged-in user here.
  const { profile, updateProfile } = useAuth()

  const [form, setForm] = useState(null) // null = viewing, object = editing
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  function startEditing() {
    setForm({ fullName: profile?.fullName ?? '', address: profile?.address ?? '', phone: profile?.phone ?? '' })
    setErrors({})
    setFormError('')
    setSaved(false)
  }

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
    setFormError('')
    const found = validateProfileForm(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setBusy(true)
    try {
      await updateProfile(normalizeProfileForm(form))
      // The live profile listener in AuthContext picks up the new values.
      setForm(null)
      setSaved(true)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (form) {
    return (
      <section>
        <h1>Edit your profile</h1>
        <form className="form" onSubmit={handleSubmit} noValidate>
          <FormField label="Full name" autoComplete="name" {...field('fullName')} />
          <FormField label="Address" autoComplete="street-address" {...field('address')} />
          <FormField label="Phone" type="tel" inputMode="numeric" autoComplete="tel" {...field('phone')} />
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>{' '}
          <button type="button" className="btn" onClick={() => setForm(null)} disabled={busy}>
            Cancel
          </button>
        </form>
      </section>
    )
  }

  return (
    <section>
      <h1>Your profile</h1>
      {saved && <p role="status">Profile saved.</p>}
      <ul>
        <li>Name: {profile?.fullName}</li>
        <li>Email: {profile?.email}</li>
        <li>Address: {profile?.address}</li>
        <li>Phone: {profile?.phone}</li>
        <li>Role: {profile?.role}</li>
      </ul>
      <button type="button" className="btn" onClick={startEditing}>
        Edit profile
      </button>

      <SavedQuizResults results={profile?.quizResults} />

      <ChangeEmail currentEmail={profile?.email} />
      <ChangePassword currentEmail={profile?.email} />
    </section>
  )
}

const EMPTY_EMAIL_FORM = { newEmail: '' }

function ChangeEmail({ currentEmail }) {
  const { requestEmailChange } = useAuth()

  const [form, setForm] = useState(null) // null = closed
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [sentTo, setSentTo] = useState('')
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
    setFormError('')
    const found = validateEmailChangeForm(form, currentEmail)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const newEmail = form.newEmail.trim().toLowerCase()
    setBusy(true)
    try {
      await requestEmailChange(newEmail)
      setForm(null)
      setSentTo(newEmail)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h2>Change email</h2>
      {sentTo && (
        <p role="status">
          We sent an approval link to your current email, <strong>{currentEmail}</strong>. Open it to approve the
          change to <strong>{sentTo}</strong>.
        </p>
      )}
      {form ? (
        <form className="form" onSubmit={handleSubmit} noValidate>
          <FormField label="New email" type="email" autoComplete="email" {...field('newEmail')} />
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Sending…' : 'Send approval link'}
          </button>{' '}
          <button type="button" className="btn" onClick={() => setForm(null)} disabled={busy}>
            Cancel
          </button>
        </form>
      ) : (
        <button
          type="button"
          className="btn"
          onClick={() => {
            setForm(EMPTY_EMAIL_FORM)
            setErrors({})
            setFormError('')
            setSentTo('')
          }}
        >
          Change email
        </button>
      )}
    </>
  )
}

function ChangePassword({ currentEmail }) {
  const { requestPasswordChange } = useAuth()
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleClick() {
    setError('')
    setBusy(true)
    try {
      await requestPasswordChange()
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h2>Change password</h2>
      {sent && (
        <p role="status">
          We sent a link to <strong>{currentEmail}</strong>. Open it to change your password.
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="btn" onClick={handleClick} disabled={busy}>
        {busy ? 'Sending…' : 'Change password'}
      </button>
    </>
  )
}
